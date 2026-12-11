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
  const [y, m] = period.split("-").map(Number);
  const periodEnd = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); // last day of that month
  const first = firstMailed(c);
  const cancelEnds = addBusinessDays(c.joined, 3);
  if (!/^\d{4}-\d{2}$/.test(period)) reasons.push("Pick a month.");
  if (periodEnd >= today) reasons.push(`${periodLabel(period)} isn't over yet. Bill for it once the work is done.`);
  if (!c.docs.agreement) reasons.push("The signed service agreement isn't on file.");
  if (cancelEnds >= today) reasons.push(`The 3-day cancellation window runs until ${cancelEnds}.`);
  if (!first || first > periodEnd) reasons.push(`No dispute work was mailed by the end of ${periodLabel(period)}.`);
  if (c.invoices.some((i) => i.period === period)) reasons.push(`${periodLabel(period)} was already billed.`);
  return { ok: reasons.length === 0, reasons };
}
