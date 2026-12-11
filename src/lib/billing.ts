/* Billing rules shared by the CRM (browser) and the billing API (server). No "use client" on purpose. */
import type { Client } from "./store";

const DAY = 864e5;
const todayISO = () => new Date().toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => new Date(new Date(iso + "T12:00:00").getTime() + n * DAY).toISOString().slice(0, 10);
function addBusinessDays(iso: string, n: number) {
  let d = iso;
  let left = n;
  while (left > 0) {
    d = addDays(d, 1);
    const day = new Date(d + "T12:00:00").getDay();
    if (day !== 0 && day !== 6) left--;
  }
  return d;
}
const SAMPLE_FIRST_WORK: Record<string, string> = { c1: "2026-07-14", c2: "2026-09-10", c4: "2026-02-24" };
function firstMailed(c: Client) {
  const dates = [
    ...(c.items.flatMap((i) => Object.values(i.sent ?? {})).filter(Boolean) as string[]),
    ...(c.activity ?? []).filter((a) => a.kind === "mailed").map((a) => a.at.slice(0, 10)),
    ...(SAMPLE_FIRST_WORK[c.id] ? [SAMPLE_FIRST_WORK[c.id]] : []),
  ];
  return dates.length ? dates.sort()[0] : null;
}

export const periodLabel = (period: string) =>
  new Date(period + "-15T12:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });

/** The last fully finished month, e.g. "2026-11" on Dec 10. */
export const lastFinishedPeriod = (today = todayISO()) => {
  const d = new Date(today.slice(0, 7) + "-01T12:00:00");
  d.setMonth(d.getMonth() - 1);
  return d.toISOString().slice(0, 7);
};

/**
 * Credit repair can't be paid for in advance. A month can be billed only once that month is over,
 * the 3-day cancellation window has passed, the agreement is signed, and work had started by then.
 */
export function canBill(c: Client, period: string, today = todayISO()): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return { ok: false, reasons: ["Pick a month."] };
  const [y, m] = period.split("-").map(Number);
  const periodEnd = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); // last day of that month
  const first = firstMailed(c);
  const cancelEnds = addBusinessDays(c.joined, 3);
  if (periodEnd >= today) reasons.push(`${periodLabel(period)} isn't over yet. Bill for it once the work is done.`);
  if (!c.docs.agreement) reasons.push("The signed service agreement isn't on file.");
  if (cancelEnds >= today) reasons.push(`The 3-day cancellation window runs until ${cancelEnds}.`);
  if (!first || first > periodEnd) reasons.push(`No dispute work was mailed by the end of ${periodLabel(period)}.`);
  if (c.invoices.some((i) => i.period === period)) reasons.push(`${periodLabel(period)} was already billed.`);
  return { ok: reasons.length === 0, reasons };
}

/* ─────────────── Getting paid: fees, the month-end billing run, and receivables ─────────────── */

export const DEFAULT_FEE = 99;
export const MAX_FEE = 5000;

/** The client's monthly fee: the explicit `fee`, else the first $ amount in their plan name, else $99. */
export function monthlyFee(c: Pick<Client, "fee" | "plan">): number {
  if (typeof c.fee === "number" && c.fee >= 1 && c.fee <= MAX_FEE) return Math.round(c.fee);
  const m = /\$\s?(\d{1,4}(?:\.\d{1,2})?)/.exec(c.plan ?? "");
  const n = m ? Math.round(Number(m[1])) : NaN;
  return n >= 1 && n <= MAX_FEE ? n : DEFAULT_FEE;
}

export type RunRow = { client: Client; fee: number; ok: boolean; reasons: string[] };

/**
 * Everyone who could owe for `period`: onboarding and active clients. Leads have no agreement yet, and
 * graduated clients are finished, so their last months are billed one at a time from their own file.
 * Each row carries the CROA guard result, so the run bills only the rows marked ok.
 */
export function billingRun(clients: Client[], period: string, today = todayISO()): RunRow[] {
  return clients
    .filter((c) => c.stage === "onboarding" || c.stage === "active")
    .map((c) => ({ client: c, fee: monthlyFee(c), ...canBill(c, period, today) }))
    .sort((a, b) => Number(b.ok) - Number(a.ok) || a.client.name.localeCompare(b.client.name));
}

export type AgingBucket = "current" | "8-30" | "31-60" | "60+";
export const AGING_LABEL: Record<AgingBucket, string> = { current: "0–7 days", "8-30": "8–30 days", "31-60": "31–60 days", "60+": "Over 60 days" };

const daysSince = (iso: string, today: string) => Math.floor((new Date(today + "T12:00:00").getTime() - new Date(iso.slice(0, 10) + "T12:00:00").getTime()) / DAY);

export function agingBucket(days: number): AgingBucket {
  if (days <= 7) return "current";
  if (days <= 30) return "8-30";
  if (days <= 60) return "31-60";
  return "60+";
}

export type OpenInvoice = { client: Client; invoice: Client["invoices"][number]; days: number; bucket: AgingBucket };

/** Every unpaid invoice, oldest first, with how long it has been open. */
export function receivables(clients: Client[], today = todayISO()): OpenInvoice[] {
  return clients
    .flatMap((c) => c.invoices.filter((i) => i.status === "due").map((invoice) => {
      const days = Math.max(0, daysSince(invoice.date, today));
      return { client: c, invoice, days, bucket: agingBucket(days) };
    }))
    .sort((a, b) => b.days - a.days);
}

export type MoneySummary = {
  collectedThisMonth: number;
  collectedLastMonth: number;
  outstanding: number;
  failed: number;
  aging: Record<AgingBucket, number>;
  /** Sum of monthly fees for clients currently being worked (onboarding + active). */
  monthlyRunRate: number;
};

export function moneySummary(clients: Client[], today = todayISO()): MoneySummary {
  const thisMonth = today.slice(0, 7);
  const lastMonth = lastFinishedPeriod(today);
  const paidIn = (month: string) =>
    clients.flatMap((c) => c.invoices).filter((i) => i.status === "paid" && (i.paidAt ?? i.date).slice(0, 7) === month).reduce((n, i) => n + i.amount, 0);
  const open = receivables(clients, today);
  const aging: Record<AgingBucket, number> = { current: 0, "8-30": 0, "31-60": 0, "60+": 0 };
  open.forEach((o) => (aging[o.bucket] += o.invoice.amount));
  return {
    collectedThisMonth: paidIn(thisMonth),
    collectedLastMonth: paidIn(lastMonth),
    outstanding: open.reduce((n, o) => n + o.invoice.amount, 0),
    failed: open.filter((o) => o.invoice.failedAt).length,
    aging,
    monthlyRunRate: clients.filter((c) => c.stage === "active" || c.stage === "onboarding").reduce((n, c) => n + monthlyFee(c), 0),
  };
}

/** Reminders are capped at one every 3 days per invoice so clients aren't nagged. */
export function canRemind(inv: { status: string; remindedAt?: string }, now = new Date()): boolean {
  if (inv.status === "paid") return false;
  return !inv.remindedAt || now.getTime() - new Date(inv.remindedAt).getTime() >= 3 * DAY;
}
