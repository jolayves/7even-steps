"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { absorbClients, clientAction, fmtDate, money, newId, remindInvoice, useStore, type Client } from "@/lib/store";
import { AGING_LABEL, billingRun, canRemind, lastFinishedPeriod, moneySummary, periodLabel, receivables, type AgingBucket } from "@/lib/billing";
import { useSync } from "@/lib/live";
import { useTeam } from "@/lib/useTeam";
import { recentPeriods } from "@/components/Vault";
import { PageHead } from "@/components/PageHead";
import { Section } from "@/components/ui";
import { Avatar, HelpTip, StageTag } from "@/components/crm";

type RunResult = { billed: { id: string; name: string; amount: number; autopay: boolean }[]; failed: { id: string; name: string; error: string }[]; skipped: { id: string; name: string; reasons: string[] }[] };

const BUCKET_COLOR: Record<AgingBucket, string> = { current: "#2f9e8f", "8-30": "#c9a24c", "31-60": "#d07a3a", "60+": "#c2394d" };

function Stat({ label, value, sub, tone = "paper" }: { label: string; value: string; sub?: string; tone?: "sage" | "mustard" | "paper" | "terra" }) {
  const bg = { sage: "bg-[color:var(--color-sage-soft)]/60", mustard: "bg-[color:var(--color-mustard-soft)]/60", paper: "bg-white/70", terra: "bg-[rgba(194,57,77,0.08)]" }[tone];
  return (
    <div className={`rounded-3xl p-5 ${bg}`}>
      <div className="label">{label}</div>
      <div className="display tabular mt-1.5 text-3xl">{value}</div>
      {sub && <div className="mt-1 text-[12px] text-[color:var(--color-ink-mute)]">{sub}</div>}
    </div>
  );
}

export default function BillingPage() {
  const clients = useStore((s) => s.clients);
  const { status, info } = useSync();
  const live = status !== "demo" && status !== "checking";
  const stripeOn = live && !!info?.payments;
  const { me } = useTeam();
  const canRun = !live || me?.role === "owner";
  const [period, setPeriod] = useState(lastFinishedPeriod());
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [err, setErr] = useState("");

  const sum = useMemo(() => moneySummary(clients), [clients]);
  const rows = useMemo(() => billingRun(clients, period), [clients, period]);
  const open = useMemo(() => receivables(clients), [clients]);
  const ready = rows.filter((r) => r.ok);
  const readyTotal = ready.reduce((n, r) => n + r.fee, 0);

  const run = async () => {
    setErr("");
    setResult(null);
    if (!ready.length) return;
    if (!stripeOn) {
      // Demo, or live without Stripe: record the invoices so cash/Zelle payments can be tracked.
      const label = `Credit repair services · ${periodLabel(period)}`;
      const today = new Date().toISOString().slice(0, 10);
      ready.forEach((r) =>
        clientAction(r.client.id, (c: Client) => ({
          ...c,
          invoices: [...c.invoices, { id: newId(), label, amount: r.fee, date: today, status: "due", period }],
          activity: [{ id: newId(), at: new Date().toISOString(), kind: "payment", text: `${label} billed · ${money(r.fee)}` }, ...c.activity],
        })),
      );
      setResult({ billed: ready.map((r) => ({ id: r.client.id, name: r.client.name, amount: r.fee, autopay: false })), failed: [], skipped: [] });
      return;
    }
    setBusy(true);
    const res = await fetch("/api/crm/billing/run", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ period, clientIds: ready.map((r) => r.client.id) }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(j.error ?? "The billing run didn't go through.");
    if (Array.isArray(j.clients)) absorbClients(j.clients);
    setResult(j);
  };

  const remindAll = () => open.filter((o) => canRemind(o.invoice)).forEach((o) => remindInvoice(o.client.id, o.invoice.id));
  const remindable = open.filter((o) => canRemind(o.invoice)).length;

  return (
    <>
      <PageHead eyebrow={stripeOn ? "Stripe connected" : live ? "Stripe not connected yet" : "Demo"} title="Get paid" />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Collected this month" value={money(sum.collectedThisMonth)} sub={`${money(sum.collectedLastMonth)} last month`} tone="sage" />
        <Stat label="Outstanding" value={money(sum.outstanding)} sub={`${open.length} open invoice${open.length === 1 ? "" : "s"}`} tone="mustard" />
        <Stat label="Monthly run rate" value={money(sum.monthlyRunRate)} sub="Fees of clients being worked now" />
        <Stat label="Declined cards" value={String(sum.failed)} sub={sum.failed ? "Remind them to update their card" : "None right now"} tone={sum.failed ? "terra" : "paper"} />
      </div>

      <Section
        title="Month-end billing run"
        className="mb-6"
        action={
          <select className="input py-2" style={{ width: 200 }} value={period} onChange={(e) => { setPeriod(e.target.value); setResult(null); }}>
            {recentPeriods().map((p) => <option key={p} value={p}>{periodLabel(p)}</option>)}
          </select>
        }
      >
        <p className="mb-4 text-[13.5px] text-[color:var(--color-ink-soft)]">
          Bill every client whose {periodLabel(period)} work is done, in one click. Each client is checked against the Credit Repair Organizations Act rules first
          <HelpTip>A month can only be billed after it ends, after the 3-day cancellation window, with a signed agreement on file, and once dispute work was mailed. The server checks this again before Stripe is called.</HelpTip>
          {" "}and anyone who doesn&apos;t pass is left out, with the reason.
        </p>

        <div className="grid gap-1">
          {rows.length === 0 && <p className="py-6 text-center text-[14px] text-[color:var(--color-ink-mute)]">No clients yet.</p>}
          {rows.map((r) => (
            <div key={r.client.id} className="row-hover flex flex-wrap items-center gap-3 rounded-2xl px-3 py-3 text-[14px]">
              <Avatar name={r.client.name} size={30} />
              <Link href={`/crm/clients/${r.client.id}?tab=billing`} className="min-w-[140px] flex-1 font-medium">{r.client.name}</Link>
              <StageTag stage={r.client.stage} />
              <span className="tabular w-20 text-right">{money(r.fee)}</span>
              {r.ok ? (
                <span className="pill w-28 justify-center" style={{ background: "rgba(47,158,143,0.18)", color: "#17675c" }}>Ready to bill</span>
              ) : (
                <span className="pill w-28 justify-center bg-[color:var(--color-paper)] text-[color:var(--color-ink-mute)]" title={r.reasons.join("\n")}>Not yet</span>
              )}
              {!r.ok && <span className="basis-full pl-[42px] text-[12px] text-[color:var(--color-ink-mute)]">{r.reasons[0]}{r.reasons.length > 1 ? ` (+${r.reasons.length - 1} more)` : ""}</span>}
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[color:var(--color-line)] pt-4">
          <button onClick={run} disabled={!ready.length || busy || !canRun} title={canRun ? undefined : "Only the owner can run month-end billing"} className="btn btn-ink disabled:cursor-not-allowed disabled:opacity-40">
            {busy ? "Billing…" : ready.length ? `${stripeOn ? "Send" : "Record"} ${ready.length} invoice${ready.length === 1 ? "" : "s"} · ${money(readyTotal)}` : "Nobody is ready to bill"}
          </button>
          <span className="text-[12.5px] text-[color:var(--color-ink-mute)]">
            {stripeOn ? "Saved cards are charged; everyone else gets a secure Stripe pay link by email." : "Without Stripe, invoices are recorded here so you can mark cash or Zelle payments as paid."}
          </span>
        </div>
        {err && <p className="mt-3 text-[13px] text-[color:var(--color-terracotta-deep)]">{err}</p>}
        {result && (
          <div className="mt-4 rounded-2xl bg-[color:var(--color-sage-soft)]/50 p-4 text-[13.5px]">
            <div className="font-medium">
              {result.billed.length} billed · {money(result.billed.reduce((n, b) => n + b.amount, 0))}
              {result.failed.length ? ` · ${result.failed.length} failed` : ""}
            </div>
            {result.failed.map((f) => <div key={f.id} className="mt-1 text-[color:var(--color-terracotta-deep)]">{f.name}: {f.error}</div>)}
            {result.skipped.map((s) => <div key={s.id} className="mt-1 text-[color:var(--color-ink-mute)]">{s.name} skipped: {s.reasons[0]}</div>)}
          </div>
        )}
      </Section>

      <Section
        title="Who owes what"
        action={remindable ? <button onClick={remindAll} className="btn btn-ghost py-2 text-[13px]">Remind {remindable}</button> : undefined}
      >
        <div className="mb-5 flex h-3 overflow-hidden rounded-full bg-[color:var(--color-paper)]">
          {(Object.keys(sum.aging) as AgingBucket[]).map((b) =>
            sum.aging[b] ? <div key={b} style={{ width: `${(sum.aging[b] / Math.max(1, sum.outstanding)) * 100}%`, background: BUCKET_COLOR[b] }} title={`${AGING_LABEL[b]}: ${money(sum.aging[b])}`} /> : null,
          )}
        </div>
        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.keys(sum.aging) as AgingBucket[]).map((b) => (
            <div key={b} className="flex items-center gap-2 text-[12.5px]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: BUCKET_COLOR[b] }} />
              <span className="text-[color:var(--color-ink-mute)]">{AGING_LABEL[b]}</span>
              <span className="tabular ml-auto font-medium">{money(sum.aging[b])}</span>
            </div>
          ))}
        </div>

        <div className="grid gap-1">
          {open.length === 0 && <p className="py-6 text-center text-[14px] text-[color:var(--color-ink-mute)]">Everyone is paid up ✨</p>}
          {open.map((o) => (
            <div key={o.invoice.id} className="row-hover flex flex-wrap items-center gap-3 rounded-2xl px-3 py-3 text-[14px]">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: BUCKET_COLOR[o.bucket] }} />
              <Link href={`/crm/clients/${o.client.id}?tab=billing`} className="w-40 font-medium">{o.client.name}</Link>
              <span className="min-w-[160px] flex-1 text-[color:var(--color-ink-soft)]">
                {o.invoice.label.replace(/^(Credit repair services|Monthly service) · /, "")}
                {o.invoice.failedAt && <span className="ml-2 rounded-full bg-[rgba(194,57,77,0.12)] px-2 py-0.5 text-[10.5px] text-[#c2394d]">Card declined</span>}
              </span>
              <span className="text-[12px] text-[color:var(--color-ink-mute)]">{o.days === 0 ? "Today" : `${o.days} day${o.days === 1 ? "" : "s"}`}</span>
              <span className="tabular w-16 text-right">{money(o.invoice.amount)}</span>
              <button
                onClick={() => remindInvoice(o.client.id, o.invoice.id)}
                disabled={!canRemind(o.invoice)}
                title={o.invoice.remindedAt ? `Last reminded ${fmtDate(o.invoice.remindedAt)}` : "Send a friendly reminder to their portal"}
                className="w-24 text-right text-[12.5px] text-[color:var(--color-terracotta-deep)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {canRemind(o.invoice) ? "Remind" : "Reminded"}
              </button>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[12px] text-[color:var(--color-ink-mute)]">Reminders go to the client&apos;s portal messages, at most once every 3 days per invoice.</p>
      </Section>
    </>
  );
}
