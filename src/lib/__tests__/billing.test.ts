import { describe, expect, it } from "vitest";
import { agingBucket, billingRun, canBill, canRemind, lastFinishedPeriod, moneySummary, monthlyFee, receivables } from "../billing";
import type { Client, Invoice } from "../store";

/** A client who is fully billable for November 2026 as of Dec 11, 2026. */
function client(over: Partial<Client> = {}): Client {
  return {
    id: "t1",
    name: "Test Person",
    email: "t@example.com",
    phone: "",
    address: "",
    stage: "active",
    joined: "2026-10-01",
    plan: "Founding · $99/mo",
    goal: "",
    scores: { EQ: 600, EX: 600, TU: 600 },
    history: [],
    items: [{ id: "i1", creditor: "X", account: "••1", type: "Collection", balance: 0, reason: "", round: 1, status: { EQ: "in_dispute", EX: "in_dispute", TU: "in_dispute" }, sent: { EQ: "2026-10-20" } }],
    docs: { agreement: true },
    messages: [],
    invoices: [],
    notes: "",
    activity: [],
    agencies: {},
    ...over,
  };
}
const inv = (over: Partial<Invoice> = {}): Invoice => ({ id: "v1", label: "Credit repair services · October 2026", amount: 99, date: "2026-11-02", status: "due", ...over });

const TODAY = "2026-12-11";

describe("canBill (CROA guard)", () => {
  it("allows a finished month with agreement, window passed and work mailed", () => {
    expect(canBill(client(), "2026-11", TODAY)).toEqual({ ok: true, reasons: [] });
  });

  it("never bills the current or a future month", () => {
    expect(canBill(client(), "2026-12", TODAY).ok).toBe(false);
    expect(canBill(client(), "2027-01", TODAY).ok).toBe(false);
  });

  it("refuses on the last day of the month itself", () => {
    expect(canBill(client(), "2026-11", "2026-11-30").ok).toBe(false);
    expect(canBill(client(), "2026-11", "2026-12-01").ok).toBe(true);
  });

  it("requires a signed agreement", () => {
    const r = canBill(client({ docs: {} }), "2026-11", TODAY);
    expect(r.ok).toBe(false);
    expect(r.reasons.join(" ")).toMatch(/agreement/);
  });

  it("waits out the 3-business-day cancellation window", () => {
    // Joined Wed Dec 2 → window runs through Mon Dec 7 (skips the weekend).
    const c = client({ joined: "2026-12-02" });
    expect(canBill(c, "2026-11", "2026-12-07").reasons.join(" ")).toMatch(/cancellation window runs until 2026-12-07/);
    expect(canBill(c, "2026-11", "2026-12-08").reasons.join(" ")).not.toMatch(/cancellation/);
  });

  it("requires dispute work mailed by the end of the month", () => {
    expect(canBill(client({ items: [] }), "2026-11", TODAY).ok).toBe(false);
    const late = client({ items: [{ ...client().items[0], sent: { EQ: "2026-12-03" } }] });
    expect(canBill(late, "2026-11", TODAY).ok).toBe(false);
    const viaActivity = client({ items: [], activity: [{ id: "a", at: "2026-11-05T10:00:00Z", kind: "mailed", text: "Round 1" }] });
    expect(canBill(viaActivity, "2026-11", TODAY).ok).toBe(true);
  });

  it("never bills the same month twice", () => {
    const r = canBill(client({ invoices: [inv({ period: "2026-11" })] }), "2026-11", TODAY);
    expect(r.reasons.join(" ")).toMatch(/already billed/);
  });

  it("rejects a malformed month", () => {
    expect(canBill(client(), "Nov", TODAY).ok).toBe(false);
    expect(canBill(client(), "2026-13", TODAY).ok).toBe(false);
  });
});

describe("lastFinishedPeriod", () => {
  it("is the previous calendar month", () => {
    expect(lastFinishedPeriod("2026-12-11")).toBe("2026-11");
    expect(lastFinishedPeriod("2027-01-01")).toBe("2026-12");
  });
});

describe("monthlyFee", () => {
  it("prefers the explicit fee, then the plan price, then $99", () => {
    expect(monthlyFee({ fee: 149, plan: "Founding · $99/mo" })).toBe(149);
    expect(monthlyFee({ plan: "Premium · $129/mo" })).toBe(129);
    expect(monthlyFee({ plan: "Custom" })).toBe(99);
  });
  it("ignores out-of-range fees", () => {
    expect(monthlyFee({ fee: 0, plan: "$79" })).toBe(79);
    expect(monthlyFee({ fee: 99999, plan: "" })).toBe(99);
  });
});

describe("billingRun", () => {
  it("skips leads and graduates and lists ready clients first with their own fee", () => {
    const rows = billingRun(
      [client({ id: "a", name: "Zed", fee: 150 }), client({ id: "b", name: "Amy", docs: {} }), client({ id: "c", name: "Lead", stage: "lead" }), client({ id: "d", name: "Grad", stage: "graduated" })],
      "2026-11",
      TODAY,
    );
    expect(rows.map((r) => r.client.id)).toEqual(["a", "b"]);
    expect(rows[0]).toMatchObject({ ok: true, fee: 150 });
    expect(rows[1].ok).toBe(false);
  });
});

describe("receivables + aging", () => {
  it("buckets by days open", () => {
    expect(agingBucket(0)).toBe("current");
    expect(agingBucket(7)).toBe("current");
    expect(agingBucket(8)).toBe("8-30");
    expect(agingBucket(31)).toBe("31-60");
    expect(agingBucket(61)).toBe("60+");
  });

  it("lists only unpaid invoices, oldest first", () => {
    const c = client({ invoices: [inv({ id: "old", date: "2026-09-01" }), inv({ id: "new", date: "2026-12-10" }), inv({ id: "paid", status: "paid" })] });
    const r = receivables([c], TODAY);
    expect(r.map((x) => x.invoice.id)).toEqual(["old", "new"]);
    expect(r[0].bucket).toBe("60+");
    expect(r[1]).toMatchObject({ days: 1, bucket: "current" });
  });

  it("summarises collected, outstanding, declined and run rate", () => {
    const a = client({ fee: 120, invoices: [inv({ id: "p1", status: "paid", date: "2026-12-02", paidAt: "2026-12-03T00:00:00Z" }), inv({ id: "d1", failedAt: "2026-12-04T00:00:00Z" })] });
    const b = client({ id: "b", stage: "graduated", invoices: [inv({ id: "p2", status: "paid", date: "2026-11-02" })] });
    const s = moneySummary([a, b], TODAY);
    expect(s.collectedThisMonth).toBe(99);
    expect(s.collectedLastMonth).toBe(99);
    expect(s.outstanding).toBe(99);
    expect(s.failed).toBe(1);
    expect(s.aging["31-60"]).toBe(99);
    expect(s.monthlyRunRate).toBe(120); // graduated clients aren't in the run rate
  });
});

describe("canRemind", () => {
  const now = new Date("2026-12-11T12:00:00Z");
  it("allows the first reminder and then one every 3 days", () => {
    expect(canRemind({ status: "due" }, now)).toBe(true);
    expect(canRemind({ status: "due", remindedAt: "2026-12-10T12:00:00Z" }, now)).toBe(false);
    expect(canRemind({ status: "due", remindedAt: "2026-12-08T12:00:00Z" }, now)).toBe(true);
  });
  it("never reminds about a paid invoice", () => {
    expect(canRemind({ status: "paid" }, now)).toBe(false);
  });
});
