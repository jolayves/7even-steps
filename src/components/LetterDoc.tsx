"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { BRAND } from "@/lib/brand";
import type { Client, SavedLetter } from "@/lib/store";

const long = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/** A saved letter, laid out exactly like the printed page. */
export function LetterDoc({ letter: l, client: c }: { letter: SavedLetter; client: Pick<Client, "name" | "address"> }) {
  const [street, ...rest] = (c.address || "Street address, City, ST ZIP").split(", ");
  return (
    <article className="mx-auto w-full max-w-[720px] rounded-[24px] border border-[color:var(--color-line)] bg-white px-8 py-10 font-[Georgia,serif] text-[14.5px] leading-[1.7] text-[#0b1b3a] shadow-fluid-strong print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none sm:px-14 sm:py-12">
      <div className="text-[13.5px]">
        <div className="font-semibold">{c.name}</div>
        <div>{street}</div>
        <div>{rest.join(", ")}</div>
        <div className="mt-2">Date of birth: ____________ &nbsp; SSN (last 4): ________</div>
      </div>
      <div className="mt-6">{long(l.date)}</div>
      <div className="mt-6">{l.to.map((x) => <div key={x} className={x.startsWith("[") ? "text-[#8693ad]" : ""}>{x}</div>)}</div>
      <div className="mt-6 font-semibold">Re: {l.re}</div>
      <div className="mt-5 grid gap-4">
        {l.body.split(/\n\s*\n/).map((para, n) => (
          <p key={n} className="whitespace-pre-line">
            {para.split(/(\[[^\]]+\])/).map((s, k) => (s.startsWith("[") ? <span key={k} className="rounded bg-[#fff4d6] px-1 text-[#80601a] print:bg-transparent">{s}</span> : s))}
          </p>
        ))}
      </div>
      <p className="mt-8">Sincerely,</p>
      <div className="mt-10 w-60 border-t border-[#0b1b3a] pt-1 text-[13px]">{c.name}</div>
      <div className="mt-10 text-[11px] text-[#8693ad] print:hidden">Prepared with {BRAND.name}</div>
    </article>
  );
}

/** Full-screen reader with Print. Only the letter prints. */
export function LetterModal({ letter, client, onClose, children }: { letter: SavedLetter; client: Pick<Client, "name" | "address">; onClose: () => void; children?: React.ReactNode }) {
  useEffect(() => {
    document.body.classList.add("print-modal");
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => { document.body.classList.remove("print-modal"); window.removeEventListener("keydown", esc); };
  }, [onClose]);

  return createPortal(
    <div className="print-portal fixed inset-0 z-[80] overflow-y-auto bg-[rgba(11,23,48,0.45)] p-3 backdrop-blur-sm print:static print:bg-white print:p-0 sm:p-8" onClick={onClose} role="dialog" aria-modal="true" aria-label={letter.title}>
      <div className="mx-auto max-w-[760px]" onClick={(e) => e.stopPropagation()}>
        <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-white/95 px-4 py-3 shadow-fluid">
          <div className="min-w-0">
            <div className="truncate text-[14px] font-medium">{letter.title}</div>
            <div className="text-[12px] text-[color:var(--color-ink-mute)]">To {letter.recipient} · {long(letter.date)}</div>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-ink py-2 text-[13px]" onClick={() => window.print()}>🖨 Print / PDF</button>
            <button className="btn btn-ghost py-2 text-[13px]" onClick={onClose} aria-label="Close">✕</button>
          </div>
        </div>
        {children && <div className="no-print mb-3">{children}</div>}
        <LetterDoc letter={letter} client={client} />
      </div>
    </div>,
    document.body,
  );
}
