"use client";

import { useState } from "react";
import Link from "next/link";
import { BUREAUS } from "@/lib/brand";
import { fmtShort, todayISO, useStore } from "@/lib/store";
import { MAIL_STAGE, downloadCSV, mailLog, setMail, type MailPiece } from "@/lib/pro";
import { PageHead } from "@/components/PageHead";
import { Kpi } from "@/components/ui";
import { Avatar, HelpTip } from "@/components/crm";
import { lettersOf } from "@/lib/sample-letters";
import { LetterModal } from "@/components/LetterDoc";

type Filter = "all" | MailPiece["stage"] | "untracked";

export default function MailPage() {
  const pieces = useStore(mailLog);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const count = (f: Filter) => pieces.filter((p) => (f === "all" ? true : f === "untracked" ? !p.meta.tracking : p.stage === f)).length;
  const shown = pieces
    .filter((p) => (filter === "all" ? true : filter === "untracked" ? !p.meta.tracking : p.stage === filter))
    .filter((p) => !q || `${p.client.name} ${BUREAUS[p.bureau].name} ${p.meta.tracking ?? ""} ${p.items.map((i) => i.creditor).join(" ")}`.toLowerCase().includes(q.toLowerCase()));

  const exportCSV = () =>
    downloadCSV(`certified-mail-${todayISO()}.csv`, [
      ["Client", "Bureau", "Round", "Mailed", "Tracking #", "Delivered", "Green card returned", "Response due", "Status", "Items"],
      ...shown.map((p) => [p.client.name, BUREAUS[p.bureau].name, p.round, p.sent, p.meta.tracking, p.meta.delivered, p.meta.returned ? "Yes" : "No", p.due, MAIL_STAGE[p.stage].label, p.items.map((i) => i.creditor).join("; ")]),
    ]);

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "transit", label: "In transit" },
    { key: "investigating", label: "Investigating" },
    { key: "overdue", label: "Past 30 days" },
    { key: "answered", label: "Answered" },
    { key: "untracked", label: "No tracking #" },
  ];

  return (
    <>
      <PageHead
        eyebrow="Proof of every mailing"
        title={<span className="flex items-center">Certified Mail<HelpTip>Every letter you mark as mailed shows up here, one row per bureau. Add the USPS tracking number and the date on the green card. Deadlines count 30 days from the day you mailed, the same as the Dispute Tracker. The green-card date shows the bureau&apos;s legal deadline, which is 30 days from when they received it.</HelpTip></span>}
        action={<button onClick={exportCSV} className="btn btn-ghost">↓ Export CSV</button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi label="Letters mailed" value={pieces.length} sub="One per bureau" />
        <Kpi label="In transit" value={count("transit")} sub="Not yet delivered" accent="var(--color-mustard-soft)" />
        <Kpi label="Past 30 days" value={count("overdue")} sub="Bureau missed the window" accent="rgba(194,57,77,0.14)" />
        <Kpi label="Missing tracking" value={count("untracked")} sub="Add for your records" accent="var(--color-sage-soft)" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {filters.map((f) => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={`rounded-full px-3.5 py-1.5 text-[13px] transition ${filter === f.key ? "bg-[color:var(--color-ink)] text-white" : "bg-white/70 text-[color:var(--color-ink-soft)] hover:bg-white"}`}>
            {f.label} <span className="opacity-60">{count(f.key)}</span>
          </button>
        ))}
        <input className="input ml-auto w-full py-2 sm:w-64" placeholder="Search client, creditor, tracking #" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="card-elev mt-4 overflow-hidden">
        <div className="hidden grid-cols-[1.4fr_0.9fr_1.5fr_0.9fr_0.9fr_auto] gap-4 border-b border-[color:var(--color-line)] px-5 py-3 text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-ink-mute)] md:grid">
          <span>Client · round</span><span>Bureau</span><span>Tracking</span><span>Delivered</span><span>Response due</span><span className="w-[110px]">Status</span>
        </div>
        {shown.length === 0 && <p className="p-10 text-center text-[color:var(--color-ink-mute)]">Nothing here. Letters show up once you mark them mailed.</p>}
        {shown.map((p) => <Row key={p.key} p={p} expanded={open === p.key} onToggle={() => setOpen(open === p.key ? null : p.key)} />)}
      </div>
      <p className="mt-3 text-[12px] text-[color:var(--color-ink-mute)]">Delivery dates without a green card are estimated at 3 business days. Bureaus may take up to 45 days if the consumer sends more information during the investigation. Keep the receipts and green cards with the client&apos;s file.</p>
    </>
  );
}

function Row({ p, expanded, onToggle }: { p: MailPiece; expanded: boolean; onToggle: () => void }) {
  const st = MAIL_STAGE[p.stage];
  const [reading, setReading] = useState(false);
  const letter = lettersOf(p.client).find((l) => l.bureau === p.bureau && l.mailed === p.sent);
  const base = p.meta;
  return (
    <div className="border-b border-[color:var(--color-line)] last:border-0">
      <button onClick={onToggle} className="row-hover grid w-full grid-cols-[1fr_auto] items-center gap-3 px-5 py-3.5 text-left md:grid-cols-[1.4fr_0.9fr_1.5fr_0.9fr_0.9fr_auto] md:gap-4">
        <span className="flex min-w-0 items-center gap-3">
          <Avatar name={p.client.name} size={32} />
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-medium">{p.client.name}</span>
            <span className="block text-[12px] text-[color:var(--color-ink-mute)]">Round {p.round} · mailed {fmtShort(p.sent)}</span>
          </span>
        </span>
        <span className="hidden text-[14px] md:block">{BUREAUS[p.bureau].name}</span>
        <span className={`hidden truncate font-mono text-[12.5px] md:block ${p.meta.tracking ? "" : "text-[color:var(--color-ink-mute)]"}`}>{p.meta.tracking ?? "Add tracking #"}</span>
        <span className="hidden text-[13.5px] md:block">{p.arrivalConfirmed ? fmtShort(p.arrival) : <span className="text-[color:var(--color-ink-mute)]">~{fmtShort(p.arrival)}</span>}</span>
        <span className="hidden text-[13.5px] md:block">{p.open ? <>{fmtShort(p.due)} <span className={`text-[12px] ${p.left < 0 ? "text-[#b13245]" : "text-[color:var(--color-ink-mute)]"}`}>{p.left < 0 ? `${-p.left}d late` : `${p.left}d`}</span></> : <span className="text-[color:var(--color-ink-mute)]">—</span>}</span>
        <span className="w-[110px] text-right md:text-left"><span className="pill" style={{ background: st.bg, color: st.fg }}>{st.label}</span></span>
      </button>
      {expanded && (
        <div className="grid gap-5 bg-[color:var(--color-paper)]/60 px-5 py-5 md:grid-cols-[1.2fr_1fr]">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 sm:col-span-2">
              <span className="text-[12px] text-[color:var(--color-ink-mute)]">USPS tracking number</span>
              <input className="input font-mono" placeholder="9407 1118 9876 ...." defaultValue={p.meta.tracking ?? ""}
                onBlur={(e) => setMail(p.key, { tracking: e.target.value.trim() || undefined }, base)} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-[12px] text-[color:var(--color-ink-mute)]">Delivered on (green card date)</span>
              <input type="date" className="input" value={p.meta.delivered ?? ""} max={todayISO()} min={p.sent}
                onChange={(e) => setMail(p.key, { delivered: e.target.value || undefined }, base)} />
            </label>
            <label className="flex items-center gap-2.5 self-end rounded-xl bg-white/70 px-3 py-3 text-[14px]">
              <input type="checkbox" className="h-4 w-4 accent-[#2b59c3]" checked={!!p.meta.returned} onChange={(e) => setMail(p.key, { returned: e.target.checked }, base)} />
              Green card returned
            </label>
            {p.meta.tracking && (
              <a className="text-[13px] text-[color:var(--color-terracotta-deep)] sm:col-span-2" target="_blank" rel="noreferrer"
                href={`https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(p.meta.tracking.replace(/\s/g, ""))}`}>
                Track on USPS.com ↗
              </a>
            )}
          </div>
          <div>
            {p.open && (
              <div className="mb-4 grid grid-cols-2 gap-2 text-[12.5px]">
                <div className="rounded-xl bg-white/80 px-3 py-2"><div className="text-[color:var(--color-ink-mute)]">Your follow-up date</div><div className="mt-0.5 font-semibold">{fmtShort(p.due)}</div></div>
                <div className="rounded-xl bg-white/80 px-3 py-2"><div className="text-[color:var(--color-ink-mute)]">Legal deadline {p.arrivalConfirmed ? "" : "(est.)"}</div><div className="mt-0.5 font-semibold">{fmtShort(p.legalDue)}</div></div>
              </div>
            )}
            <div className="text-[12px] text-[color:var(--color-ink-mute)]">In this letter</div>
            <div className="mt-2 grid gap-1.5">
              {p.items.map((i) => (
                <div key={i.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/80 px-3 py-2 text-[13.5px]">
                  <span className="truncate">{i.creditor} <span className="text-[color:var(--color-ink-mute)]">{i.account} · {i.type}</span></span>
                  <span className="shrink-0 text-[12px] text-[color:var(--color-ink-soft)]">{i.status[p.bureau].replace("_", " ")}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-[13px]">
              {letter ? <button onClick={() => setReading(true)} className="text-[color:var(--color-terracotta-deep)]">📄 View the letter</button> : <span className="text-[color:var(--color-ink-mute)]">No saved copy of this letter</span>}
              {letter?.clientMailed && <span className="text-[#17675c]">✓ Client confirmed mailing{letter.clientMailed.tracking ? ` · ${letter.clientMailed.tracking}` : ""}</span>}
              <Link href={`/crm/clients/${p.client.id}`} className="text-[color:var(--color-terracotta-deep)]">Open {p.client.name.split(" ")[0]}&apos;s file →</Link>
            </div>
            {reading && letter && <LetterModal letter={letter} client={p.client} onClose={() => setReading(false)} />}
          </div>
        </div>
      )}
    </div>
  );
}
