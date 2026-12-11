"use client";

import { useState } from "react";
import Link from "next/link";
import { fmtDate, newId, setState, useStore } from "@/lib/store";
import { PageHead } from "@/components/PageHead";
import { AssignSelect } from "@/components/AssignSelect";
import { Avatar } from "@/components/crm";
import { displayName } from "@/lib/team";
import { useTeam } from "@/lib/useTeam";

export default function TasksPage() {
  const { tasks, clients } = useStore((s) => s);
  const { team, me } = useTeam();
  const [f, setF] = useState({ title: "", clientId: "", assignee: "", due: new Date().toISOString().slice(0, 10) });
  const [mine, setMine] = useState(false);
  const who = (t: { assignee?: string; clientId?: string }) => t.assignee ?? clients.find((c) => c.id === t.clientId)?.assignee;
  const today = new Date().toISOString().slice(0, 10);
  const open = tasks.filter((t) => !t.done && (!mine || (!!me && who(t)?.toLowerCase() === me.email.toLowerCase()))).sort((a, b) => a.due.localeCompare(b.due));
  const done = tasks.filter((t) => t.done);
  const toggle = (id: string) => setState((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }));

  return (
    <>
      <PageHead eyebrow={`${open.length} open`} title="Tasks" action={me ? <button className="chip-fluid" aria-pressed={mine} onClick={() => setMine((m) => !m)}>My tasks only</button> : undefined} />
      <form
        className="card-elev mb-6 grid gap-3 p-4 sm:grid-cols-[1fr_180px_160px_150px_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.title.trim()) return;
          setState((s) => ({ ...s, tasks: [...s.tasks, { id: newId(), title: f.title.trim(), clientId: f.clientId || undefined, assignee: f.assignee || undefined, due: f.due, done: false }] }));
          setF({ ...f, title: "" });
        }}
      >
        <input className="input" placeholder="Add a task… e.g. Mail round 2 to Experian" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <select className="input" value={f.clientId} onChange={(e) => setF({ ...f, clientId: e.target.value })}>
          <option value="">No client</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <AssignSelect team={team} value={f.assignee} onChange={(e) => setF({ ...f, assignee: e })} className="w-full" />
        <input type="date" className="input" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} />
        <button className="btn btn-ink">Add</button>
      </form>

      <div className="card-elev p-3">
        {open.length === 0 && <p className="p-8 text-center text-[color:var(--color-ink-mute)]">All caught up ✨</p>}
        {open.map((t) => {
          const c = clients.find((x) => x.id === t.clientId);
          return (
            <div key={t.id} className="row-hover flex items-center gap-4 rounded-2xl px-4 py-3.5">
              <button onClick={() => toggle(t.id)} aria-label="Complete" className="h-5 w-5 shrink-0 rounded-full border-2 border-[color:var(--color-line-strong)] transition hover:border-[color:var(--color-sage)] hover:bg-[color:var(--color-sage-soft)]" />
              <span className="flex-1 text-[15px]">{t.title}</span>
              {(() => { const m = team.find((x) => x.email.toLowerCase() === (who(t) ?? "").toLowerCase()); return m ? <span title={`Assigned to ${displayName(m)}`}><Avatar name={displayName(m)} size={24} /></span> : null; })()}
              {c && <Link href={`/crm/clients/${c.id}`} className="pill bg-[color:var(--color-paper-soft)] text-[color:var(--color-ink-soft)]">{c.name}</Link>}
              <span className={`w-24 text-right text-[12px] ${t.due < today ? "font-medium text-[color:var(--color-terracotta-deep)]" : t.due === today ? "text-[#80601a]" : "text-[color:var(--color-ink-mute)]"}`}>
                {t.due < today ? "Overdue" : t.due === today ? "Today" : fmtDate(t.due)}
              </span>
            </div>
          );
        })}
      </div>

      {done.length > 0 && (
        <>
          <div className="label mb-3 mt-8">Completed</div>
          <div className="card p-3 opacity-70">
            {done.map((t) => (
              <div key={t.id} className="flex items-center gap-4 rounded-2xl px-4 py-3">
                <button onClick={() => toggle(t.id)} className="flex h-5 w-5 items-center justify-center rounded-full bg-[color:var(--color-sage)] text-[11px] text-white">✓</button>
                <span className="flex-1 text-[14px] line-through">{t.title}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
