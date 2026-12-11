"use client";

import { useState } from "react";
import Link from "next/link";
import { BUREAUS } from "@/lib/brand";
import { RESPONSE_DAYS, addDays, deleteLetter, fmtShort, todayISO, updateLetter, useStore, type Client, type SavedLetter } from "@/lib/store";
import { lettersOf } from "@/lib/sample-letters";
import { downloadCSV } from "@/lib/pro";
import { LetterModal } from "@/components/LetterDoc";
import { Avatar } from "@/components/crm";

const SOURCE = { template: "Template", ai: "✦ AI", writer: "✦ Writer" } as const;

/** Every saved letter, for one client (clientId) or the whole business. */
export function LetterHistory({ clientId }: { clientId?: string }) {
  const clients = useStore((s) => s.clients);
  const [q, setQ] = useState("");
  const [f, setF] = useState<"all" | "mailed" | "drafts" | "client">("all");
  const [open, setOpen] = useState<{ c: Client; l: SavedLetter } | null>(null);

  const rows = clients
    .filter((c) => !clientId || c.id === clientId)
    .flatMap((c) => lettersOf(c).map((l) => ({ c, l })))
    .sort((a, b) => b.l.date.localeCompare(a.l.date) || b.l.id.localeCompare(a.l.id));
  const match = (r: (typeof rows)[number]) =>
    (f === "all" || (f === "mailed" && r.l.mailed) || (f === "drafts" && !r.l.mailed) || (f === "client" && r.l.clientMailed)) &&
    (!q || `${r.c.name} ${r.l.title} ${r.l.recipient} ${r.l.items.map((i) => i.creditor).join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  const shown = rows.filter(match);
  const count = (k: typeof f) => rows.filter((r) => k === "all" || (k === "mailed" && r.l.mailed) || (k === "drafts" && !r.l.mailed) || (k === "client" && r.l.clientMailed)).length;
  const liveClient = open && clients.find((c) => c.id === open.c.id);
  const live = liveClient ? lettersOf(liveClient).find((l) => l.id === open!.l.id) : undefined;

  const exportCSV = () =>
    downloadCSV(`letters-${todayISO()}.csv`, [
      ["Date", "Client", "Letter", "To", "Round", "Items", "Mailed", "Client confirmed mailing", "Tracking #", "Shared with client", "Written by"],
      ...shown.map(({ c, l }) => [l.date, c.name, l.title, l.recipient, l.round, l.items.map((i) => i.creditor).join("; "), l.mailed, l.clientMailed?.at.slice(0, 10), l.clientMailed?.tracking, l.shared ? "Yes" : "No", SOURCE[l.source]]),
    ]);

  return (
    <div className="card-elev p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        {([["all", "All"], ["mailed", "Mailed"], ["drafts", "Not mailed"], ["client", "Client mailed"]] as const).map(([k, label]) => (
          <button key={k} onClick={() => setF(k)} className={`rounded-full px-3.5 py-1.5 text-[13px] transition ${f === k ? "bg-[color:var(--color-ink)] text-white" : "bg-[color:var(--color-paper)] text-[color:var(--color-ink-soft)] hover:bg-white"}`}>
            {label} <span className="opacity-60">{count(k)}</span>
          </button>
        ))}
        <input className="input ml-auto w-full py-2 text-[13px] sm:w-56" placeholder="Search letters" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn-ghost py-2 text-[13px]" onClick={exportCSV} disabled={!shown.length}>↓ CSV</button>
      </div>

      <div className="mt-4 grid gap-2">
        {shown.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[color:var(--color-line-strong)] px-6 py-10 text-center text-[13.5px] text-[color:var(--color-ink-mute)]">
            {rows.length ? "No letters match." : <>No letters yet. Letters are saved here when you press <b>Mark as mailed</b> or <b>Save to client file</b>.</>}
            {!rows.length && <div className="mt-3"><Link href={`/crm/letters${clientId ? `?client=${clientId}` : ""}`} className="text-[color:var(--color-terracotta-deep)]">Write a letter →</Link></div>}
          </div>
        )}
        {shown.map(({ c, l }) => {
          const due = l.mailed && l.bureau ? addDays(l.mailed, RESPONSE_DAYS) : null;
          return (
            <div key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[color:var(--color-line)] bg-white/70 px-4 py-3">
              <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setOpen({ c, l })}>
                {!clientId && <Avatar name={c.name} size={32} />}
                <span className="flex h-10 w-8 shrink-0 flex-col justify-center gap-[3px] rounded-[5px] border border-[color:var(--color-line-strong)] bg-white px-1.5 shadow-sm" aria-hidden>
                  {[0, 1, 2, 3].map((k) => <span key={k} className="h-[2px] rounded bg-[color:var(--color-line-strong)]" style={{ width: k === 3 ? "60%" : "100%" }} />)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-medium">{l.title}</span>
                  <span className="block truncate text-[12px] text-[color:var(--color-ink-mute)]">
                    {!clientId && `${c.name} · `}To {l.recipient} · {fmtShort(l.date)} · {l.items.length ? `${l.items.length} item${l.items.length === 1 ? "" : "s"}` : "no items"} · {SOURCE[l.source]}
                  </span>
                </span>
              </button>
              <div className="flex flex-wrap items-center gap-2">
                {l.clientMailed && <span className="pill" style={{ background: "var(--color-sage-soft)", color: "#17675c" }} title={l.clientMailed.tracking ? `Tracking ${l.clientMailed.tracking}` : undefined}>Client mailed {fmtShort(l.clientMailed.at.slice(0, 10))}</span>}
                {l.mailed ? (
                  <span className="pill" style={{ background: "rgba(43,89,195,0.12)", color: "#1b3d8f" }}>Mailed {fmtShort(l.mailed)}{due && ` · due ${fmtShort(due)}`}</span>
                ) : (
                  <span className="pill" style={{ background: "rgba(15,31,61,0.07)", color: "#4b5a78" }}>Not mailed</span>
                )}
                <label className="flex cursor-pointer items-center gap-1.5 rounded-full bg-[color:var(--color-paper)] px-2.5 py-1 text-[12px] text-[color:var(--color-ink-soft)]" title="Show this letter in the client's portal">
                  <input type="checkbox" className="h-3.5 w-3.5 accent-[#2b59c3]" checked={l.shared} onChange={(e) => updateLetter(c.id, l.id, { shared: e.target.checked })} />
                  In portal
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {open && live && (
        <LetterModal letter={live} client={open.c} onClose={() => setOpen(null)}>
          <div className="flex flex-wrap items-center gap-2 rounded-[18px] bg-white/90 px-4 py-2.5 text-[12.5px] text-[color:var(--color-ink-soft)]">
            {live.bureau && <span>{BUREAUS[live.bureau].name}{live.round ? ` · Round ${live.round}` : ""}</span>}
            <span>{live.mailed ? `Mailed ${fmtShort(live.mailed)}` : "Not marked mailed"}</span>
            {live.clientMailed && <span>· Client mailed it{live.clientMailed.tracking ? ` (tracking ${live.clientMailed.tracking})` : ""}</span>}
            <span className="ml-auto flex gap-3">
              <button className="text-[color:var(--color-terracotta-deep)]" onClick={() => updateLetter(open.c.id, live.id, { shared: !live.shared })}>{live.shared ? "Hide from portal" : "Show in portal"}</button>
              {!live.mailed && (
                <button className="text-[#b13245]" onClick={() => { deleteLetter(open.c.id, live.id); setOpen(null); }}>Delete draft</button>
              )}
            </span>
          </div>
        </LetterModal>
      )}
    </div>
  );
}
