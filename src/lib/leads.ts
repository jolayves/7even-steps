/* Lead finding: normalising leads from every source (website, credit check-up, Meta lead ads),
   scoring them, de-duplicating, and reporting which sources turn into clients.
   Pure functions, shared by the server routes, the CRM and tests. No "use client" on purpose. */
import type { Lead, LeadSource, LeadStatus } from "./store";

export const SOURCE_META: Record<LeadSource, { label: string; color: string }> = {
  website: { label: "Website", color: "#2b59c3" },
  "credit-check": { label: "Credit check-up", color: "#2f9e8f" },
  facebook: { label: "Facebook ad", color: "#1877f2" },
  instagram: { label: "Instagram ad", color: "#c13584" },
  meta: { label: "Meta ad", color: "#0866ff" },
  referral: { label: "Referral", color: "#b88a33" },
  manual: { label: "Added by hand", color: "#4b5a78" },
};
export const sourceOf = (l: Pick<Lead, "source">): LeadSource => l.source ?? "website";

export const PIPELINE: { key: LeadStatus; label: string }[] = [
  { key: "new", label: "New" },
  { key: "contacted", label: "Contacted" },
  { key: "booked", label: "Consult booked" },
  { key: "converted", label: "Client" },
  { key: "lost", label: "Lost" },
];

export const ISSUES = ["Late payments", "Collections", "Charge-offs", "Too many inquiries", "Repossession", "Bankruptcy or judgment", "High card balances", "Errors on my report", "Not sure"];
export const TIMELINES = ["In the next 3 months", "3–6 months", "6–12 months", "Just exploring"];
export const RANGES = ["Under 550", "550–619", "620–679", "680+", "Not sure"];
export const GOALS = ["Buy a home", "Car loan", "Rent an apartment", "Lower interest rates", "Business funding", "Just a fresh start"];

/** The exact consent wording shown next to the checkbox. Stored with each lead that ticks it. */
export const CONSENT_TEXT =
  "I agree that 7even Steps Credit Repair may contact me about credit repair services by phone, text and email at the number and address I gave, including by automated means. Consent isn't required to buy anything. Message and data rates may apply; reply STOP to opt out.";

/* ─────────────── Cleaning ─────────────── */

const clip = (v: unknown, n = 200) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
export const cleanEmail = (v: unknown) => {
  const e = clip(v, 254).toLowerCase();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : "";
};
/** US-style phone formatting when we can, otherwise the digits as typed. */
export function cleanPhone(v: unknown) {
  const d = clip(v, 40).replace(/\D/g, "");
  const ten = d.length === 11 && d.startsWith("1") ? d.slice(1) : d;
  if (ten.length === 10) return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
  return d.length >= 7 ? clip(v, 40) : "";
}
const pick = <T extends string>(v: unknown, list: readonly T[], fallback: T): T => (list.includes(clip(v) as T) ? (clip(v) as T) : fallback);

const ATTR_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "fbclid", "gclid"] as const;
export function cleanAttribution(a: unknown): Lead["attribution"] {
  if (!a || typeof a !== "object") return undefined;
  const out: NonNullable<Lead["attribution"]> = {};
  for (const k of ATTR_KEYS) {
    const v = clip((a as Record<string, unknown>)[k], 200);
    if (v) out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

export type IntakeInput = {
  name?: unknown; email?: unknown; phone?: unknown; goal?: unknown; range?: unknown; monitoring?: unknown;
  issues?: unknown; timeline?: unknown; consent?: unknown; attribution?: unknown; form?: unknown;
};

/**
 * Turns a public form submission into a lead, or an error message.
 * `form` is "credit-check" for the check-up page; anything else is the website intake form.
 */
export function leadFromIntake(input: IntakeInput, now = new Date().toISOString()): { lead: Omit<Lead, "id"> } | { error: string } {
  const name = clip(input.name, 120);
  const email = cleanEmail(input.email);
  const phone = cleanPhone(input.phone);
  if (name.length < 2) return { error: "Please enter your name." };
  if (!email) return { error: "Please enter a valid email." };
  const issues = Array.isArray(input.issues) ? [...new Set(input.issues.map((x) => clip(x, 60)).filter((x) => ISSUES.includes(x)))] : [];
  const attribution = cleanAttribution(input.attribution);
  const fromAd = /facebook|fb|instagram|ig|meta/i.test(attribution?.utm_source ?? "") || !!attribution?.fbclid;
  return {
    lead: {
      name, email, phone,
      goal: pick(input.goal, GOALS, "Just a fresh start"),
      range: pick(input.range, RANGES, "Not sure"),
      ...(input.monitoring ? { monitoring: clip(input.monitoring, 60) } : {}),
      ...(issues.length ? { issues } : {}),
      ...(input.timeline ? { timeline: pick(input.timeline, TIMELINES, "Just exploring") } : {}),
      ...(input.consent === true && phone ? { consent: { at: now, text: CONSENT_TEXT } } : {}),
      ...(attribution ? { attribution } : {}),
      source: input.form === "credit-check" ? "credit-check" : "website",
      ...(fromAd ? { notes: `Arrived from a ${/instagram|ig/i.test(attribution?.utm_source ?? "") ? "Instagram" : "Facebook"} ad click.` } : {}),
      createdAt: now,
      status: "new",
    },
  };
}

/* ─────────────── Meta (Facebook / Instagram) lead ads ─────────────── */

export type MetaLead = {
  id: string;
  created_time?: string;
  field_data?: { name: string; values?: string[] }[];
  ad_name?: string;
  campaign_name?: string;
  form_id?: string;
  platform?: string; // "fb" | "ig"
};

/** Maps a lead read from the Graph API onto the CRM's lead, keeping unknown questions as answers. */
export function leadFromMeta(m: MetaLead, extra: { page?: string; formName?: string } = {}): Omit<Lead, "id"> {
  const f: Record<string, string> = {};
  for (const x of m.field_data ?? []) f[x.name.toLowerCase()] = clip((x.values ?? []).join(", "), 300);
  const take = (...keys: string[]) => {
    for (const k of keys) if (f[k]) { const v = f[k]; delete f[k]; return v; }
    return "";
  };
  const first = take("first_name");
  const last = take("last_name");
  const name = take("full_name", "name") || [first, last].filter(Boolean).join(" ") || "Facebook lead";
  const email = cleanEmail(take("email", "work_email"));
  const phone = cleanPhone(take("phone_number", "phone"));
  const fuzzy = (re: RegExp) => {
    const k = Object.keys(f).find((key) => re.test(key));
    if (!k) return "";
    const v = f[k];
    delete f[k];
    return v;
  };
  const goal = fuzzy(/goal|looking|why|reason/);
  const range = fuzzy(/score|range/);
  const timeline = fuzzy(/when|timeline|timeframe/);
  const issuesRaw = fuzzy(/hurt|negative|issue|problem|items/);
  const platform = (m.platform ?? "").toLowerCase();
  return {
    name, email, phone,
    goal: goal || "Just a fresh start",
    range: range || "Not sure",
    ...(timeline ? { timeline } : {}),
    ...(issuesRaw ? { issues: issuesRaw.split(/,\s*/).filter(Boolean).slice(0, 10) } : {}),
    ...(Object.keys(f).length ? { answers: f } : {}),
    source: platform === "ig" ? "instagram" : platform === "fb" ? "facebook" : "meta",
    externalId: `meta:${m.id}`,
    attribution: {
      ...(m.campaign_name ? { campaign: clip(m.campaign_name) } : {}),
      ...(m.ad_name ? { ad: clip(m.ad_name) } : {}),
      ...(extra.formName || m.form_id ? { form: clip(extra.formName ?? m.form_id) } : {}),
      ...(extra.page ? { page: clip(extra.page) } : {}),
    },
    createdAt: m.created_time ? new Date(m.created_time).toISOString() : new Date().toISOString(),
    status: "new",
  };
}

/** Leadgen ids from a Meta webhook body (object "page", field "leadgen"). */
export function leadgenIds(body: unknown): { leadId: string; pageId?: string; formId?: string }[] {
  const out: { leadId: string; pageId?: string; formId?: string }[] = [];
  const b = body as { object?: string; entry?: { id?: string; changes?: { field?: string; value?: { leadgen_id?: string | number; page_id?: string | number; form_id?: string | number } }[] }[] };
  if (b?.object !== "page" || !Array.isArray(b.entry)) return out;
  for (const e of b.entry)
    for (const ch of e.changes ?? [])
      if (ch.field === "leadgen" && ch.value?.leadgen_id != null)
        out.push({ leadId: String(ch.value.leadgen_id), pageId: ch.value.page_id != null ? String(ch.value.page_id) : e.id, formId: ch.value.form_id != null ? String(ch.value.form_id) : undefined });
  return out;
}

/* ─────────────── Merging + de-duplication ─────────────── */

const digits = (p: string) => p.replace(/\D/g, "").slice(-10);

/** Is `b` the same person as `a`? Same Meta lead id, same email, or same 10-digit phone. */
export function samePerson(a: Pick<Lead, "email" | "phone" | "externalId">, b: Pick<Lead, "email" | "phone" | "externalId">) {
  if (a.externalId && a.externalId === b.externalId) return true;
  if (a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase()) return true;
  return digits(a.phone).length === 10 && digits(a.phone) === digits(b.phone);
}

/**
 * Adds incoming leads to a list. A repeat (same person still open in the pipeline) isn't added twice:
 * the open lead gets the new details noted on it instead, so the team sees they came back.
 * Returns the new list and how many were genuinely new.
 */
export function addInbound(existing: Lead[], incoming: Lead[]): { leads: Lead[]; added: number } {
  let leads = [...existing];
  let added = 0;
  for (const l of incoming) {
    if (leads.some((x) => x.externalId && x.externalId === l.externalId)) continue; // webhook retry
    const open = leads.find((x) => x.status !== "converted" && x.status !== "lost" && samePerson(x, l));
    if (open) {
      const note = `Came back ${new Date(l.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })} via ${SOURCE_META[sourceOf(l)].label}.`;
      leads = leads.map((x) => (x === open ? { ...x, phone: x.phone || l.phone, issues: x.issues ?? l.issues, timeline: x.timeline ?? l.timeline, consent: x.consent ?? l.consent, notes: [x.notes, note].filter(Boolean).join(" ") } : x));
      continue;
    }
    leads = [l, ...leads];
    added++;
  }
  return { leads, added };
}

/** Union by id for saving the workspace: leads only the server has (just arrived) are never dropped. */
export function mergeLeadLists(server: Lead[] = [], team: Lead[] = []): Lead[] {
  const ids = new Set(team.map((l) => l.id));
  return [...team, ...server.filter((l) => !ids.has(l.id))].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/* ─────────────── Scoring + reporting ─────────────── */

export type Heat = "hot" | "warm" | "cold";

/**
 * A quick read on how ready a lead is: urgency of their goal and timeline, reachability,
 * and how fresh they are. 0–100; 65+ is hot, 40+ warm.
 */
export function scoreLead(l: Lead, now = Date.now()): { score: number; heat: Heat; why: string[] } {
  let s = 20;
  const why: string[] = [];
  if (l.timeline === "In the next 3 months") { s += 25; why.push("needs results within 3 months"); }
  else if (l.timeline === "3–6 months") s += 15;
  else if (l.timeline === "6–12 months") s += 5;
  if (["Buy a home", "Car loan", "Rent an apartment", "Business funding"].includes(l.goal)) { s += 15; why.push(`goal: ${l.goal.toLowerCase()}`); }
  if (l.phone) s += 10;
  if (l.consent) { s += 5; why.push("OK'd calls and texts"); }
  if (l.issues?.length) { s += Math.min(10, l.issues.length * 4); if (l.issues.includes("Errors on my report")) why.push("reports errors"); }
  if (l.range === "550–619" || l.range === "620–679") s += 5;
  const hours = (now - new Date(l.createdAt).getTime()) / 36e5;
  if (hours < 1) { s += 15; why.push("arrived in the last hour"); }
  else if (hours < 24) s += 10;
  else if (hours > 24 * 14) s -= 15;
  const score = Math.max(0, Math.min(100, Math.round(s)));
  return { score, heat: score >= 65 ? "hot" : score >= 40 ? "warm" : "cold", why };
}

/** Minutes a new lead has waited for a first touch (null once contacted). */
export function waitingMinutes(l: Lead, now = Date.now()): number | null {
  if (l.status !== "new") return null;
  return Math.max(0, Math.round((now - new Date(l.createdAt).getTime()) / 6e4));
}

export const fmtWait = (min: number) => (min < 60 ? `${min}m` : min < 60 * 48 ? `${Math.round(min / 60)}h` : `${Math.round(min / 1440)}d`);

export type SourceRow = { source: LeadSource; leads: number; converted: number; rate: number };

/** Leads and conversions by source, biggest first. Converted clients stay counted under their source. */
export function bySource(leads: Lead[]): SourceRow[] {
  const m = new Map<LeadSource, SourceRow>();
  for (const l of leads) {
    const k = sourceOf(l);
    const row = m.get(k) ?? { source: k, leads: 0, converted: 0, rate: 0 };
    row.leads++;
    if (l.status === "converted") row.converted++;
    m.set(k, row);
  }
  return [...m.values()].map((r) => ({ ...r, rate: r.leads ? Math.round((r.converted / r.leads) * 100) : 0 })).sort((a, b) => b.leads - a.leads);
}

/** Campaign/ad name for display, from Meta names or UTM tags. */
export const campaignOf = (l: Lead) => l.attribution?.campaign ?? l.attribution?.utm_campaign ?? "";
