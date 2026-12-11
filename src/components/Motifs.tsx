/** Section-level motion graphics — each section gets its own moving backdrop. */

export function LedgerGrid({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`ledger-grid pointer-events-none absolute inset-0 ${className}`} />;
}

export function BarSkyline({ className = "" }: { className?: string }) {
  const bars = [38, 52, 44, 66, 58, 74, 62, 82, 70, 90, 78, 96, 84, 100, 88, 72, 94, 80];
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 flex h-56 items-end gap-[1.2%] px-[2%] opacity-[0.22] ${className}`}>
      {bars.map((h, i) => (
        <span
          key={i}
          className="bar-rise flex-1 rounded-t-xl"
          style={{
            height: `${h}%`,
            animationDelay: `${(i % 6) * 0.45}s`,
            animationDuration: `${5 + (i % 4)}s`,
            background:
              i % 3 === 0
                ? "linear-gradient(to top, transparent, var(--color-terracotta))"
                : i % 3 === 1
                ? "linear-gradient(to top, transparent, var(--color-sage))"
                : "linear-gradient(to top, transparent, var(--color-mustard))",
          }}
        />
      ))}
    </div>
  );
}

export function WaveBand({ className = "" }: { className?: string }) {
  const wave = "M0 60 C 150 10, 300 110, 450 60 S 750 10, 900 60 S 1200 110, 1350 60 S 1650 10, 1800 60";
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-x-0 overflow-hidden ${className}`}>
      <svg className="wave-pan" width="200%" height="120" viewBox="0 0 1800 120" preserveAspectRatio="none">
        <path d={wave} fill="none" stroke="var(--color-terracotta)" strokeOpacity="0.35" strokeWidth="2" />
      </svg>
      <svg className="wave-pan slow absolute left-0 top-4" width="200%" height="120" viewBox="0 0 1800 120" preserveAspectRatio="none">
        <path d={wave} fill="none" stroke="var(--color-sage)" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="3 9" />
      </svg>
    </div>
  );
}

export function FloatingScores({ className = "" }: { className?: string }) {
  const chips = [
    { t: "+42 pts", x: "58%", y: "12%", d: 0 },
    { t: "Collection deleted", x: "84%", y: "8%", d: 1.6 },
    { t: "+18 pts", x: "90%", y: "70%", d: 3.1 },
    { t: "Late payment removed", x: "56%", y: "84%", d: 4.4 },
    { t: "Inquiry deleted", x: "80%", y: "88%", d: 2.2 },
  ];
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 hidden lg:block ${className}`}>
      {chips.map((c) => (
        <span
          key={c.t}
          className="chip-float glass absolute rounded-full px-3 py-1.5 text-[12px] text-[color:var(--color-ink-soft)]"
          style={{ left: c.x, top: c.y, animationDelay: `${c.d}s` }}
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[color:var(--color-sage)] align-middle" />
          {c.t}
        </span>
      ))}
    </div>
  );
}
