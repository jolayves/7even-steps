"use client";

import { useState } from "react";
import { BUREAUS } from "@/lib/brand";
import { RESPONSE_DAYS, STATUS_META, addDays, clientAction, fmtShort, newId, todayISO, type Client, type SavedLetter } from "@/lib/store";
import { lettersOf } from "@/lib/sample-letters";
import { estDelivery, mailKey, setMail } from "@/lib/pro";
import { LetterModal } from "@/components/LetterDoc";

/** Plain-English summary of what each letter asks for. */
function explain(l: SavedLetter) {
  const t = l.title.toLowerCase();
  if (t.includes("method of verification")) return "These items came back “verified.” This letter asks the bureau to show exactly how they checked, and to delete anything they can't prove.";
  if (t.includes("follow-up") || t.includes("missed")) return "The bureau didn't answer within 30 days. This letter asks them to delete anything they couldn't verify in time.";
  if (t.includes("inquiry")) return "Asks the bureau to remove credit checks you didn't authorize.";
  if (t.includes("not my")) return "Tells the bureau these accounts aren't yours and asks them to delete anything they can't verify.";
  if (t.includes("validation")) return "Asks the collector to prove the debt is valid and that they're allowed to collect it.";
  if (t.includes("goodwill")) return "A polite request asking the lender to remove a late payment as a courtesy.";
  if (t.includes("personal information")) return "Cleans up old names and addresses so only your correct details remain.";
  if (t.includes("secondary") || t.includes("opt-out")) return "Requests your file from a specialty agency and opts you out of prescreened offers.";
  return "Asks the bureau to investigate the items below and correct or delete anything that's inaccurate or can't be verified.";
}

export function PortalLetters({ c }: { c: Client }) {
  const letters = lettersOf(c).filter((l) => l.shared);
  const [reading, setReading] = useState<SavedLetter | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [tracking, setTracking] = useState("");
  const live = reading && lettersOf(c).find((l) => l.id === reading.id);
  const toMail = letters.filter((l) => !l.clientMailed).length;

  const confirm = (l: SavedLetter) => {
    const at = new Date().toISOString();
    const t = tracking.trim() || undefined;
    clientAction(c.id, (cl) => ({
      ...cl,
      letters: lettersOf(cl).map((x) => (x.id === l.id ? { ...x, clientMailed: { at, tracking: t } } : x)),
      activity: [{ id: newId(), at, kind: "mailed", text: `${cl.name.split(" ")[0]} confirmed mailing the ${l.recipient} letter${t ? ` (tracking ${t})` : ""}` }, ...(cl.activity ?? [])],
    }));
    if (t && l.bureau && l.mailed) setMail(mailKey(c.id, l.bureau, l.mailed), { tracking: t }, {});
    setConfirming(null);
    setTracking("");
  };

  if (!letters.length)
    return (
      <div className="card-elev mt-6 px-6 py-14 text-center">
        <div className="text-3xl">✉</div>
        <h3 className="display mt-3 text-2xl">No letters yet</h3>
        <p className="mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-[color:var(--color-ink-soft)]">When Toni prepares your dispute letters, they&apos;ll appear here. You&apos;ll be able to read them, print them and track every answer.</p>
      </div>
    );

  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="card-elev flex flex-wrap items-center gap-4 p-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[color:var(--color-ink)] text-[18px] text-[color:var(--color-mustard)]">✉</div>
        <div className="min-w-[200px] flex-1">
          <div className="text-[15px] font-medium">{letters.length} letter{letters.length === 1 ? "" : "s"} prepared for you</div>
          <div className="text-[13px] text-[color:var(--color-ink-mute)]">
            {toMail ? `${toMail} waiting for you to sign and mail. Print each one, sign it, and include a copy of your ID and a bill.` : "You've mailed every letter. Toni is tracking the answers."}
          </div>
        </div>
      </div>

      {letters.map((l) => {
        const arrival = l.mailed ? estDelivery(l.mailed) : null;
        const due = l.mailed ? addDays(l.mailed, RESPONSE_DAYS) : null;
        const today = todayISO();
        const results = l.bureau ? l.items.map((it) => ({ it, status: c.items.find((x) => x.id === it.id)?.status[l.bureau!] })) : [];
        const answered = results.length > 0 && results.every((r) => r.status && r.status !== "in_dispute");
        const steps = [
          { label: "Prepared", date: l.date, done: true },
          { label: "Mailed", date: l.clientMailed?.at.slice(0, 10) ?? l.mailed, done: !!(l.clientMailed || l.mailed) },
          ...(l.bureau ? [
            { label: "Received", date: arrival, done: !!arrival && arrival <= today },
            { label: answered ? "Answered" : "Answer due", date: due, done: answered },
          ] : []),
        ];
        return (
          <div key={l.id} className="card-elev overflow-hidden">
            <div className="flex flex-wrap items-start gap-4 p-5 sm:p-6">
              <div className="min-w-[220px] flex-1">
                <div className="label">{l.bureau ? BUREAUS[l.bureau].name : l.recipient}{l.round ? ` · Round ${l.round}` : ""}</div>
                <h3 className="display mt-1 text-[22px] leading-tight">{l.title.replace(/^Round \d · /, "")}</h3>
                <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-[color:var(--color-ink-soft)]">{explain(l)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="btn btn-ink py-2 text-[13px]" onClick={() => setReading(l)}>Read & print</button>
                {!l.clientMailed && <button className="btn btn-ghost py-2 text-[13px]" onClick={() => { setConfirming(confirming === l.id ? null : l.id); setTracking(""); }}>I mailed it</button>}
              </div>
            </div>

            {/* Progress */}
            <div className="border-t border-[color:var(--color-line)] px-5 py-4 sm:px-6">
              <ol className="flex items-start">
                {steps.map((s, k) => (
                  <li key={s.label} className="relative flex flex-1 flex-col items-center text-center">
                    {k > 0 && <span className={`absolute right-1/2 top-[9px] h-[2px] w-full ${s.done ? "bg-[color:var(--color-sage)]" : "bg-[color:var(--color-line)]"}`} />}
                    <span className={`relative z-[1] flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${s.done ? "bg-[color:var(--color-sage)] text-white" : "border-2 border-[color:var(--color-line-strong)] bg-white"}`}>{s.done ? "✓" : ""}</span>
                    <span className="mt-1.5 text-[12px] font-medium">{s.label}</span>
                    <span className="text-[11px] text-[color:var(--color-ink-mute)]">{s.date ? (s.done || s.label !== "Received" ? fmtShort(s.date) : `~${fmtShort(s.date)}`) : "—"}</span>
                  </li>
                ))}
              </ol>
            </div>

            {results.length > 0 && (
              <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5 border-t border-[color:var(--color-line)] px-5 py-4 sm:px-6">
                {results.map(({ it, status }) => {
                  const m = status ? STATUS_META[status] : null;
                  return (
                    <div key={it.id} className="flex items-center justify-between gap-3 text-[13.5px]">
                      <span className="min-w-0 truncate">{it.creditor} <span className="text-[color:var(--color-ink-mute)]">· {it.type}</span></span>
                      {m && <span className="pill shrink-0" style={{ background: m.bg, color: m.fg }}>{status === "in_dispute" ? "Waiting on bureau" : m.label}</span>}
                    </div>
                  );
                })}
              </div>
            )}

            {l.clientMailed && (
              <div className="border-t border-[color:var(--color-line)] bg-[color:var(--color-sage-soft)]/40 px-5 py-3 text-[13px] text-[#17675c] sm:px-6">
                ✓ You confirmed mailing on {fmtShort(l.clientMailed.at.slice(0, 10))}{l.clientMailed.tracking ? ` · tracking ${l.clientMailed.tracking}` : ""}
              </div>
            )}
            {confirming === l.id && (
              <form className="grid gap-3 border-t border-[color:var(--color-line)] bg-[color:var(--color-paper)]/70 px-5 py-4 sm:grid-cols-[1fr_auto] sm:px-6" onSubmit={(e) => { e.preventDefault(); confirm(l); }}>
                <label className="grid gap-1.5">
                  <span className="text-[12.5px] text-[color:var(--color-ink-soft)]">Certified mail tracking number (optional, from your USPS receipt)</span>
                  <input className="input font-mono" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="9407 1118 9876 ...." maxLength={40} />
                </label>
                <button className="btn btn-terra self-end py-3">Confirm it&apos;s mailed</button>
              </form>
            )}
          </div>
        );
      })}

      <p className="text-[12px] leading-relaxed text-[color:var(--color-ink-mute)]">Tip: send letters by USPS Certified Mail with return receipt, and keep your receipts. Never write your full Social Security number on a letter unless Toni asks you to.</p>

      {live && (
        <LetterModal letter={live} client={c} onClose={() => setReading(null)}>
          <div className="rounded-[18px] bg-white/90 px-4 py-3 text-[13px] leading-relaxed text-[color:var(--color-ink-soft)]">
            <b className="text-[color:var(--color-ink)]">Before you mail it:</b> print, sign at the bottom, fill in the blanks at the top, and include a copy of your photo ID and a recent bill with your address.
          </div>
        </LetterModal>
      )}
    </div>
  );
}
