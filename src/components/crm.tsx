"use client";

import { useState, type ReactNode } from "react";
import { STAGES, type ActionItem, type Stage } from "@/lib/store";

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("");
  const hues = ["#2b59c3", "#1b3d8f", "#2f9e8f", "#b88a33", "#4c3f99"];
  const bg = hues[name.length % hues.length];
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full font-medium text-white" style={{ width: size, height: size, fontSize: size * 0.36, background: `linear-gradient(135deg, ${bg}, ${bg}cc)` }}>
      {initials}
    </span>
  );
}

export function StageTag({ stage }: { stage: Stage }) {
  const m: Record<Stage, [string, string]> = {
    lead: ["rgba(15,31,61,0.08)", "#4b5a78"],
    onboarding: ["rgba(201,162,76,0.18)", "#80601a"],
    active: ["rgba(43,89,195,0.12)", "#1b3d8f"],
    graduated: ["rgba(47,158,143,0.18)", "#17675c"],
  };
  return <span className="pill" style={{ background: m[stage][0], color: m[stage][1] }}>{STAGES.find((s) => s.key === stage)?.label}</span>;
}

/** Countdown ring for a bureau's 30-day response window. */
export function ClockRing({ left, elapsed, size = 44 }: { left: number; elapsed: number; size?: number }) {
  const r = size / 2 - 4;
  const len = 2 * Math.PI * r;
  const color = left < 0 ? "#c2394d" : left <= 5 ? "#c9a24c" : "#2b59c3";
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} title={left < 0 ? `${-left} days overdue` : `${left} days left`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(15,31,61,0.08)" strokeWidth="3.5" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - (left < 0 ? 1 : elapsed))} className={left < 0 ? "animate-pulse" : ""} />
      </svg>
      <span className="absolute text-center leading-none" style={{ color }}>
        <span className="tabular block font-semibold" style={{ fontSize: size * 0.3 }}>{left < 0 ? `+${-left}` : left}</span>
        <span className="block" style={{ fontSize: Math.max(7, size * 0.16) }}>{left < 0 ? "late" : "days"}</span>
      </span>
    </span>
  );
}

/** Inline "?" with a short explanation, for learning the CRM in context. */
export function HelpTip({ children, side = "bottom" }: { children: ReactNode; side?: "bottom" | "top" }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex align-middle" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label="What is this?"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className="ml-1.5 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border border-[color:var(--color-line-strong)] bg-white text-[10px] font-semibold text-[color:var(--color-ink-mute)] transition hover:border-[color:var(--color-terracotta)] hover:text-[color:var(--color-terracotta)]"
      >
        ?
      </button>
      {open && (
        <span className={`absolute left-1/2 z-50 w-64 -translate-x-1/2 rounded-2xl bg-[color:var(--color-ink)] px-4 py-3 text-left text-[12.5px] font-normal normal-case leading-relaxed tracking-normal text-white shadow-fluid-strong ${side === "bottom" ? "top-7" : "bottom-7"}`}>
          {children}
        </span>
      )}
    </span>
  );
}

const KIND_META: Record<ActionItem["kind"], { icon: string; color: string; bg: string; label: string }> = {
  overdue: { icon: "!", color: "#c2394d", bg: "rgba(194,57,77,0.10)", label: "Overdue" },
  due: { icon: "◷", color: "#80601a", bg: "rgba(201,162,76,0.16)", label: "Due soon" },
  "next-round": { icon: "↻", color: "#1b3d8f", bg: "rgba(43,89,195,0.12)", label: "Next round" },
  ready: { icon: "✉", color: "#1b3d8f", bg: "rgba(43,89,195,0.12)", label: "Ready" },
  message: { icon: "✦", color: "#4c3f99", bg: "rgba(124,107,196,0.14)", label: "Message" },
  docs: { icon: "◱", color: "#4b5a78", bg: "rgba(15,31,61,0.07)", label: "Docs" },
  invoice: { icon: "$", color: "#17675c", bg: "rgba(47,158,143,0.14)", label: "Billing" },
  lead: { icon: "★", color: "#b88a33", bg: "rgba(201,162,76,0.16)", label: "Lead" },
  task: { icon: "✓", color: "#4b5a78", bg: "rgba(15,31,61,0.07)", label: "Task" },
};
export const actionMeta = (k: ActionItem["kind"]) => KIND_META[k];
