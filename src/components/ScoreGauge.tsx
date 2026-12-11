import { scoreBand } from "@/lib/score";

/** Semi-circular score dial (300–850). Animates its fill on mount. */
export function ScoreGauge({
  score,
  size = 220,
  label,
  stroke = 14,
}: {
  score: number;
  size?: number;
  label?: string;
  stroke?: number;
}) {
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  // 240° sweep
  const sweep = 240;
  const start = 150;
  const len = (2 * Math.PI * r * sweep) / 360;
  const pct = Math.max(0, Math.min(1, (score - 300) / 550));
  const off = len * (1 - pct);
  const pt = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const [x1, y1] = pt(start);
  const [x2, y2] = pt(start + sweep);
  const d = `M ${x1} ${y1} A ${r} ${r} 0 1 1 ${x2} ${y2}`;
  const band = scoreBand(score);
  const gid = `g-${(label ?? "s").replace(/[^a-z0-9]/gi, "")}-${size}`;

  return (
    <div className="relative inline-flex flex-col items-center" style={{ width: size }}>
      <svg width={size} height={size * 0.82} viewBox={`0 0 ${size} ${size * 0.82}`}>
        <defs>
          <linearGradient id={gid} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#2b59c3" />
            <stop offset="55%" stopColor="#c9a24c" />
            <stop offset="100%" stopColor="#2f9e8f" />
          </linearGradient>
        </defs>
        <path d={d} fill="none" stroke="rgba(15, 31, 61,0.08)" strokeWidth={stroke} strokeLinecap="round" />
        <path
          d={d}
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${len}px ${len}px`}
          className="gauge-arc"
          style={{ ["--gauge-len" as string]: `${len}px`, ["--gauge-off" as string]: `${off}px`, strokeDashoffset: `${off}px` }}
        />
      </svg>
      <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: size * 0.26 }}>
        {label && <span className="label" style={{ fontSize: Math.max(8.5, Math.min(11, size * 0.07)), letterSpacing: size < 160 ? "0.08em" : undefined }}>{label}</span>}
        <span className="display tabular leading-none text-[color:var(--color-ink)]" style={{ fontSize: size * 0.24 }}>
          {score}
        </span>
        <span className="mt-1 text-[12px] font-medium" style={{ color: band.color }}>
          {band.label}
        </span>
      </div>
    </div>
  );
}
