"use client";

import { BUREAU_KEYS } from "@/lib/brand";
import { DOCS, avgScore, clientAction, clock, fmtShort, type Client } from "@/lib/store";

const MILESTONES = [
  { at: 580, label: "Fair" },
  { at: 670, label: "Good" },
  { at: 740, label: "Excellent" },
  { at: 800, label: "Exceptional" },
];

type Step = { id: string; title: string; why: string; auto?: boolean; done?: boolean; action?: { label: string; onClick: () => void } };

function steps(c: Client, openDocs?: () => void): Step[] {
  const goal = c.goal.toLowerCase();
  const hasLates = c.items.some((i) => i.type === "Late payment" && BUREAU_KEYS.some((b) => i.status[b] !== "deleted"));
  const missing = DOCS.filter((d) => !c.docs[d.key]);
  const out: Step[] = [];

  missing.forEach((d) =>
    out.push({
      id: `doc-${d.key}`, auto: true, done: false,
      title: `Upload your ${d.label.split(" (")[0].toLowerCase()}`,
      why: "Toni needs it to send your dispute letters.",
      action: openDocs ? { label: "Upload", onClick: openDocs } : undefined,
    })
  );
  out.push(
    { id: "monitoring", title: "Keep your credit monitoring active", why: "It's how Toni sees every bureau response and score change." },
    { id: "utilization", title: "Keep each card under 30% of its limit", why: "Utilization is about 30% of your score. Under 10% is even better, and it can move your score within a month." },
    { id: "autopay", title: "Turn on autopay for every account's minimum", why: "Payment history is the biggest factor in your score. One late payment can undo months of progress." },
  );
  if (hasLates) out.push({ id: "current", title: "Get any past-due accounts current", why: "Disputes work best when nothing new is going late at the same time." });
  out.push({ id: "no-new", title: "Hold off on new credit and keep old cards open", why: "New applications add hard inquiries, and closing old cards shortens your history and raises utilization." });
  if (/mortgage|home|house/.test(goal))
    out.push({ id: "mortgage", title: "Avoid big purchases and new debt before applying", why: "Mortgage lenders look at your middle score and your debt-to-income ratio. Keep both steady until you close." });
  if (/car|auto|vehicle/.test(goal))
    out.push({ id: "auto", title: "Wait for your next results before car shopping", why: "Each round can raise your score, which can mean a lower interest rate." });
  out.push({ id: "mail", title: "Send Toni any letters you get in the mail", why: "Bureaus and creditors often respond by mail. Snap a photo and send it in Messages." });

  return out.map((s) => (s.auto ? s : { ...s, done: !!c.habits?.[s.id] }));
}

export function ImprovePlan({ client: c, compact, onOpenDocs, onSeeAll }: { client: Client; compact?: boolean; onOpenDocs?: () => void; onSeeAll?: () => void }) {
  const avg = avgScore(c);
  const sorted = [...BUREAU_KEYS.map((k) => c.scores[k])].sort((a, b) => a - b);
  const middle = sorted[1];
  const next = MILESTONES.find((m) => m.at > avg);
  const prevAt = [...MILESTONES].reverse().find((m) => m.at <= avg)?.at ?? 300;
  const pct = next ? Math.round(((avg - prevAt) / (next.at - prevAt)) * 100) : 100;

  const clocks = c.items.flatMap((i) => BUREAU_KEYS.map((b) => clock(i, b)).filter(Boolean)) as NonNullable<ReturnType<typeof clock>>[];
  const upcoming = clocks.filter((k) => k.left >= 0);
  const nextResult = upcoming.length ? upcoming.reduce((a, b) => (a.due < b.due ? a : b)).due : null;
  const late = clocks.length - upcoming.length;
  const inDispute = clocks.length;
  const all = steps(c, onOpenDocs);
  const doneCount = all.filter((s) => s.done).length;
  const toggle = (id: string, v: boolean) => clientAction(c.id, (x) => ({ ...x, habits: { ...(x.habits ?? {}), [id]: v } }));
  const shown = compact ? all.filter((s) => !s.done).slice(0, 3) : all;
  const mortgage = /mortgage|home|house/.test(c.goal.toLowerCase());

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.35fr]">
      {/* Milestone */}
      <div className="relative self-start overflow-hidden rounded-[28px] bg-[color:var(--color-ink)] p-7 text-white shadow-fluid-strong lg:sticky lg:top-6">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[color:var(--color-terracotta)] opacity-40 blur-3xl breathe" />
        <div className="label relative !text-white/50">Your next milestone</div>
        {next ? (
          <>
            <div className="display relative mt-3 text-[34px] leading-tight">
              {next.at - avg} points to <span className="display-italic text-[color:var(--color-mustard)]">{next.label}</span>
            </div>
            <div className="relative mt-5 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-[#6fa3ea] to-[#d9b764] transition-all duration-700" style={{ width: `${Math.max(4, pct)}%` }} />
            </div>
            <div className="relative mt-2 flex justify-between text-[12px] text-white/50">
              <span>Today {avg}</span><span>{next.label} {next.at}</span>
            </div>
          </>
        ) : (
          <div className="display relative mt-3 text-[34px] leading-tight">You&apos;re in the <span className="display-italic text-[color:var(--color-mustard)]">top tier</span>.</div>
        )}
        <div className="relative mt-6 grid gap-3 text-[13.5px]">
          {mortgage && (
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <span className="text-white/55">Mortgage lenders use your middle score:</span> <span className="font-semibold">{middle}</span>
            </div>
          )}
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
            {inDispute > 0 ? (
              <><span className="text-white/55">Toni is working on</span> <span className="font-semibold">{inDispute} dispute{inDispute === 1 ? "" : "s"}</span>{nextResult && <><span className="text-white/55">. Next results expected around</span> <span className="font-semibold">{fmtShort(nextResult)}</span></>}.{late > 0 && <span className="text-white/55"> She&apos;s following up on {late === 1 ? "a bureau that" : `${late} bureaus that`} missed the 30-day window.</span>}</>
            ) : (
              <span className="text-white/70">Toni is preparing your next round of disputes.</span>
            )}
          </div>
        </div>
      </div>

      {/* Steps */}
      <div className="card-elev p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="display text-xl">Your plan to improve</h2>
            <p className="mt-0.5 text-[13px] text-[color:var(--color-ink-mute)]">
              {compact ? "Your next steps. Toni handles the disputes." : `${doneCount} of ${all.filter((s) => !s.auto).length} habits checked off. Toni handles the disputes, and these are yours.`}
            </p>
          </div>
          {compact && onSeeAll && <button onClick={onSeeAll} className="shrink-0 text-[13px] text-[color:var(--color-terracotta-deep)]">Full plan →</button>}
        </div>
        <div className="mt-4 grid gap-2">
          {shown.map((s) => (
            <div key={s.id} className={`flex items-start gap-3.5 rounded-2xl border px-4 py-3.5 transition ${s.done ? "border-transparent bg-[color:var(--color-sage-soft)]/45" : "border-[color:var(--color-line)] bg-white/70"}`}>
              {s.auto ? (
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-mustard-soft)] text-[12px] text-[#80601a]">!</span>
              ) : (
                <button
                  onClick={() => toggle(s.id, !s.done)}
                  aria-pressed={s.done}
                  aria-label={s.done ? `Mark "${s.title}" not done` : `Mark "${s.title}" done`}
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] transition ${s.done ? "bg-[color:var(--color-sage)] text-white" : "border-2 border-[color:var(--color-line-strong)] hover:border-[color:var(--color-sage)]"}`}
                >
                  {s.done ? "✓" : ""}
                </button>
              )}
              <div className="min-w-0 flex-1">
                <div className={`text-[14.5px] font-medium ${s.done ? "text-[color:var(--color-ink-soft)] line-through decoration-[color:var(--color-sage)]/60" : ""}`}>{s.title}</div>
                <div className="mt-0.5 text-[13px] leading-relaxed text-[color:var(--color-ink-mute)]">{s.why}</div>
              </div>
              {s.action && <button onClick={s.action.onClick} className="btn btn-ink shrink-0 py-1.5 text-[12px]">{s.action.label}</button>}
            </div>
          ))}
          {shown.length === 0 && <p className="rounded-2xl bg-[color:var(--color-sage-soft)]/50 px-4 py-6 text-center text-[14px] text-[#17675c]">You&apos;re on top of everything. Keep it up! 🎉</p>}
        </div>
      </div>
    </div>
  );
}
