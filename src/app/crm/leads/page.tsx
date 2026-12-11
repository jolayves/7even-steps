"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { addLead, convertLead, fmtDate, timeAgo, updateLead, useStore, type Lead, type LeadSource, type LeadStatus } from "@/lib/store";
import { GOALS, PIPELINE, SOURCE_META, bySource, campaignOf, fmtWait, scoreLead, sourceOf, waitingMinutes, type Heat } from "@/lib/leads";
import { useSync } from "@/lib/live";
import { useTeam } from "@/lib/useTeam";
import { displayName } from "@/lib/team";
import { PageHead } from "@/components/PageHead";
import { Section } from "@/components/ui";
import { Avatar, HelpTip } from "@/components/crm";
import { AssignSelect } from "@/components/AssignSelect";

const STATUS_COLOR: Record<LeadStatus, [string, string]> = {
  new: ["rgba(43,89,195,0.12)", "#1b3d8f"],
  contacted: ["rgba(201,162,76,0.18)", "#80601a"],
  booked: ["rgba(124,107,196,0.16)", "#4c3f99"],
  converted: ["rgba(47,158,143,0.18)", "#17675c"],
  lost: ["rgba(15,31,61,0.07)", "#4b5a78"],
};
const HEAT: Record<Heat, [string, string, string]> = {
  hot: ["Hot", "rgba(194,57,77,0.12)", "#c2394d"],
  warm: ["Warm", "rgba(201,162,76,0.18)", "#80601a"],
  cold: ["Cold", "rgba(15,31,61,0.07)", "#4b5a78"],
};

/** Re-render every 30s so wait timers stay honest. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function MetaSetup({ connected }: { connected: boolean | undefined }) {
  const [open, setOpen] = useState(false);
  const url = typeof window === "undefined" ? "/api/leads/meta" : `${window.location.origin}/api/leads/meta`;
  return (
    <div className="rounded-2xl border border-[color:var(--color-line)] bg-white/60 p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0866ff]/10 text-[15px] font-semibold text-[#0866ff]">f</span>
        <div className="flex-1">
          <div className="text-[14px] font-medium">Facebook &amp; Instagram lead ads</div>
          <div className="text-[12px] text-[color:var(--color-ink-mute)]">{connected ? "Connected. New ad leads land here within seconds." : "Not connected yet. Ad leads will land here within seconds once it is."}</div>
        </div>
        <span className="pill" style={connected ? { background: "rgba(47,158,143,0.18)", color: "#17675c" } : { background: "rgba(15,31,61,0.07)", color: "#4b5a78" }}>{connected ? "On" : "Off"}</span>
        {!connected && <button onClick={() => setOpen((o) => !o)} className="text-[12.5px] text-[color:var(--color-terracotta-deep)]">{open ? "Hide" : "How to connect"}</button>}
      </div>
      {open && !connected && (
        <ol className="mt-3 grid list-decimal gap-1.5 pl-5 text-[12.5px] leading-relaxed text-[color:var(--color-ink-soft)]">
          <li>In Meta for Developers, create a Business app and add the <b>Webhooks</b> product.</li>
          <li>Subscribe the <b>Page</b> object to the <b>leadgen</b> field with callback URL <code className="rounded bg-[color:var(--color-paper)] px-1">{url}</code> and a verify token you make up.</li>
          <li>Generate a long-lived <b>Page access token</b> with leads_retrieval, pages_manage_ads, pages_read_engagement, pages_show_list and ads_management.</li>
          <li>In Vercel add <code>META_VERIFY_TOKEN</code>, <code>META_APP_SECRET</code> and <code>META_PAGE_TOKEN</code>, then redeploy.</li>
          <li>Test with Meta&apos;s Lead Ads Testing Tool. The test lead should appear here.</li>
        </ol>
      )}
    </div>
  );
}

function NewLead({ onClose }: { onClose: () => void }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", goal: GOALS[0], source: "referral" as LeadSource, notes: "" });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(11,23,48,0.35)] p-4 backdrop-blur-sm" onClick={onClose}>
      <form
        className="card-elev shadow-fluid-strong w-full max-w-lg p-7"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          addLead({ name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), goal: f.goal, range: "Not sure", source: f.source, ...(f.notes ? { notes: f.notes } : {}) });
          onClose();
        }}
      >
        <h2 className="display text-2xl">Add a lead</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <input required className="input sm:col-span-2" placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input type="email" className="input" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <input className="input" placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <select className="input" value={f.goal} onChange={(e) => setF({ ...f, goal: e.target.value })}>{GOALS.map((g) => <option key={g}>{g}</option>)}</select>
          <select className="input" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value as LeadSource })}>
            <option value="referral">Referral</option>
            <option value="manual">Met in person / other</option>
          </select>
          <input className="input sm:col-span-2" placeholder="Notes (who referred them, what they need…)" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
        </div>
        <div className="mt-7 flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-ink">Add lead</button>
        </div>
      </form>
    </div>
  );
}

export default function LeadsPage() {
  const leads = useStore((s) => s.leads);
  const router = useRouter();
  const now = useNow();
  const { status, info } = useSync();
  const live = status !== "demo" && status !== "checking";
  const { team } = useTeam();
  const [stage, setStage] = useState<LeadStatus | "open">("open");
  const [source, setSource] = useState<LeadSource | "all">("all");
  const [adding, setAdding] = useState(false);

  const scored = useMemo(() => leads.map((l) => ({ l, s: scoreLead(l, now), wait: waitingMinutes(l, now) })), [leads, now]);
  const counts = Object.fromEntries(PIPELINE.map((p) => [p.key, leads.filter((l) => l.status === p.key).length])) as Record<LeadStatus, number>;
  const openCount = counts.new + counts.contacted + counts.booked;
  const list = scored
    .filter(({ l }) => (stage === "open" ? ["new", "contacted", "booked"].includes(l.status) : l.status === stage) && (source === "all" || sourceOf(l) === source))
    .sort((a, b) => (a.l.status === "new" ? 0 : 1) - (b.l.status === "new" ? 0 : 1) || b.s.score - a.s.score);
  const sources = bySource(leads);
  const maxSrc = Math.max(1, ...sources.map((r) => r.leads));
  const hot = scored.filter((x) => x.s.heat === "hot" && ["new", "contacted", "booked"].includes(x.l.status)).length;
  const waiting = scored.filter((x) => x.wait != null);
  const thisMonth = leads.filter((l) => l.createdAt.slice(0, 7) === new Date().toISOString().slice(0, 7)).length;
  const conv = leads.length ? Math.round((counts.converted / leads.length) * 100) : 0;

  const setStatus = (l: Lead, st: LeadStatus) => {
    if (st === "converted") return router.push(`/crm/clients/${convertLead(l.id)}`);
    updateLead(l.id, { status: st });
  };

  return (
    <>
      <PageHead
        eyebrow={`${counts.new} new · ${openCount} open`}
        title="Leads"
        action={
          <div className="flex flex-wrap gap-2">
            <a href="/check" target="_blank" className="btn btn-ghost">Free check-up page ↗</a>
            <button className="btn btn-ink" onClick={() => setAdding(true)}>+ Add lead</button>
          </div>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "New this month", value: String(thisMonth) },
          { label: "Hot right now", value: String(hot), sub: "Ready to talk: reach out first" },
          { label: "Waiting for first touch", value: String(waiting.length), sub: waiting.length ? `Longest: ${fmtWait(Math.max(...waiting.map((w) => w.wait!)))}` : "Everyone's been contacted" },
          { label: "Lead → client", value: `${conv}%`, sub: `${counts.converted} of ${leads.length} leads` },
        ].map((k) => (
          <div key={k.label} className="rounded-3xl bg-white/70 p-5">
            <div className="label">{k.label}</div>
            <div className="display tabular mt-1.5 text-3xl">{k.value}</div>
            {k.sub && <div className="mt-1 text-[12px] text-[color:var(--color-ink-mute)]">{k.sub}</div>}
          </div>
        ))}
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Section title="Where leads come from">
          <div className="grid gap-3">
            {sources.length === 0 && <p className="text-[13px] text-[color:var(--color-ink-mute)]">No leads yet.</p>}
            {sources.map((r) => (
              <button key={r.source} onClick={() => setSource(source === r.source ? "all" : r.source)} className={`text-left ${source !== "all" && source !== r.source ? "opacity-40" : ""}`}>
                <div className="mb-1 flex items-baseline justify-between text-[13px]">
                  <span>{SOURCE_META[r.source].label}</span>
                  <span className="tabular text-[color:var(--color-ink-soft)]">{r.leads} lead{r.leads === 1 ? "" : "s"} · {r.rate}% became clients</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[color:var(--color-paper)]">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(r.leads / maxSrc) * 100}%`, background: SOURCE_META[r.source].color }} />
                </div>
              </button>
            ))}
          </div>
        </Section>
        <Section title="Lead sources">
          <div className="grid gap-3">
            <MetaSetup connected={live ? info?.checks?.metaLeads : undefined} />
            <div className="rounded-2xl border border-[color:var(--color-line)] bg-white/60 p-4 text-[13px]">
              <div className="font-medium">Free credit check-up page</div>
              <p className="mt-1 text-[12.5px] text-[color:var(--color-ink-mute)]">
                For people searching for credit help online. Point ads and posts at <a href="/check" target="_blank" className="text-[color:var(--color-terracotta-deep)]">/check</a>; add <code>?utm_source=facebook&amp;utm_campaign=…</code> and each lead shows which ad it came from.
              </p>
            </div>
            <div className="rounded-2xl border border-[color:var(--color-line)] bg-white/60 p-4 text-[13px]">
              <div className="font-medium">Website intake form</div>
              <p className="mt-1 text-[12.5px] text-[color:var(--color-ink-mute)]">The form on your home page now sends straight into this list.</p>
            </div>
          </div>
        </Section>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className="chip-fluid" aria-pressed={stage === "open"} onClick={() => setStage("open")}>Open · {openCount}</button>
        {PIPELINE.map((p) => <button key={p.key} className="chip-fluid" aria-pressed={stage === p.key} onClick={() => setStage(p.key)}>{p.label} · {counts[p.key]}</button>)}
        {source !== "all" && <button className="chip-fluid" aria-pressed onClick={() => setSource("all")}>{SOURCE_META[source].label} ✕</button>}
        <HelpTip>Hot, warm and cold come from their goal, timeline, how reachable they are and how recently they arrived. Leads you reach within 5 minutes are far more likely to book.</HelpTip>
      </div>

      <div className="grid gap-3">
        {list.length === 0 && <div className="card p-12 text-center text-[color:var(--color-ink-mute)]">No leads here. Share your check-up page or turn on lead ads to fill the pipeline.</div>}
        {list.map(({ l, s, wait }) => {
          const [hl, hbg, hfg] = HEAT[s.heat];
          const src = SOURCE_META[sourceOf(l)];
          const camp = campaignOf(l);
          const late = wait != null && wait > 5;
          return (
            <div key={l.id} className="card-elev p-5">
              <div className="flex flex-wrap items-center gap-4">
                <Avatar name={l.name} size={44} />
                <div className="min-w-[220px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[16px] font-medium">{l.name}</span>
                    <span className="pill" style={{ background: hbg, color: hfg }} title={s.why.join(" · ") || undefined}>{hl} · {s.score}</span>
                    <span className="pill" style={{ background: `${src.color}18`, color: src.color }}>{src.label}</span>
                    {wait != null && <span className={`pill ${late ? "animate-pulse" : ""}`} style={late ? { background: "rgba(194,57,77,0.12)", color: "#c2394d" } : { background: "rgba(47,158,143,0.14)", color: "#17675c" }}>⏱ waiting {fmtWait(wait)}</span>}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 text-[13px] text-[color:var(--color-ink-soft)]">
                    {l.email && <a href={`mailto:${l.email}`}>{l.email}</a>}
                    {l.phone && <a href={`tel:${l.phone}`}>{l.phone}</a>}
                    <span title={fmtDate(l.createdAt)}>{timeAgo(l.createdAt)}</span>
                    {camp && <span>Campaign: {camp}</span>}
                    {l.attribution?.ad && <span>Ad: {l.attribution.ad}</span>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <AssignSelect team={team} value={l.assignee ?? ""} onChange={(e) => updateLead(l.id, { assignee: e || undefined })} />
                  <select className="input py-2 text-[13px]" style={{ width: "auto" }} value={l.status} onChange={(e) => setStatus(l, e.target.value as LeadStatus)} aria-label="Pipeline stage">
                    {PIPELINE.map((p) => <option key={p.key} value={p.key} disabled={p.key === "converted" && l.status === "converted"}>{p.key === "converted" && l.status !== "converted" ? "Convert to client →" : p.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="mt-4 grid gap-4 text-[13px] sm:grid-cols-4">
                <div><div className="label">Goal</div><div className="mt-1">{l.goal}</div></div>
                <div><div className="label">Score range</div><div className="mt-1">{l.range}</div></div>
                <div><div className="label">Timeline</div><div className="mt-1">{l.timeline ?? "—"}</div></div>
                <div>
                  <div className="label">Contact OK</div>
                  <div className="mt-1">{l.consent ? <span title={`Agreed ${fmtDate(l.consent.at)}`}>✓ Calls &amp; texts</span> : l.phone ? "Calls only (no text consent)" : "Email only"}</div>
                </div>
              </div>
              {(l.issues?.length || l.answers || l.notes) && (
                <div className="mt-3 flex flex-wrap gap-1.5 text-[12px]">
                  {l.issues?.map((i) => <span key={i} className="rounded-full bg-[color:var(--color-paper)] px-2.5 py-1">{i}</span>)}
                  {l.answers && Object.entries(l.answers).map(([k, v]) => <span key={k} className="rounded-full bg-[color:var(--color-paper)] px-2.5 py-1">{k.replace(/_/g, " ")}: {v}</span>)}
                  {l.notes && <span className="px-1 py-1 text-[color:var(--color-ink-mute)]">{l.notes}</span>}
                </div>
              )}
              {l.status !== "converted" && l.status !== "lost" && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[color:var(--color-line)] pt-3">
                  {l.phone && <a href={`tel:${l.phone}`} onClick={() => l.status === "new" && updateLead(l.id, { status: "contacted" })} className="btn btn-ghost py-2 text-[13px]">📞 Call</a>}
                  {l.phone && l.consent && <a href={`sms:${l.phone}?&body=${encodeURIComponent(`Hi ${l.name.split(" ")[0]}, it's Toni from 7even Steps Credit Repair. Thanks for reaching out about your credit! Is now a good time for a quick call?`)}`} onClick={() => l.status === "new" && updateLead(l.id, { status: "contacted" })} className="btn btn-ghost py-2 text-[13px]">💬 Text</a>}
                  {l.email && <a href={`mailto:${l.email}?subject=${encodeURIComponent("Your credit plan from 7even Steps")}`} onClick={() => l.status === "new" && updateLead(l.id, { status: "contacted" })} className="btn btn-ghost py-2 text-[13px]">✉ Email</a>}
                  {l.status !== "booked" && <button onClick={() => updateLead(l.id, { status: "booked" })} className="btn btn-ghost py-2 text-[13px]">Consult booked</button>}
                  <button onClick={() => setStatus(l, "converted")} className="btn btn-ink py-2 text-[13px]">Convert to client →</button>
                  {l.assignee && <span className="ml-auto self-center text-[12px] text-[color:var(--color-ink-mute)]">Owner: {displayName(team.find((m) => m.email === l.assignee) ?? { name: "", email: l.assignee })}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {adding && <NewLead onClose={() => setAdding(false)} />}
    </>
  );
}
