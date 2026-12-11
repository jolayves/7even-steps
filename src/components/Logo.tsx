import { BRAND } from "@/lib/brand";

type Props = { size?: number; spin?: boolean; wordmark?: boolean; className?: string };

/**
 * 7even Steps mark — seven steps climbing up and to the right, with the top
 * step lit. Same staircase language as LEVATE, tuned to the company name.
 */
export function Logo({ size = 34, spin = false, wordmark = true, className }: Props) {
  const steps = Array.from({ length: 7 });
  return (
    <span className={`inline-flex items-center gap-3 ${className ?? ""}`}>
      <span
        role="img"
        aria-label={BRAND.name}
        className={`inline-flex shrink-0 items-center justify-center ${spin ? "logo-spin" : ""}`}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 24 24" width={size} height={size} fill="none">
          {steps.map((_, i) => {
            const h = 2.6 * (i + 1);
            return (
              <rect
                key={i}
                x={1.6 + i * 3.05}
                y={21.5 - h}
                width={2.3}
                height={h}
                rx={0.6}
                fill={i === 6 ? "var(--color-mustard)" : "currentColor"}
                opacity={i === 6 ? 1 : 0.35 + i * 0.1}
              />
            );
          })}
        </svg>
      </span>
      {wordmark && (
        <span className="flex flex-col leading-none">
          <span className="whitespace-nowrap text-[17px] font-medium tracking-[0.2em]" style={{ fontFamily: "var(--font-wordmark)" }}>
            {BRAND.wordmark}
          </span>
          <span className="mt-1 text-[9px] tracking-[0.42em] text-[color:var(--color-ink-mute)]">{BRAND.sub}</span>
        </span>
      )}
    </span>
  );
}
