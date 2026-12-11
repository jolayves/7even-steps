"use client";

import { useState } from "react";
import Link from "next/link";
import { OFFER, BUREAUS, BUREAU_KEYS } from "@/lib/brand";
import {
  STAGES, avgScore, clock, deletedCount, deriveActions, fmtShort, scoreGain, snooze, updateClient, useStore,
  type ActionItem, type Stage,
} from "@/lib/store";
import { Kpi } from "@/components/ui";
import { PageHead } from "@/components/PageHead";
import { HelpTip, actionMeta } from "@/components/crm";

const STAGE_COLOR: Record<Stage, string> = {
  lead: "var(--color-ink-mute)",
  onboarding: "var(--color-mustard)",
  active: "var(--color-terracotta)",
  graduated: "var(--color-sage)",
};

const FILTERS: { key: string; label: string; kinds: ActionItem["kind"][] | null }[] = [
  { key: "all", label: "All", kinds: null },
  { key: "urgent", label: "Urgent", kinds: null },
  { key: "disputes", label: "Disputes", kinds: ["overdue", "due", "next-round", "ready"] },
  { key: "clients", label: "Clients", kinds: ["message", "docs", "lead", "task"] },
  { key: "money", label: "Billing", kinds: ["invoice"] },
];

export default function CrmHome() {
  const st = useStore((s) => s);
  const [filter, setFilter] = useState("all");
  const [all, setAll] = useState(false);
  const actions = deriveActions(st);
  const f = FILTERS.find((x) => x.key === filter)!;
  const shown = actions.filter((a) => (filter === "urgent" ? a.priority === 1 : !f.kinds || f.kinds.includes(a.kind)));

  const active = st.clients.filter((c) => c.stage === "active" || c.stage === "onboarding");
  const founding = st.clients.filter((c) => c.plan.startsWith("Founding")).length;
  const mrr = active.length * OFFER.price;
  const deletions = st.clients.reduce((n, c) => n + deletedCount(c), 0);
  const gains = st.clients.filter((c) => c.stage !== "lead").map(scoreGain);
  const avgGain = gains.length ? Math.round(gains.reduce((a, b) => a + b, 0) / gains.length) : 0;
  const urgent = actions.filter((a) => a.priority === 1).length;

  // Upcoming bureau deadlines, next 30 days
  const deadlines = st.clients.flatMap((c) =>
    c.items.flatMap((i) => BUREAU_KEYS.map((b) => ({ c, i, b, k: clock(i, b) })).filter((x) => x.k))
  );
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <>
      <PageHead
        eyebrow={today}
        title={<>{greet}, <span className="display-italic shimmer">Toni</span>.</>}
        action={
          <div className="flex gap-2">
            <button className="btn btn-ghost hidden sm:inline-flex" onClick={() => window.dispatchEvent(new Event("open-palette"))}>
              Search <kbd className="rounded-md border border-[color:var(--color-line-strong)] px-1.5 text-[11px] text-[color:var(--color-ink-mute)]">⌘K</kbd>
            </button>
            <Link href="/crm/clients?new=1" className="btn btn-ink">+ New client</Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" data-tour="kpis">
        <Kpi label="Active clients" value={active.length} sub={`${founding} of ${OFFER.foundingSpots} founding spots used`} />
        <Kpi label="Monthly revenue" value={`$${mrr.toLocaleString()}`} sub={`At $${OFFER.price}/mo founding rate`} accent="var(--color-mustard-soft)" />
        <Kpi label="Items deleted" value={deletions} sub="Across all bureaus" accent="var(--color-sage-soft)" />
        <Kpi label="Avg. points gained" value={`+${avgGain}`} sub="Per client since joining" accent="var(--color-sage-soft)" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        {/* ACTION CENTER */}
        <section className="card-elev p-6" data-tour="actions">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="display flex items-center text-2xl">
                Action Center
                <HelpTip>
                  Your to-do list writes itself. The CRM watches every bureau&apos;s 30-day clock, client message,
                  missing document and unpaid invoice, then lists what needs you, most urgent first.
                </HelpTip>
              </h2>
              <p className="mt-1 text-[13px] text-[color:var(--color-ink-mute)]">
                {actions.length === 0 ? "You're all caught up." : `${actions.length} things need you${urgent ? ` · ${urgent} urgent` : ""}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((x) => (
                <button key={x.key} className="chip-fluid px-3 py-1.5 text-[12px]" aria-pressed={filter === x.key} onClick={() => setFilter(x.key)}>{x.label}</button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-2">
            {shown.length === 0 && (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-[color:var(--color-line-strong)] py-12 text-center">
                <span className="breathe text-3xl">✨</span>
                <p className="mt-3 text-[14px] text-[color:var(--color-ink-soft)]">Nothing here. Enjoy the calm.</p>
              </div>
            )}
            {(all ? shown : shown.slice(0, 6)).map((a) => {
              const m = actionMeta(a.kind);
              const who = a.clientId ? st.clients.find((c) => c.id === a.clientId)?.name : undefined;
              return (
                <div key={a.id} className="group flex items-start gap-4 rounded-2xl border border-[color:var(--color-line)] bg-white/70 p-4 transition hover:border-[color:var(--color-line-strong)] hover:bg-white hover:shadow-[var(--shadow-warm-sm)]">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] font-semibold" style={{ background: m.bg, color: m.color }}>{m.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {who && <span className="text-[12px] font-medium text-[color:var(--color-terracotta-deep)]">{who}</span>}
                      <span className="text-[14.5px] font-medium">{a.title}</span>
                      {a.priority === 1 && <span className="pill" style={{ background: "rgba(194,57,77,0.10)", color: "#b13245" }}>Urgent</span>}
                    </div>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-[color:var(--color-ink-soft)]">{a.detail}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button onClick={() => snooze(a.id)} className="hidden rounded-full px-2.5 py-1.5 text-[12px] text-[color:var(--color-ink-mute)] opacity-0 transition hover:bg-[color:var(--color-paper)] group-hover:opacity-100 sm:block" title="Hide until tomorrow">Snooze</button>
                    <Link href={a.href} className="btn btn-ink py-2 text-[12.5px]">{a.cta}</Link>
                  </div>
                </div>
              );
            })}
            {shown.length > 6 && (
              <button className="mt-1 rounded-2xl py-2.5 text-[13px] font-medium text-[color:var(--color-terracotta-deep)] transition hover:bg-white/70" onClick={() => setAll(!all)}>
                {all ? "Show less" : `Show all ${shown.length} →`}
              </button>
            )}
          </div>
        </section>

        <div className="grid content-start gap-6">
          {/* DEADLINES */}
          <section className="card-elev p-6" data-tour="deadlines">
            <div className="flex items-center justify-between">
              <h2 className="display flex items-center text-xl">
                Bureau clock
                <HelpTip>
                  Credit bureaus generally have 30 days to investigate a dispute. Each dot is a dispute waiting on a
                  bureau. Gold means due within 5 days, red means the window has passed.
                </HelpTip>
              </h2>
              <Link href="/crm/disputes" className="text-[13px] text-[color:var(--color-terracotta-deep)]">Tracker →</Link>
            </div>
            <div className="relative mt-6 h-16">
              <div className="absolute inset-x-0 top-7 h-1 rounded-full bg-gradient-to-r from-[#c2394d]/30 via-[color:var(--color-mustard)]/40 to-[color:var(--color-terracotta)]/25" />
              {[0, 7, 14, 21, 30].map((d) => (
                <span key={d} className="absolute top-11 -translate-x-1/2 text-[10px] text-[color:var(--color-ink-mute)]" style={{ left: `${(d / 30) * 100}%` }}>{d === 0 ? "Today" : `${d}d`}</span>
              ))}
              {deadlines.map(({ c, i, b, k }, n) => {
                const pos = Math.max(0, Math.min(30, k!.left)) / 30;
                const color = k!.left < 0 ? "#c2394d" : k!.left <= 5 ? "#c9a24c" : "#2b59c3";
                return (
                  <Link
                    key={`${i.id}-${b}`}
                    href={`/crm/clients/${c.id}`}
                    title={`${c.name} · ${i.creditor} · ${BUREAUS[b].name} · ${k!.left < 0 ? `${-k!.left}d late` : `due ${fmtShort(k!.due)}`}`}
                    className="absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white shadow-fluid transition hover:scale-150"
                    style={{ left: `${pos * 100}%`, top: 20 + ((n % 3) - 1) * 9, background: color }}
                  />
                );
              })}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              {[
                ["Late", deadlines.filter((d) => d.k!.left < 0).length, "#c2394d"],
                ["≤ 5 days", deadlines.filter((d) => d.k!.left >= 0 && d.k!.left <= 5).length, "#80601a"],
                ["Waiting", deadlines.filter((d) => d.k!.left > 5).length, "#1b3d8f"],
              ].map(([l, n, c]) => (
                <div key={l as string} className="rounded-xl bg-[color:var(--color-paper)] py-2.5">
                  <div className="display tabular text-xl" style={{ color: c as string }}>{n}</div>
                  <div className="text-[11px] text-[color:var(--color-ink-mute)]">{l}</div>
                </div>
              ))}
            </div>
          </section>

          {/* FOUNDING SPOTS */}
          <section className="relative overflow-hidden rounded-[24px] bg-[color:var(--color-ink)] p-6 text-white shadow-fluid-strong">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[color:var(--color-terracotta)] opacity-40 blur-3xl breathe" />
            <div className="label relative !text-white/50">Founding spots</div>
            <div className="display relative mt-1 text-3xl">{Math.max(0, OFFER.foundingSpots - founding)} remaining</div>
            <div className="relative mt-4 flex gap-1.5">
              {Array.from({ length: OFFER.foundingSpots }).map((_, i) => (
                <div key={i} className={`h-2.5 flex-1 rounded-full ${i < founding ? "bg-gradient-to-r from-[#d9b764] to-[#c9a24c]" : "border border-dashed border-white/25"}`} />
              ))}
            </div>
            <p className="relative mt-4 text-[12.5px] text-white/60">Raise the monthly rate for new clients once these fill.</p>
          </section>
        </div>
      </div>

      {/* PIPELINE */}
      <h2 className="display mb-4 mt-10 flex items-center text-2xl" data-tour="pipeline">
        Pipeline
        <HelpTip>Drag a client card into another column to change their stage. Leads come in from the intake form on the website.</HelpTip>
      </h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STAGES.map((stage) => {
          const list = stage.key === "lead" ? [] : st.clients.filter((c) => c.stage === stage.key);
          const leads = stage.key === "lead" ? st.leads.filter((l) => l.status !== "converted" && l.status !== "lost") : [];
          return (
            <div
              key={stage.key}
              className="glass rounded-[24px] p-3"
              onDragOver={(e) => stage.key !== "lead" && e.preventDefault()}
              onDrop={(e) => { const id = e.dataTransfer.getData("text"); if (id && stage.key !== "lead") updateClient(id, { stage: stage.key }); }}
            >
              <div className="flex items-center justify-between px-2 pb-3 pt-1">
                <span className="flex items-center gap-2 text-[13px] font-medium"><span className="h-2 w-2 rounded-full" style={{ background: STAGE_COLOR[stage.key] }} />{stage.label}</span>
                <span className="text-[12px] text-[color:var(--color-ink-mute)]">{list.length + leads.length}</span>
              </div>
              <div className="grid min-h-[110px] gap-2">
                {leads.map((l) => (
                  <Link key={l.id} href="/crm/leads" className="rounded-2xl border border-[color:var(--color-line)] bg-white p-3 shadow-[var(--shadow-warm-sm)] transition hover:-translate-y-0.5">
                    <div className="text-[14px] font-medium">{l.name}</div>
                    <div className="mt-0.5 text-[12px] text-[color:var(--color-ink-mute)]">{l.goal} · {l.range}</div>
                  </Link>
                ))}
                {list.map((c) => (
                  <Link key={c.id} href={`/crm/clients/${c.id}`} draggable onDragStart={(e) => e.dataTransfer.setData("text", c.id)} className="cursor-grab rounded-2xl border border-[color:var(--color-line)] bg-white p-3 shadow-[var(--shadow-warm-sm)] transition hover:-translate-y-0.5 active:cursor-grabbing">
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-medium">{c.name}</span>
                      <span className="display tabular text-[15px]">{avgScore(c)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[12px] text-[color:var(--color-ink-mute)]">
                      <span>{c.items.length} items · {deletedCount(c)} deleted</span>
                      {scoreGain(c) > 0 && <span className="text-[#17675c]">+{scoreGain(c)}</span>}
                    </div>
                  </Link>
                ))}
                {list.length + leads.length === 0 && <div className="flex items-center justify-center rounded-2xl border border-dashed border-[color:var(--color-line-strong)] p-6 text-[12px] text-[color:var(--color-ink-mute)]">Drop clients here</div>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
