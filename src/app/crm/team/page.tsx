"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { assignClient, money, useStore } from "@/lib/store";
import { ROLE_LABEL, autoAssign, displayName, suggestAssignee, unassigned, workload } from "@/lib/team";
import { useTeam } from "@/lib/useTeam";
import { PageHead } from "@/components/PageHead";
import { Section } from "@/components/ui";
import { Avatar, HelpTip, StageTag } from "@/components/crm";
import { AssignSelect } from "@/components/AssignSelect";

function Num({ label, value, warn }: { label: string; value: string | number; warn?: boolean }) {
  return (
    <div>
      <div className={`display tabular text-xl ${warn ? "text-[#c2394d]" : ""}`}>{value}</div>
      <div className="text-[11px] text-[color:var(--color-ink-mute)]">{label}</div>
    </div>
  );
}

function AddSpecialist({ onAdded }: { onAdded: () => void }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const r = await fetch("/api/crm/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, name, role: "staff" }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(j.error ?? "Couldn't add them.");
    setEmail("");
    setName("");
    setMsg(`Added. ${name.split(" ")[0] || "They"} can now sign in to the CRM with a one-tap email link.`);
    onAdded();
  };
  return (
    <form onSubmit={add} className="mt-5 flex flex-wrap gap-2 border-t border-[color:var(--color-line)] pt-4">
      <input className="input flex-1" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
      <input className="input flex-[1.4]" type="email" required placeholder="specialist@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className="btn btn-ink">Add specialist</button>
      {msg && <p className="basis-full text-[13px] text-[color:var(--color-ink-soft)]">{msg}</p>}
    </form>
  );
}

export default function TeamPage() {
  const { clients, tasks } = useStore((s) => ({ clients: s.clients, tasks: s.tasks }));
  const { team, me, live, reload } = useTeam();
  const loads = useMemo(() => team.map((m) => workload(m, clients, tasks)), [team, clients, tasks]);
  const queue = useMemo(() => unassigned(clients, team), [clients, team]);
  const maxWorking = Math.max(1, ...loads.map((l) => l.working));
  const next = suggestAssignee(team, clients);
  const byEmail = (e: string) => team.find((m) => m.email === e);

  const assign = (clientId: string, email: string) => assignClient(clientId, email, byEmail(email) ? displayName(byEmail(email)!) : undefined);
  const balance = () => Object.entries(autoAssign(clients, team)).forEach(([id, email]) => assign(id, email));

  return (
    <>
      <PageHead eyebrow={`Credit specialists · ${team.length} on the team${live ? "" : " · sample roster"}`} title="Team" />

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loads.map((l) => (
          <div key={l.member.email} className="card-elev p-5">
            <div className="flex items-center gap-3">
              <Avatar name={displayName(l.member)} size={44} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{displayName(l.member)}{me?.email === l.member.email && <span className="ml-2 text-[12px] text-[color:var(--color-ink-mute)]">(you)</span>}</div>
                <div className="truncate text-[12px] text-[color:var(--color-ink-mute)]">{ROLE_LABEL[l.member.role]} · {l.member.email}</div>
              </div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-[color:var(--color-paper)]" title={`${l.working} clients being worked`}>
              <div className="h-full rounded-full bg-[color:var(--color-terracotta)] transition-all duration-700" style={{ width: `${(l.working / maxWorking) * 100}%` }} />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <Num label="Clients" value={l.clients} />
              <Num label="Open items" value={l.openItems} />
              <Num label="Past 30 days" value={l.overdue} warn={l.overdue > 0} />
              <Num label="Open tasks" value={l.openTasks} />
              <Num label="Deletions" value={l.deletions} />
              <Num label="Owed" value={money(l.outstanding)} />
            </div>
            <Link href={`/crm/clients?owner=${encodeURIComponent(l.member.email)}`} className="mt-4 inline-block text-[13px] text-[color:var(--color-terracotta-deep)]">See their clients →</Link>
          </div>
        ))}
        {team.length === 0 && <p className="text-[color:var(--color-ink-mute)]">Loading the team…</p>}
      </div>

      <Section
        title={`Unassigned clients${queue.length ? ` · ${queue.length}` : ""}`}
        className="mb-6"
        action={queue.length && team.length ? <button onClick={balance} className="btn btn-ink py-2 text-[13px]">Auto-assign {queue.length}</button> : undefined}
      >
        <p className="mb-3 text-[13.5px] text-[color:var(--color-ink-soft)]">
          Every client should have one specialist who owns their disputes, letters and messages.
          <HelpTip>Auto-assign gives each client to whoever has the fewest clients being worked right now, preferring specialists so the owner keeps time for sales and review.</HelpTip>
          {next && queue.length > 0 && <> Next up: <b>{displayName(next)}</b>.</>}
        </p>
        <div className="grid gap-1">
          {queue.length === 0 && <p className="py-6 text-center text-[14px] text-[color:var(--color-ink-mute)]">Everyone has a specialist ✨</p>}
          {queue.map((c) => (
            <div key={c.id} className="row-hover flex flex-wrap items-center gap-3 rounded-2xl px-3 py-2.5 text-[14px]">
              <Avatar name={c.name} size={30} />
              <Link href={`/crm/clients/${c.id}`} className="min-w-[140px] flex-1 font-medium">{c.name}</Link>
              <StageTag stage={c.stage} />
              <AssignSelect team={team} value="" onChange={(e) => assign(c.id, e)} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Roles">
        <div className="grid gap-3 text-[13.5px] sm:grid-cols-2">
          <div className="rounded-2xl bg-white/60 p-4"><b>Owner</b><p className="mt-1 text-[color:var(--color-ink-soft)]">Everything, plus adding and removing teammates.</p></div>
          <div className="rounded-2xl bg-white/60 p-4"><b>Credit specialist</b><p className="mt-1 text-[color:var(--color-ink-soft)]">Works clients day to day: disputes, letters, mail, messages and tasks. Sees &ldquo;My clients&rdquo; by default.</p></div>
        </div>
        {live && me?.role === "owner" ? (
          <AddSpecialist onAdded={reload} />
        ) : (
          <p className="mt-4 text-[12.5px] text-[color:var(--color-ink-mute)]">{live ? "Only the owner can add teammates." : "In live mode the owner adds specialists here; they sign in with a one-tap email link."}</p>
        )}
      </Section>
    </>
  );
}
