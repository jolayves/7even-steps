import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { addInbound, bySource, cleanPhone, leadFromIntake, leadFromMeta, leadgenIds, mergeLeadLists, samePerson, scoreLead, waitingMinutes } from "../leads";
import { validSignature } from "../metaSignature";
import type { Lead } from "../store";

const NOW = "2026-12-11T04:00:00.000Z";
const lead = (over: Partial<Lead> = {}): Lead => ({ id: "x", name: "Pat Lee", email: "pat@x.co", phone: "", goal: "Just a fresh start", range: "Not sure", createdAt: NOW, status: "new", ...over });

describe("leadFromIntake (public forms)", () => {
  it("cleans and validates a check-up submission with consent and ad tags", () => {
    const r = leadFromIntake({
      name: "  Pat   Lee ", email: "PAT@X.CO", phone: "1-555-010-2000", goal: "Buy a home", range: "550–619",
      issues: ["Collections", "Hacking", "Collections"], timeline: "In the next 3 months", consent: true, form: "credit-check",
      attribution: { utm_source: "facebook", utm_campaign: "dec", evil: "<script>" },
    }, NOW);
    if ("error" in r) throw new Error(r.error);
    expect(r.lead).toMatchObject({ name: "Pat Lee", email: "pat@x.co", phone: "(555) 010-2000", source: "credit-check", issues: ["Collections"], timeline: "In the next 3 months" });
    expect(r.lead.consent?.at).toBe(NOW);
    expect(r.lead.attribution).toEqual({ utm_source: "facebook", utm_campaign: "dec" });
    expect(r.lead.notes).toMatch(/Facebook ad/);
  });

  it("rejects missing name/email and coerces unknown choices", () => {
    expect(leadFromIntake({ name: "P", email: "a@b.co" })).toEqual({ error: "Please enter your name." });
    expect(leadFromIntake({ name: "Pat", email: "nope" })).toEqual({ error: "Please enter a valid email." });
    const r = leadFromIntake({ name: "Pat", email: "a@b.co", goal: "Hack", range: "999" }, NOW);
    expect("lead" in r && r.lead).toMatchObject({ goal: "Just a fresh start", range: "Not sure", source: "website" });
  });

  it("only records consent when there's a phone number to consent for", () => {
    const r = leadFromIntake({ name: "Pat", email: "a@b.co", consent: true }, NOW);
    expect("lead" in r && r.lead.consent).toBeUndefined();
  });
});

describe("cleanPhone", () => {
  it("formats US numbers and drops junk", () => {
    expect(cleanPhone("555.010.2000")).toBe("(555) 010-2000");
    expect(cleanPhone("+1 (555) 010 2000")).toBe("(555) 010-2000");
    expect(cleanPhone("12")).toBe("");
  });
});

describe("Meta lead ads", () => {
  it("reads leadgen ids from a webhook delivery", () => {
    const body = { object: "page", entry: [{ id: "PAGE", time: 1, changes: [{ field: "leadgen", value: { leadgen_id: 444, page_id: "PAGE", form_id: "F1", ad_id: "A", created_time: 1 } }, { field: "feed", value: {} }] }] };
    expect(leadgenIds(body)).toEqual([{ leadId: "444", pageId: "PAGE", formId: "F1" }]);
    expect(leadgenIds({ object: "user", entry: [] })).toEqual([]);
    expect(leadgenIds(null)).toEqual([]);
  });

  it("maps Graph API field_data onto a lead and keeps custom questions", () => {
    const l = leadFromMeta({
      id: "444", created_time: "2026-12-10T20:00:00+0000", platform: "ig", ad_name: "Keys 15s", campaign_name: "Homebuyers", form_id: "F1",
      field_data: [
        { name: "full_name", values: ["Tanya Ruiz"] },
        { name: "email", values: ["Tanya@X.co"] },
        { name: "phone_number", values: ["+15550192231"] },
        { name: "what_is_your_credit_score_range?", values: ["550-619"] },
        { name: "when_do_you_need_better_credit?", values: ["ASAP"] },
        { name: "are_you_working_with_a_lender?", values: ["Yes"] },
      ],
    });
    expect(l).toMatchObject({ name: "Tanya Ruiz", email: "tanya@x.co", phone: "(555) 019-2231", range: "550-619", timeline: "ASAP", source: "instagram", externalId: "meta:444" });
    expect(l.answers).toEqual({ "are_you_working_with_a_lender?": "Yes" });
    expect(l.attribution).toMatchObject({ campaign: "Homebuyers", ad: "Keys 15s", form: "F1" });
    expect(l.createdAt).toBe("2026-12-10T20:00:00.000Z");
  });

  it("builds a name from first/last when there's no full name", () => {
    expect(leadFromMeta({ id: "1", field_data: [{ name: "first_name", values: ["Ann"] }, { name: "last_name", values: ["Bo"] }] }).name).toBe("Ann Bo");
  });

  it("verifies the X-Hub-Signature-256 header", () => {
    const raw = JSON.stringify({ object: "page" });
    const sig = "sha256=" + createHmac("sha256", "s3cret").update(raw).digest("hex");
    expect(validSignature(raw, sig, "s3cret")).toBe(true);
    expect(validSignature(raw + " ", sig, "s3cret")).toBe(false);
    expect(validSignature(raw, sig, "other")).toBe(false);
    expect(validSignature(raw, null, "s3cret")).toBe(false);
    expect(validSignature(raw, sig, "")).toBe(false);
  });
});

describe("addInbound + mergeLeadLists", () => {
  it("ignores webhook retries and folds repeat people into their open lead", () => {
    const existing = [lead({ id: "a", email: "pat@x.co" }), lead({ id: "m", email: "m@x.co", externalId: "meta:1" })];
    const { leads, added } = addInbound(existing, [
      lead({ id: "b", email: "other@x.co", externalId: "meta:1" }), // same Meta lead again
      lead({ id: "c", email: "PAT@x.co", phone: "(555) 010-2000", source: "facebook" }), // Pat came back via an ad
      lead({ id: "d", email: "new@x.co" }),
    ]);
    expect(added).toBe(1);
    expect(leads.map((l) => l.id)).toEqual(["d", "a", "m"]);
    expect(leads.find((l) => l.id === "a")).toMatchObject({ phone: "(555) 010-2000" });
    expect(leads.find((l) => l.id === "a")?.notes).toMatch(/Came back .* via Facebook ad/);
  });

  it("adds a returning person again once their old lead is closed", () => {
    const { added } = addInbound([lead({ id: "a", status: "lost" })], [lead({ id: "b" })]);
    expect(added).toBe(1);
  });

  it("matches people by phone digits too", () => {
    expect(samePerson({ email: "", phone: "(555) 010-2000" }, { email: "", phone: "+1 555 010 2000" })).toBe(true);
    expect(samePerson({ email: "", phone: "" }, { email: "", phone: "" })).toBe(false);
  });

  it("never drops a lead only the server has when the team saves", () => {
    const team = [lead({ id: "a", status: "contacted" })];
    const server = [lead({ id: "a" }), lead({ id: "z", createdAt: "2026-12-11T05:00:00.000Z" })];
    const out = mergeLeadLists(server, team);
    expect(out.map((l) => l.id)).toEqual(["z", "a"]);
    expect(out.find((l) => l.id === "a")?.status).toBe("contacted"); // team's copy wins for leads it knows
  });
});

describe("scoring + reporting", () => {
  const now = new Date(NOW).getTime();
  it("rates an urgent, reachable homebuyer who just arrived as hot", () => {
    const r = scoreLead(lead({ goal: "Buy a home", timeline: "In the next 3 months", phone: "(555) 010-2000", consent: { at: NOW, text: "" } }), now);
    expect(r.heat).toBe("hot");
    expect(r.why).toContain("needs results within 3 months");
  });
  it("rates an old, vague lead as cold", () => {
    expect(scoreLead(lead({ createdAt: "2026-11-01T00:00:00.000Z" }), now).heat).toBe("cold");
  });
  it("times how long a new lead has waited", () => {
    expect(waitingMinutes(lead({ createdAt: "2026-12-11T03:50:00.000Z" }), now)).toBe(10);
    expect(waitingMinutes(lead({ status: "contacted" }), now)).toBeNull();
  });
  it("reports leads and conversion by source, treating old leads as website", () => {
    const rows = bySource([lead({ source: "facebook", status: "converted" }), lead({ source: "facebook" }), lead({})]);
    expect(rows).toEqual([
      { source: "facebook", leads: 2, converted: 1, rate: 50 },
      { source: "website", leads: 1, converted: 0, rate: 0 },
    ]);
  });
});
