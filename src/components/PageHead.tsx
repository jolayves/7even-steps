import type { ReactNode } from "react";

export function PageHead({ eyebrow, title, action }: { eyebrow?: string; title: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="label">{eyebrow}</div>}
        <h1 className="display mt-2 text-[clamp(2rem,3.6vw,3rem)] leading-[1.02] tracking-[-0.025em]">{title}</h1>
      </div>
      {action}
    </div>
  );
}
