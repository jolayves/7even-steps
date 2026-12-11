"use client";

/* Pro-grade derivations: certified mail, CROA compliance, credit profile, calendar, CSV. */

import { BUREAUS, BUREAU_KEYS, type BureauKey } from "./brand";
import {
  RESPONSE_DAYS, addDays, clock, daysBetween, setState, todayISO,
  type Client, type DisputeItem, type MailMeta, type State, type Tradeline,
} from "./store";

/* ═══════════════════════════ Dates ═══════════════════════════ */

/** Add business days (skips Sat/Sun; federal holidays not counted). */
export function addBusinessDays(iso: string, n: number) {
  let d = iso;
  let left = n;
  while (left > 0) {
    d = addDays(d, 1);
    const day = new Date(d + "T12:00:00").getDay();
    if (day !== 0 && day !== 6) left--;
  }
  return d;
}

/** USPS Certified Mail usually lands in 2–5 days: we estimate 3 business days. */
export const estDelivery = (sent: string) => addBusinessDays(sent, 3);

/* ═══════════════════════════ Certified mail log ═══════════════════════════ */

export const mailKey = (clientId: string, b: BureauKey, sent: string) => `${clientId}:${b}:${sent}`;

export type MailPiece = {
  key: string;
  client: Client;
  bureau: BureauKey;
  sent: string;
  round: number;
  items: DisputeItem[];
  meta: MailMeta;
  /** Delivered date, or the estimate when not confirmed. */
  arrival: string;
  arrivalConfirmed: boolean;
  /** Working deadline: 30 days from mailing (matches the Dispute Tracker, the cautious choice). */
  due: string;
  /** Statutory outer limit: 30 days from the bureau receiving it. */
  legalDue: string;
  left: number;
  open: boolean; // any item still in dispute at this bureau
  stage: "transit" | "investigating" | "overdue" | "answered";
};

/** Every mailing, rebuilt from the items' sent dates and enriched with tracking details. */
export function mailLog(st: State): MailPiece[] {
  const out: MailPiece[] = [];
  const today = todayISO();
  for (const c of st.clients) {
    const groups = new Map<string, DisputeItem[]>();
    for (const i of c.items)
      for (const b of BUREAU_KEYS) {
        const sent = i.sent?.[b];
        if (!sent) continue;
        const k = mailKey(c.id, b, sent);
        groups.set(k, [...(groups.get(k) ?? []), i]);
      }
    for (const [key, items] of groups) {
      const [, b, sent] = key.split(":") as [string, BureauKey, string];
      const meta = st.mail?.[key] ?? seedMail(c.id, b, sent);
      const arrivalConfirmed = !!meta.delivered;
      const arrival = meta.delivered ?? estDelivery(sent);
      const due = addDays(sent, RESPONSE_DAYS);
      const legalDue = addDays(arrival, RESPONSE_DAYS);
      const open = items.some((i) => i.status[b] === "in_dispute");
      const left = daysBetween(today, due);
      const stage = !open ? "answered" : arrival > today ? "transit" : left < 0 ? "overdue" : "investigating";
      out.push({ key, client: c, bureau: b, sent, round: Math.max(...items.map((i) => i.round)), items, meta, arrival, arrivalConfirmed, due, legalDue, left, open, stage });
    }
  }
  return out.sort((a, b) => b.sent.localeCompare(a.sent));
}

/** Plausible sample tracking for the demo clients only. */
function seedMail(clientId: string, b: BureauKey, sent: string): MailMeta {
  if (!["c1", "c2", "c4"].includes(clientId)) return {};
  const n = [...`${clientId}${b}${sent}`].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 1e8, 7);
  const tracking = `9407 1118 9876 ${String(n).padStart(8, "0").replace(/(\d{4})(\d{4})/, "$1 $2")} ${String(n % 97).padStart(2, "0")}`;
  const delivered = estDelivery(sent) <= todayISO() ? estDelivery(sent) : undefined;
  return { tracking, delivered, returned: !!delivered };
}

export function setMail(key: string, patch: Partial<MailMeta>, base: MailMeta) {
  setState((s) => ({ ...s, mail: { ...(s.mail ?? {}), [key]: { ...base, ...(s.mail?.[key] ?? {}), ...patch } } }));
}

export const MAIL_STAGE: Record<MailPiece["stage"], { label: string; bg: string; fg: string }> = {
  transit: { label: "In transit", bg: "rgba(15,31,61,0.07)", fg: "#4b5a78" },
  investigating: { label: "Investigating", bg: "rgba(43,89,195,0.12)", fg: "#1b3d8f" },
  overdue: { label: "Past 30 days", bg: "rgba(194,57,77,0.12)", fg: "#b13245" },
  answered: { label: "Answered", bg: "rgba(47,158,143,0.16)", fg: "#17675c" },
};

/* ═══════════════════════════ CROA compliance ═══════════════════════════ */

export type Check = { key: string; label: string; detail: string; law: string; state: "ok" | "pending" | "missing"; manual: boolean; note?: string };

export const MANUAL_CHECKS = [
  { key: "rights", label: "“Consumer Credit File Rights” disclosure given", detail: "Must be given as a separate document before the contract is signed.", law: "CROA § 1679c" },
  { key: "contract", label: "Contract lists every required term", detail: "Total cost and payment terms, a full description of services, how long results should take, and your business name and address.", law: "CROA § 1679d" },
  { key: "cancelForm", label: "Notice of Cancellation form given", detail: "Two copies of the cancellation form, so the client can cancel within 3 business days.", law: "CROA § 1679e" },
  { key: "copies", label: "Client got copies of everything they signed", detail: "A copy of the signed contract and every disclosure.", law: "CROA § 1679d" },
] as const;

/** Sample clients start with their paperwork confirmed; real clients start empty. */
function compliance0(c: Client): Record<string, string> {
  if (c.compliance) return c.compliance;
  if (c.id === "c3") return { rights: c.joined, contract: c.joined };
  if (["c1", "c2", "c4"].includes(c.id)) return Object.fromEntries(MANUAL_CHECKS.map((m) => [m.key, c.joined]));
  return {};
}

/** When the sample clients' first round actually went out (their item dates only show the latest round). */
const SAMPLE_FIRST_WORK: Record<string, string> = { c1: "2026-07-14", c2: "2026-09-10", c4: "2026-02-24" };

/** Earliest mailing on record: item dates, the activity log (survives later rounds), or sample history. */
export function firstMailed(c: Client) {
  const dates = [
    ...(c.items.flatMap((i) => Object.values(i.sent ?? {})).filter(Boolean) as string[]),
    ...(c.activity ?? []).filter((a) => a.kind === "mailed").map((a) => a.at.slice(0, 10)),
    ...(SAMPLE_FIRST_WORK[c.id] ? [SAMPLE_FIRST_WORK[c.id]] : []),
  ];
  return dates.length ? dates.sort()[0] : null;
}

export function compliance(c: Client): { checks: Check[]; ok: number; total: number; cancelEnds: string } {
  const conf = compliance0(c);
  const cancelEnds = addBusinessDays(c.joined, 3);
  const first = firstMailed(c);
  const firstPaid = c.invoices.filter((i) => i.status === "paid").map((i) => i.date).sort()[0];
  const today = todayISO();

  const checks: Check[] = [
    ...MANUAL_CHECKS.map((m): Check => ({ ...m, manual: true, state: conf[m.key] ? "ok" : "missing", note: conf[m.key] ? `Confirmed ${conf[m.key]}` : undefined })),
    {
      key: "agreement", manual: false, law: "CROA § 1679d",
      label: "Signed service agreement on file", detail: "Comes from the Documents checklist.",
      state: c.docs.agreement ? "ok" : "missing",
    },
    {
      key: "cooling", manual: false, law: "CROA § 1679e",
      label: "No work before the 3-day cancellation window ended",
      detail: `Window ${cancelEnds < today ? "ended" : "ends"} ${cancelEnds} (3 business days after signing).`,
      state: first ? (first > cancelEnds ? "ok" : "missing") : cancelEnds < today ? "ok" : "pending",
      note: first ? `First letters mailed ${first}` : cancelEnds >= today ? "Hold letters until the window ends" : "No letters mailed yet",
    },
    {
      key: "advance", manual: false, law: "CROA § 1679b(b)",
      label: "No payment collected before services were performed",
      detail: "Charge only after the work for that period is done, never upfront.",
      state: !firstPaid ? "pending" : first && firstPaid >= first ? "ok" : "missing",
      note: firstPaid ? `First payment ${firstPaid}${first ? `, first letters ${first}` : ", but no letters mailed yet"}` : "No payments yet",
    },
    {
      key: "identity", manual: false, law: "FCRA § 1681i",
      label: "ID and proof of address on file", detail: "Bureaus can stall disputes they can't match to the consumer.",
      state: c.docs.id && c.docs.address ? "ok" : "missing",
    },
  ];
  return { checks, ok: checks.filter((x) => x.state === "ok").length, total: checks.length, cancelEnds };
}

export const confirmCheck = (c: Client, key: string, on: boolean) => {
  const next = { ...compliance0(c) };
  if (on) next[key] = todayISO();
  else delete next[key];
  return next;
};

/* ═══════════════════════════ Credit profile ═══════════════════════════ */

const tl = (creditor: string, kind: Tradeline["kind"], limit: number, balance: number, opened: string): Tradeline =>
  ({ id: `${creditor}-${opened}`.replace(/\W+/g, "").toLowerCase(), creditor, kind, limit, balance, opened, status: "Open" });

const SAMPLE_ACCOUNTS: Record<string, Tradeline[]> = {
  c1: [
    tl("Capital One Quicksilver", "Revolving", 3000, 1650, "2016-04"),
    tl("Discover it", "Revolving", 2500, 410, "2019-09"),
    tl("Chase Freedom", "Revolving", 1500, 1210, "2022-01"),
    tl("Toyota Financial", "Auto", 24000, 11800, "2023-06"),
  ],
  c2: [
    tl("Amex Blue Cash", "Revolving", 5000, 2300, "2018-02"),
    tl("Target RedCard", "Revolving", 800, 640, "2021-11"),
    tl("Navient Student Loan", "Installment", 18000, 9400, "2014-08"),
  ],
  c3: [
    tl("Credit One Bank", "Revolving", 500, 470, "2023-03"),
    tl("Mission Lane", "Revolving", 750, 300, "2024-05"),
  ],
  c4: [
    tl("Chase Sapphire", "Revolving", 12000, 640, "2015-07"),
    tl("Citi Double Cash", "Revolving", 6000, 0, "2017-10"),
    tl("Rocket Mortgage", "Mortgage", 310000, 306500, "2026-11"),
  ],
};

export const accountsOf = (c: Client) => c.accounts ?? SAMPLE_ACCOUNTS[c.id] ?? [];

const monthsSince = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  const now = new Date();
  return (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
};
export const fmtAge = (months: number) => {
  const y = Math.floor(months / 12);
  const m = months % 12;
  return y ? `${y} yr${y === 1 ? "" : "s"}${m ? ` ${m} mo` : ""}` : `${m} mo`;
};

export function creditProfile(c: Client) {
  const accts = accountsOf(c).filter((a) => a.status === "Open");
  const cards = accts.filter((a) => a.kind === "Revolving");
  const limit = cards.reduce((n, a) => n + a.limit, 0);
  const balance = cards.reduce((n, a) => n + a.balance, 0);
  const util = limit ? Math.round((balance / limit) * 100) : 0;
  const ages = accts.map((a) => monthsSince(a.opened));
  const avgAge = ages.length ? Math.round(ages.reduce((n, a) => n + a, 0) / ages.length) : 0;
  const oldest = ages.length ? Math.max(...ages) : 0;
  const newest = ages.length ? Math.min(...ages) : 0;
  const inquiries = c.items.filter((i) => i.type === "Hard inquiry" && BUREAU_KEYS.some((b) => i.status[b] !== "deleted")).length;
  const lates = c.items.filter((i) => i.type === "Late payment" && BUREAU_KEYS.some((b) => i.status[b] !== "deleted")).length;
  const derog = c.items.filter((i) => i.type !== "Late payment" && i.type !== "Hard inquiry" && BUREAU_KEYS.some((b) => i.status[b] !== "deleted")).length;
  const payTo = (pct: number) => Math.max(0, Math.ceil(balance - limit * pct));
  const mix = new Set(accts.map((a) => (a.kind === "Revolving" ? "rev" : "inst"))).size;
  const perCard = cards.map((a) => ({ ...a, util: a.limit ? Math.round((a.balance / a.limit) * 100) : 0, toThirty: Math.max(0, Math.ceil(a.balance - a.limit * 0.3)) }))
    .sort((a, b) => b.util - a.util);
  return { accts, cards, limit, balance, util, avgAge, oldest, newest, inquiries, lates, derog, payTo, mix, perCard };
}

/** FICO's five factors, graded from what we know. */
export function factorGrades(p: ReturnType<typeof creditProfile>) {
  const g = (ok: boolean, warn: boolean) => (ok ? "good" : warn ? "fair" : "poor") as "good" | "fair" | "poor";
  return [
    { name: "Payment history", weight: 35, grade: g(p.lates === 0 && p.derog === 0, p.lates + p.derog <= 2), note: p.lates + p.derog ? `${p.lates + p.derog} negative item${p.lates + p.derog === 1 ? "" : "s"} still reporting` : "No negatives reporting" },
    { name: "Amounts owed", weight: 30, grade: g(p.util < 10, p.util < 30), note: p.limit ? `${p.util}% card utilization` : "No open cards" },
    { name: "Length of history", weight: 15, grade: g(p.avgAge >= 84, p.avgAge >= 36), note: `Average age ${fmtAge(p.avgAge)}` },
    { name: "New credit", weight: 10, grade: g(p.inquiries === 0 && p.newest >= 12, p.inquiries <= 2), note: `${p.inquiries} inquir${p.inquiries === 1 ? "y" : "ies"} disputed or reporting` },
    { name: "Credit mix", weight: 10, grade: g(p.mix >= 2, p.accts.length > 0), note: p.mix >= 2 ? "Cards and loans" : "Only one kind of account" },
  ];
}

/* ═══════════════════════════ Calendar ═══════════════════════════ */

export type CalEvent = { date: string; kind: "response" | "task" | "invoice" | "cancel" | "delivery"; title: string; sub?: string; href: string };

export function calendarEvents(st: State): CalEvent[] {
  const ev: CalEvent[] = [];
  for (const m of mailLog(st)) {
    if (m.open) ev.push({ date: m.due, kind: "response", title: `${BUREAUS[m.bureau].name} response due`, sub: `${m.client.name} · ${m.items.length} item${m.items.length === 1 ? "" : "s"}`, href: `/crm/clients/${m.client.id}` });
    if (!m.arrivalConfirmed && m.open) ev.push({ date: m.arrival, kind: "delivery", title: `${BUREAUS[m.bureau].name} delivery (est.)`, sub: m.client.name, href: "/crm/mail" });
  }
  for (const t of st.tasks.filter((t) => !t.done)) {
    const c = st.clients.find((x) => x.id === t.clientId);
    ev.push({ date: t.due, kind: "task", title: t.title, sub: c?.name, href: "/crm/tasks" });
  }
  for (const c of st.clients) {
    for (const i of c.invoices.filter((i) => i.status === "due"))
      ev.push({ date: i.date, kind: "invoice", title: `$${i.amount} payment due`, sub: c.name, href: `/crm/clients/${c.id}?tab=billing` });
    if (c.stage === "onboarding") {
      const end = addBusinessDays(c.joined, 3);
      ev.push({ date: end, kind: "cancel", title: "Cancellation window ends", sub: `${c.name} · letters can go out after this`, href: `/crm/clients/${c.id}?tab=compliance` });
    }
  }
  return ev;
}

export const CAL_KIND: Record<CalEvent["kind"], { label: string; dot: string }> = {
  response: { label: "Bureau response due", dot: "#2b59c3" },
  delivery: { label: "Letter delivery", dot: "#8aa0c8" },
  task: { label: "Task", dot: "#c9a24c" },
  invoice: { label: "Payment due", dot: "#2f9e8f" },
  cancel: { label: "Cancel window ends", dot: "#c2394d" },
};

/* ═══════════════════════════ CSV ═══════════════════════════ */

export function downloadCSV(filename: string, rows: (string | number | undefined | null)[][]) {
  const esc = (v: string | number | undefined | null) => {
    const s = v == null ? "" : String(v);
    // Neutralise spreadsheet formulas, then quote.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const blob = new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export { clock };

