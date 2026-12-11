"use client";

import { BUREAUS, BUREAU_KEYS, OFFER } from "@/lib/brand";
import { STATUS_META, avgScore, money, scoreGain, useStore, type ItemStatus, type ItemType } from "@/lib/store";
import { PageHead } from "@/components/PageHead";
import { Section } from "@/components/ui";
import { HelpTip } from "@/components/crm";

function Bar({ label, value, max, sub, color }: { label: string; value: number; max: number; sub: string; color: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
        <span>{label}</span>
        <span className="tabular text-[color:var(--color-ink-soft)]">{sub}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-[color:var(--color-paper)]">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${max ? (value / max) * 100 : 0}%`, background: color }} />
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const st = useStore((s) => s);
  const items = st.clients.flatMap((c) => c.items);
  const lines = items.flatMap((i) => BUREAU_KEYS.map((b) => ({ i, b, s: i.status[b] })));
  const resolvedSet: ItemStatus[] = ["deleted", "updated", "verified"];

  const byBureau = BUREAU_KEYS.map((b) => {
    const l = lines.filter((x) => x.b === b);
    const resolved = l.filter((x) => resolvedSet.includes(x.s)).length;
    const del = l.filter((x) => x.s === "deleted").length;
    return { b, del, resolved, rate: resolved ? Math.round((del / resolved) * 100) : 0 };
  });
  const types = [...new Set(items.map((i) => i.type))] as ItemType[];
  const byType = types.map((t) => {
    const l = lines.filter((x) => x.i.type === t);
    const resolved = l.filter((x) => resolvedSet.includes(x.s)).length;
    const del = l.filter((x) => x.s === "deleted").length;
    return { t, del, total: l.length, rate: resolved ? Math.round((del / resolved) * 100) : 0 };
  }).sort((a, b) => b.del - a.del);
  const mix = (Object.keys(STATUS_META) as ItemStatus[]).map((s) => ({ s, n: lines.filter((x) => x.s === s).length }));

  // Revenue by month from paid invoices
  const rev: Record<string, number> = {};
  st.clients.forEach((c) => c.invoices.filter((i) => i.status === "paid").forEach((i) => {
    const k = i.date.slice(0, 7);
    rev[k] = (rev[k] ?? 0) + i.amount;
  }));
  const months = Object.keys(rev).sort().slice(-6);
  const maxRev = Math.max(1, ...months.map((m) => rev[m]));
  const collected = Object.values(rev).reduce((a, b) => a + b, 0);
  const active = st.clients.filter((c) => c.stage === "active" || c.stage === "onboarding").length;
  const gains = st.clients.map(scoreGain);
  const funnel = [
    { label: "Leads", n: st.leads.length + st.clients.length },
    { label: "Became clients", n: st.clients.length },
    { label: "Disputing", n: st.clients.filter((c) => c.stage === "active" || c.stage === "graduated").length },
    { label: "Graduated", n: st.clients.filter((c) => c.stage === "graduated").length },
  ];
  const totalRes = byBureau.reduce((n, b) => n + b.resolved, 0);
  const totalDel = byBureau.reduce((n, b) => n + b.del, 0);

  return (
    <>
      <PageHead eyebrow="How the business is doing" title="Analytics" />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          ["Deletion rate", `${totalRes ? Math.round((totalDel / totalRes) * 100) : 0}%`, "of bureau results"],
          ["Revenue collected", money(collected), `${money(active * OFFER.price)}/mo recurring`],
          ["Avg. points gained", `+${gains.length ? Math.round(gains.reduce((a, b) => a + b, 0) / gains.length) : 0}`, "per client"],
          ["Avg. score today", st.clients.length ? Math.round(st.clients.reduce((n, c) => n + avgScore(c), 0) / st.clients.length) : 0, "across all clients"],
        ].map(([l, v, s]) => (
          <div key={l as string} className="card-elev p-5">
            <div className="label">{l}</div>
            <div className="display tabular mt-2 text-[32px] leading-none">{v}</div>
            <div className="mt-2 text-[12px] text-[color:var(--color-ink-mute)]">{s}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Section title="Deletion rate by bureau" action={<HelpTip>Of the disputes each bureau has answered (deleted, corrected or verified), the share that ended in deletion.</HelpTip>}>
          <div className="grid gap-5">
            {byBureau.map((x, i) => (
              <Bar key={x.b} label={BUREAUS[x.b].name} value={x.rate} max={100} sub={`${x.rate}% · ${x.del}/${x.resolved}`} color={["#1b3d8f", "#2b59c3", "#6fa3ea"][i]} />
            ))}
          </div>
        </Section>

        <Section title="Wins by item type">
          <div className="grid gap-5">
            {byType.map((x) => (
              <Bar key={x.t} label={x.t} value={x.del} max={Math.max(1, ...byType.map((y) => y.total))} sub={`${x.del} deleted of ${x.total}`} color="linear-gradient(90deg,#2b59c3,#c9a24c)" />
            ))}
          </div>
        </Section>

        <Section title="Revenue by month">
          <div className="flex h-48 items-end gap-3">
            {months.map((m) => (
              <div key={m} className="flex flex-1 flex-col items-center gap-2">
                <span className="tabular text-[11px] text-[color:var(--color-ink-soft)]">{money(rev[m])}</span>
                <div className="w-full rounded-t-xl bg-gradient-to-t from-[color:var(--color-ink)] to-[color:var(--color-terracotta)]" style={{ height: `${(rev[m] / maxRev) * 140}px` }} />
                <span className="text-[11px] text-[color:var(--color-ink-mute)]">{new Date(m + "-15").toLocaleDateString("en-US", { month: "short" })}</span>
              </div>
            ))}
            {months.length === 0 && <p className="text-[13px] text-[color:var(--color-ink-mute)]">No paid invoices yet.</p>}
          </div>
        </Section>

        <Section title="Where every dispute stands">
          <div className="flex h-4 overflow-hidden rounded-full">
            {mix.filter((m) => m.n).map((m) => <div key={m.s} style={{ width: `${(m.n / lines.length) * 100}%`, background: STATUS_META[m.s].fg }} title={`${STATUS_META[m.s].label}: ${m.n}`} />)}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {mix.map((m) => (
              <div key={m.s} className="flex items-center gap-2 text-[13px]">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_META[m.s].fg }} />
                {STATUS_META[m.s].label}
                <span className="tabular ml-auto text-[color:var(--color-ink-mute)]">{m.n}</span>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <div className="label mb-3">Client funnel</div>
            <div className="grid gap-2">
              {funnel.map((f, i) => (
                <div key={f.label} className="flex items-center gap-3">
                  <span className="w-32 text-[13px]">{f.label}</span>
                  <div className="h-7 rounded-lg" style={{ width: `${(f.n / Math.max(1, funnel[0].n)) * 100}%`, minWidth: 28, background: `rgba(43,89,195,${0.9 - i * 0.18})` }} />
                  <span className="tabular text-[13px] text-[color:var(--color-ink-soft)]">{f.n}</span>
                </div>
              ))}
            </div>
          </div>
        </Section>
      </div>
    </>
  );
}
