import type { Client } from "@/lib/store";

const SERIES = [
  { key: "EQ", name: "Equifax", color: "#2b59c3" },
  { key: "EX", name: "Experian", color: "#2f9e8f" },
  { key: "TU", name: "TransUnion", color: "#b88a33" },
] as const;

/** Score history across the three bureaus. */
export function ScoreChart({ history, height = 220 }: { history: Client["history"]; height?: number }) {
  const w = 640;
  const h = height;
  const pad = { l: 36, r: 16, t: 16, b: 28 };
  const vals = history.flatMap((p) => [p.EQ, p.EX, p.TU]);
  const min = Math.floor((Math.min(...vals) - 15) / 10) * 10;
  const max = Math.ceil((Math.max(...vals) + 15) / 10) * 10;
  const x = (i: number) => pad.l + (i * (w - pad.l - pad.r)) / Math.max(1, history.length - 1);
  const y = (v: number) => pad.t + ((max - v) * (h - pad.t - pad.b)) / (max - min || 1);
  const ticks = [min, Math.round((min + max) / 2), max];

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Credit score history">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="rgba(15, 31, 61,0.07)" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#8693ad">{t}</text>
          </g>
        ))}
        {history.map((p, i) => (
          <text key={p.label} x={x(i)} y={h - 8} textAnchor="middle" fontSize="11" fill="#8693ad">{p.label}</text>
        ))}
        <defs>
          {SERIES.map((s) => (
            <linearGradient key={s.key} id={`area-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.16" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {SERIES.map((s) => {
          const d = history.map((p, i) => `${i ? "L" : "M"} ${x(i)} ${y(p[s.key])}`).join(" ");
          const area = `${d} L ${x(history.length - 1)} ${h - pad.b} L ${x(0)} ${h - pad.b} Z`;
          const lastP = history[history.length - 1];
          return (
            <g key={s.key}>
              <path d={area} fill={`url(#area-${s.key})`} />
              <path d={d} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" pathLength={1} className="chart-draw" />
              <circle cx={x(history.length - 1)} cy={y(lastP[s.key])} r="4.5" fill={s.color} stroke="#ffffff" strokeWidth="2" />
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 text-[12px] text-[color:var(--color-ink-soft)]">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: s.color }} /> {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}
