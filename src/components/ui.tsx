"use client";

import type { ReactNode } from "react";
import { STATUS_META, type ItemStatus } from "@/lib/store";

export function StatusPill({ status }: { status: ItemStatus }) {
  const m = STATUS_META[status];
  return <span className="pill" style={{ background: m.bg, color: m.fg }}>{m.label}</span>;
}

export function Kpi({ label, value, sub, accent }: { label: string; value: ReactNode; sub?: ReactNode; accent?: string }) {
  return (
    <div className="card-elev relative overflow-hidden p-5">
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-40 blur-2xl" style={{ background: accent ?? "var(--color-terracotta-soft)" }} />
      <div className="label relative">{label}</div>
      <div className="display tabular relative mt-2 text-[34px] leading-none">{value}</div>
      {sub && <div className="relative mt-2 text-[12px] text-[color:var(--color-ink-mute)]">{sub}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { key: T; label: string; badge?: number }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="glass inline-flex flex-wrap gap-1 rounded-full p-1">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`rounded-full px-4 py-2 text-[13px] font-medium transition ${
            value === t.key ? "bg-[color:var(--color-ink)] text-[color:var(--color-paper)] shadow-fluid" : "text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]"
          }`}
        >
          {t.label}
          {t.badge ? <span className="ml-1.5 rounded-full bg-[color:var(--color-terracotta)] px-1.5 text-[10px] text-white">{t.badge}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Section({ title, action, children, className = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card-elev p-6 ${className}`}>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="display text-xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Thread({ messages, me, onSend, placeholder }: { messages: { id: string; from: "client" | "team"; body: string; at: string }[]; me: "client" | "team"; onSend: (body: string) => void; placeholder?: string }) {
  return (
    <div className="flex flex-col">
      <div className="flex max-h-[440px] flex-col gap-3 overflow-y-auto pr-1">
        {messages.length === 0 && <p className="py-8 text-center text-[14px] text-[color:var(--color-ink-mute)]">No messages yet.</p>}
        {messages.map((m) => {
          const mine = m.from === me;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[78%] rounded-2xl px-4 py-3 text-[14px] leading-relaxed ${mine ? "rounded-br-md bg-[color:var(--color-ink)] text-[color:var(--color-paper)]" : "rounded-bl-md bg-[color:var(--color-paper-soft)] border border-[color:var(--color-line)]"}`}>
                {m.body}
                <div className={`mt-1 text-[10px] ${mine ? "opacity-60" : "text-[color:var(--color-ink-mute)]"}`}>
                  {m.from === "team" ? "Toni" : "Client"} · {new Date(m.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const input = (e.currentTarget.elements.namedItem("body") as HTMLInputElement);
          if (!input.value.trim()) return;
          onSend(input.value.trim());
          input.value = "";
        }}
      >
        <input name="body" className="input" placeholder={placeholder ?? "Write a message…"} autoComplete="off" />
        <button className="btn btn-ink shrink-0">Send</button>
      </form>
    </div>
  );
}
