"use client";

import { useState } from "react";
import Link from "next/link";
import { addDays, fmtDate, todayISO, useStore } from "@/lib/store";
import { CAL_KIND, calendarEvents, type CalEvent } from "@/lib/pro";
import { PageHead } from "@/components/PageHead";
import { HelpTip } from "@/components/crm";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function CalendarPage() {
  const events = useStore(calendarEvents);
  const today = todayISO();
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [picked, setPicked] = useState(today);
  const [hidden, setHidden] = useState<Set<CalEvent["kind"]>>(new Set());

  const visible = events.filter((e) => !hidden.has(e.kind));
  const byDay = new Map<string, CalEvent[]>();
  for (const e of visible) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);

  const start = new Date(cursor);
  start.setDate(1 - cursor.getDay());
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const month = cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const move = (n: number) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));

  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const thisWeek = visible.filter((e) => e.date >= today && e.date <= week[6]).length;
  const overdueTasks = visible.filter((e) => e.kind === "task" && e.date < today).length;
  const dayEvents = byDay.get(picked) ?? [];

  return (
    <>
      <PageHead
        eyebrow={`${thisWeek} coming up this week${overdueTasks ? ` · ${overdueTasks} overdue` : ""}`}
        title={<span className="flex items-center">Calendar<HelpTip>Every deadline in one place: bureau response dates (30 days from delivery), estimated letter deliveries, tasks, payments due, and the 3-day cancellation window for new clients.</HelpTip></span>}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(CAL_KIND) as CalEvent["kind"][]).map((k) => {
          const off = hidden.has(k);
          return (
            <button key={k} onClick={() => { const n = new Set(hidden); if (off) n.delete(k); else n.add(k); setHidden(n); }}
              className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] transition ${off ? "bg-white/40 text-[color:var(--color-ink-mute)] line-through" : "bg-white/80 text-[color:var(--color-ink-soft)] hover:bg-white"}`}>
              <span className="h-2 w-2 rounded-full" style={{ background: CAL_KIND[k].dot, opacity: off ? 0.35 : 1 }} />
              {CAL_KIND[k].label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="card-elev p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="display text-2xl">{month}</h2>
            <div className="flex items-center gap-1">
              <button onClick={() => move(-1)} className="btn btn-ghost px-3 py-1.5" aria-label="Previous month">←</button>
              <button onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)); setPicked(today); }} className="btn btn-ghost px-3 py-1.5 text-[13px]">Today</button>
              <button onClick={() => move(1)} className="btn btn-ghost px-3 py-1.5" aria-label="Next month">→</button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-ink-mute)]">
            {WEEKDAYS.map((d) => <div key={d} className="pb-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const k = iso(d);
              const evs = byDay.get(k) ?? [];
              const inMonth = d.getMonth() === cursor.getMonth();
              const isToday = k === today;
              const sel = k === picked;
              return (
                <button key={k} onClick={() => setPicked(k)}
                  className={`group flex min-h-[64px] flex-col rounded-xl p-1.5 text-left transition sm:min-h-[96px] sm:p-2 ${sel ? "bg-[color:var(--color-ink)] text-white shadow-fluid" : inMonth ? "bg-white/60 hover:bg-white" : "bg-white/20 text-[color:var(--color-ink-mute)] hover:bg-white/50"}`}>
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[12.5px] ${isToday && !sel ? "bg-[color:var(--color-terracotta)] text-white" : ""}`}>{d.getDate()}</span>
                  <span className="mt-1 hidden w-full gap-0.5 sm:grid">
                    {evs.slice(0, 2).map((e, i) => (
                      <span key={i} className={`flex items-center gap-1 truncate rounded px-1 text-[10.5px] leading-[16px] ${sel ? "bg-white/10" : "bg-[color:var(--color-paper)]"}`}>
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: CAL_KIND[e.kind].dot }} />
                        <span className="truncate">{e.sub?.split(" · ")[0] ?? e.title}</span>
                      </span>
                    ))}
                    {evs.length > 2 && <span className={`px-1 text-[10px] ${sel ? "text-white/60" : "text-[color:var(--color-ink-mute)]"}`}>+{evs.length - 2} more</span>}
                  </span>
                  {evs.length > 0 && (
                    <span className="mt-auto flex gap-0.5 sm:hidden">
                      {evs.slice(0, 4).map((e, i) => <span key={i} className="h-1.5 w-1.5 rounded-full" style={{ background: CAL_KIND[e.kind].dot }} />)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid content-start gap-6">
          <div className="card-elev p-5">
            <div className="label">{picked === today ? "Today" : new Date(picked + "T12:00:00").toLocaleDateString("en-US", { weekday: "long" })}</div>
            <h3 className="display mt-1 text-xl">{fmtDate(picked)}</h3>
            <div className="mt-4 grid gap-2">
              {dayEvents.length === 0 && <p className="rounded-2xl bg-[color:var(--color-paper)] px-4 py-6 text-center text-[13px] text-[color:var(--color-ink-mute)]">Nothing scheduled.</p>}
              {dayEvents.map((e, i) => <EventRow key={i} e={e} />)}
            </div>
          </div>
          <div className="card-elev p-5">
            <div className="label">Next 7 days</div>
            <div className="mt-3 grid gap-3">
              {week.map((d) => {
                const evs = byDay.get(d) ?? [];
                if (!evs.length) return null;
                return (
                  <div key={d}>
                    <div className="mb-1.5 text-[12px] font-medium text-[color:var(--color-ink-soft)]">{d === today ? "Today" : new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</div>
                    <div className="grid gap-1.5">{evs.map((e, i) => <EventRow key={i} e={e} compact />)}</div>
                  </div>
                );
              })}
              {week.every((d) => !(byDay.get(d) ?? []).length) && <p className="text-[13px] text-[color:var(--color-ink-mute)]">A quiet week ahead.</p>}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function EventRow({ e, compact }: { e: CalEvent; compact?: boolean }) {
  return (
    <Link href={e.href} className={`row-hover flex items-start gap-3 rounded-2xl border border-[color:var(--color-line)] bg-white/70 ${compact ? "px-3 py-2" : "px-3.5 py-3"}`}>
      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: CAL_KIND[e.kind].dot }} />
      <span className="min-w-0">
        <span className={`block font-medium ${compact ? "text-[13px]" : "text-[14px]"}`}>{e.title}</span>
        {e.sub && <span className="block truncate text-[12px] text-[color:var(--color-ink-mute)]">{e.sub}</span>}
      </span>
    </Link>
  );
}
