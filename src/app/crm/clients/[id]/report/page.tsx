"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { BRAND, BUREAUS, BUREAU_KEYS } from "@/lib/brand";
import { AGENCIES, avgScore, deletedCount, fmtDate, scoreGain, useStore } from "@/lib/store";
import { Logo } from "@/components/Logo";
import { ScoreChart } from "@/components/ScoreChart";
import { ScoreGauge } from "@/components/ScoreGauge";

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const c = useStore((s) => s.clients.find((x) => x.id === id));
  if (!c) return <div className="py-24 text-center">Client not found.</div>;

  const startAvg = c.history[0] ? Math.round((c.history[0].EQ + c.history[0].EX + c.history[0].TU) / 3) : avgScore(c);
  const gain = scoreGain(c);
  const deletions = c.items.flatMap((i) => BUREAU_KEYS.filter((b) => i.status[b] === "deleted").map((b) => ({ i, b })));
  const updated = c.items.flatMap((i) => BUREAU_KEYS.filter((b) => i.status[b] === "updated").map((b) => ({ i, b })));
  const agencies = AGENCIES.filter((a) => c.agencies?.[a.key] === "done");
  const open = c.items.filter((i) => BUREAU_KEYS.some((b) => ["negative", "in_dispute", "verified"].includes(i.status[b])));

  return (
    <>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/crm/clients/${c.id}`} className="text-[13px] text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">← {c.name}</Link>
        <div className="flex gap-2">
          <button className="btn btn-ghost" onClick={() => navigator.clipboard?.writeText(`Hi ${c.name.split(" ")[0]}! Here's your 7even Steps progress: your average score went from ${startAvg} to ${avgScore(c)} (+${gain} pts), with ${deletions.length} items deleted so far. Proud of you! – Toni`)}>Copy summary text</button>
          <button className="btn btn-ink" onClick={() => window.print()}>🖨 Print / save PDF</button>
        </div>
      </div>

      <article className="mx-auto max-w-[860px] overflow-hidden rounded-[32px] bg-white shadow-fluid-strong print:rounded-none print:shadow-none">
        {/* Cover band */}
        <div className="relative overflow-hidden bg-[color:var(--color-ink)] px-10 pb-12 pt-10 text-white">
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[color:var(--color-terracotta)] opacity-40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 left-10 h-72 w-72 rounded-full bg-[color:var(--color-mustard)] opacity-20 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <span className="text-white"><Logo size={28} /></span>
            <span className="text-[12px] text-white/60">{fmtDate(new Date().toISOString())}</span>
          </div>
          <div className="relative mt-12">
            <div className="label !text-white/50">Credit progress report</div>
            <h1 className="display mt-3 text-[48px] leading-[1.02]">{c.name}</h1>
            <p className="mt-2 text-white/70">Goal: {c.goal} · Client since {fmtDate(c.joined)}</p>
          </div>
          <div className="relative mt-10 grid grid-cols-3 gap-4">
            {[
              ["Starting average", startAvg],
              ["Today", avgScore(c)],
              ["Points gained", `${gain >= 0 ? "+" : ""}${gain}`],
            ].map(([l, v], i) => (
              <div key={l as string} className={`rounded-2xl p-5 ${i === 2 ? "bg-gradient-to-br from-[#d9b764] to-[#c9a24c] text-[color:var(--color-ink)]" : "bg-white/8 border border-white/10"}`}>
                <div className={`text-[11px] uppercase tracking-[0.14em] ${i === 2 ? "opacity-70" : "text-white/50"}`}>{l}</div>
                <div className="display tabular mt-2 text-[40px] leading-none">{v}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-10 px-10 py-10">
          <section>
            <h2 className="display text-2xl">Scores by bureau</h2>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {BUREAU_KEYS.map((k) => <ScoreGauge key={k} score={c.scores[k]} size={150} stroke={10} label={BUREAUS[k].name} />)}
            </div>
            <div className="mt-6"><ScoreChart history={c.history} height={200} /></div>
          </section>

          <section className="grid gap-6 md:grid-cols-2">
            <div>
              <h2 className="display text-2xl">Wins so far</h2>
              <p className="mt-1 text-[13px] text-[color:var(--color-ink-mute)]">{deletions.length} deletions · {updated.length} corrections across {c.items.length} disputed accounts</p>
              <ul className="mt-4 grid gap-2">
                {deletions.map(({ i, b }) => (
                  <li key={i.id + b} className="flex items-center justify-between rounded-xl bg-[color:var(--color-sage-soft)]/50 px-4 py-2.5 text-[14px]">
                    <span><span className="font-medium">{i.creditor}</span> <span className="text-[color:var(--color-ink-mute)]">· {i.type}</span></span>
                    <span className="text-[12px] font-medium text-[#17675c]">Deleted · {BUREAUS[b].name}</span>
                  </li>
                ))}
                {updated.map(({ i, b }) => (
                  <li key={i.id + b + "u"} className="flex items-center justify-between rounded-xl bg-[rgba(124,107,196,0.10)] px-4 py-2.5 text-[14px]">
                    <span className="font-medium">{i.creditor}</span>
                    <span className="text-[12px] font-medium text-[#4c3f99]">Corrected · {BUREAUS[b].name}</span>
                  </li>
                ))}
                {deletions.length + updated.length === 0 && <li className="text-[14px] text-[color:var(--color-ink-mute)]">Results will appear here as bureaus respond.</li>}
              </ul>
            </div>
            <div>
              <h2 className="display text-2xl">Still in progress</h2>
              <ul className="mt-4 grid gap-2">
                {open.map((i) => (
                  <li key={i.id} className="rounded-xl border border-[color:var(--color-line)] px-4 py-2.5 text-[14px]">
                    <span className="font-medium">{i.creditor}</span> <span className="text-[color:var(--color-ink-mute)]">· Round {i.round}</span>
                  </li>
                ))}
                {open.length === 0 && <li className="text-[14px] text-[color:var(--color-ink-mute)]">Nothing open. 🎉</li>}
              </ul>
              <h3 className="display mt-8 text-lg">Secondary agencies</h3>
              <p className="mt-1 text-[13px] text-[color:var(--color-ink-soft)]">{agencies.length} of {AGENCIES.length} opted out{agencies.length ? `: ${agencies.map((a) => a.name.split(" ")[0]).join(", ")}` : ""}</p>
            </div>
          </section>

          <section className="rounded-2xl bg-[color:var(--color-paper)] p-6">
            <h2 className="display text-xl">Next steps</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--color-ink-soft)]">
              Keep your credit monitoring active, keep card balances under 30% of their limits, and pay every bill on time.
              The bureaus typically take 30 to 45 days per round, and I&apos;ll keep you updated as results come in.
            </p>
            <p className="display-italic mt-4 text-lg text-[color:var(--color-terracotta-deep)]">Toni Bates</p>
          </section>

          <p className="text-[11px] leading-relaxed text-[color:var(--color-ink-mute)]">
            {BRAND.name} · {BRAND.phone} · {BRAND.email}. Results vary by person and report, and no specific deletion or score increase can be guaranteed.
          </p>
        </div>
      </article>
    </>
  );
}
