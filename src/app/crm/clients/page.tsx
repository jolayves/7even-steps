"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { STAGES, avgScore, deletedCount, fmtDate, newId, scoreBand, scoreGain, setState, useStore, type Client, type Stage } from "@/lib/store";
import { PageHead } from "@/components/PageHead";
import { Avatar, StageTag } from "@/components/crm";
import { compliance, creditProfile, downloadCSV } from "@/lib/pro";
import { displayName, filterByOwner, ownerOf, suggestAssignee } from "@/lib/team";
import { useTeam } from "@/lib/useTeam";

export default function ClientsPage() {
  return <Suspense><Clients /></Suspense>;
}

function Clients() {
  const clients = useStore((s) => s.clients);
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [stage, setStage] = useState<Stage | "all">("all");
  const [adding, setAdding] = useState(false);
  const { team, me } = useTeam();
  const [owner, setOwner] = useState(params.get("owner") ?? "all");
  useEffect(() => { const o = params.get("owner"); if (o) setOwner(o); else if (me?.role === "staff") setOwner("mine"); }, [params, me?.role]);
  useEffect(() => { if (params.get("new")) setAdding(true); }, [params]);

  const [sort, setSort] = useState<"recent" | "score" | "gain" | "util" | "name">("recent");
  const sorters: Record<typeof sort, (a: Client, b: Client) => number> = {
    recent: (a, b) => b.joined.localeCompare(a.joined),
    score: (a, b) => avgScore(b) - avgScore(a),
    gain: (a, b) => scoreGain(b) - scoreGain(a),
    util: (a, b) => creditProfile(b).util - creditProfile(a).util,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  const list = filterByOwner(clients, owner, me?.email, team)
    .filter((c) => (stage === "all" || c.stage === stage) && (c.name + c.email + c.phone).toLowerCase().includes(q.toLowerCase()))
    .sort(sorters[sort]);
  const exportCSV = () =>
    downloadCSV(`clients-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Name", "Email", "Phone", "Specialist", "Stage", "Joined", "Goal", "Equifax", "Experian", "TransUnion", "Average", "Points gained", "Items", "Bureau deletions", "Card utilization %", "Compliance"],
      ...list.map((c) => {
        const cp = compliance(c);
        const o = ownerOf(c, team);
        return [c.name, c.email, c.phone, o ? displayName(o) : "", STAGES.find((s) => s.key === c.stage)?.label, c.joined, c.goal, c.scores.EQ, c.scores.EX, c.scores.TU, avgScore(c), scoreGain(c), c.items.length, deletedCount(c), creditProfile(c).util, `${cp.ok}/${cp.total}`];
      }),
    ]);

  return (
    <>
      <PageHead eyebrow={`${clients.length} total`} title="Clients" action={<div className="flex gap-2"><button className="btn btn-ghost" onClick={exportCSV}>↓ Export CSV</button><button className="btn btn-ink" onClick={() => setAdding(true)}>+ New client</button></div>} />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-[color:var(--color-ink-mute)]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input className="input pl-11" placeholder="Search clients…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {[{ key: "all", label: "All" }, ...STAGES.filter((s) => s.key !== "lead")].map((s) => (
            <button key={s.key} className="chip-fluid" aria-pressed={stage === s.key} onClick={() => setStage(s.key as Stage | "all")}>{s.label}</button>
          ))}
        </div>
        <select className="input py-2 text-[13px]" style={{ width: "auto" }} value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Filter by specialist">
          <option value="all">Everyone&apos;s clients</option>
          {me && <option value="mine">My clients</option>}
          <option value="unassigned">Unassigned</option>
          {team.map((m) => <option key={m.email} value={m.email}>{displayName(m)}</option>)}
        </select>
        <select className="input py-2 text-[13px]" style={{ width: "auto" }} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort clients">
          <option value="recent">Newest first</option>
          <option value="score">Highest score</option>
          <option value="gain">Most points gained</option>
          <option value="util">Highest utilization</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>

      <div className="card-elev overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] text-left text-[14px]">
            <thead className="bg-[color:var(--color-paper-soft)]/70">
              <tr className="label">
                <th className="px-6 py-4 font-normal">Client</th>
                <th className="px-4 py-4 font-normal">Stage</th>
                <th className="px-4 py-4 font-normal">Specialist</th>
                <th className="px-4 py-4 font-normal">Avg score</th>
                <th className="px-4 py-4 font-normal">Progress</th>
                <th className="px-4 py-4 font-normal">Items</th>
                <th className="px-4 py-4 font-normal">Utilization</th>
                <th className="px-4 py-4 font-normal">File</th>
                <th className="px-4 py-4 font-normal">Joined</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => {
                const avg = avgScore(c);
                const g = scoreGain(c);
                return (
                  <tr key={c.id} onClick={() => router.push(`/crm/clients/${c.id}`)} className="row-hover cursor-pointer border-t border-[color:var(--color-line)]">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={c.name} />
                        <div><div className="font-medium">{c.name}</div><div className="text-[12px] text-[color:var(--color-ink-mute)]">{c.email}</div></div>
                      </div>
                    </td>
                    <td className="px-4 py-4"><StageTag stage={c.stage} /></td>
                    <td className="px-4 py-4 text-[13px]">{(() => { const o = ownerOf(c, team); return o ? <span className="inline-flex items-center gap-2"><Avatar name={displayName(o)} size={22} />{displayName(o).split(" ")[0]}</span> : <span className="text-[color:var(--color-ink-mute)]">—</span>; })()}</td>
                    <td className="px-4 py-4"><span className="display tabular text-lg">{avg}</span> <span className="ml-1 text-[12px]" style={{ color: scoreBand(avg).color }}>{scoreBand(avg).label}</span></td>
                    <td className="px-4 py-4">{g > 0 ? <span className="text-[#17675c]">+{g} pts</span> : <span className="text-[color:var(--color-ink-mute)]">—</span>}</td>
                    <td className="px-4 py-4 text-[color:var(--color-ink-soft)]">{c.items.length} · <span className="text-[#17675c]">{deletedCount(c)} deleted</span></td>
                    <td className="px-4 py-4">{(() => { const u = creditProfile(c); return u.limit ? <span className="tabular" style={{ color: u.util >= 50 ? "#b13245" : u.util >= 30 ? "#80601a" : "#17675c" }}>{u.util}%</span> : <span className="text-[color:var(--color-ink-mute)]">—</span>; })()}</td>
                    <td className="px-4 py-4">{(() => { const cp = compliance(c); const miss = cp.checks.filter((x) => x.state === "missing").length; return <span title={miss ? `${miss} compliance item(s) missing` : "Compliance file complete"} className="inline-flex items-center gap-1.5 text-[13px]" style={{ color: miss ? "#b13245" : "#17675c" }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: "currentColor" }} />{cp.ok}/{cp.total}</span>; })()}</td>
                    <td className="px-4 py-4 text-[color:var(--color-ink-soft)]">{fmtDate(c.joined)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {list.length === 0 && <p className="p-10 text-center text-[14px] text-[color:var(--color-ink-mute)]">No clients match.</p>}
      </div>

      {adding && <NewClient assignee={suggestAssignee(team, clients)?.email} onClose={() => { setAdding(false); router.replace("/crm/clients"); }} />}
    </>
  );
}

function NewClient({ onClose, assignee }: { onClose: () => void; assignee?: string }) {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", phone: "", address: "", goal: "", EQ: "", EX: "", TU: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(11, 23, 48,0.35)] p-4 backdrop-blur-sm" onClick={onClose}>
      <form
        className="card-elev shadow-fluid-strong w-full max-w-lg p-7"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          const id = newId();
          const sc = { EQ: +f.EQ || 550, EX: +f.EX || 550, TU: +f.TU || 550 };
          const month = new Date().toLocaleDateString("en-US", { month: "short" });
          const c: Client = {
            id, assignee, name: f.name, email: f.email, phone: f.phone, address: f.address, goal: f.goal || "Improve credit",
            stage: "onboarding", joined: new Date().toISOString().slice(0, 10), plan: "Founding · $99/mo",
            scores: sc, history: [{ label: month, ...sc }], items: [], docs: {}, messages: [], invoices: [], notes: "", activity: [{ id: newId(), at: new Date().toISOString(), kind: "stage", text: "Client created" }], agencies: {},
          };
          setState((s) => ({ ...s, clients: [c, ...s.clients] }));
          router.push(`/crm/clients/${id}`);
        }}
      >
        <h2 className="display text-2xl">New client</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <input required className="input sm:col-span-2" placeholder="Full name" value={f.name} onChange={set("name")} />
          <input required type="email" className="input" placeholder="Email" value={f.email} onChange={set("email")} />
          <input className="input" placeholder="Phone" value={f.phone} onChange={set("phone")} />
          <input className="input sm:col-span-2" placeholder="Mailing address" value={f.address} onChange={set("address")} />
          <input className="input sm:col-span-2" placeholder="Goal (e.g. buy a home)" value={f.goal} onChange={set("goal")} />
        </div>
        <div className="label mt-5">Starting scores</div>
        <div className="mt-2 grid grid-cols-3 gap-3">
          <input className="input" inputMode="numeric" placeholder="Equifax" value={f.EQ} onChange={set("EQ")} />
          <input className="input" inputMode="numeric" placeholder="Experian" value={f.EX} onChange={set("EX")} />
          <input className="input" inputMode="numeric" placeholder="TransUnion" value={f.TU} onChange={set("TU")} />
        </div>
        <div className="mt-7 flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-ink">Create client</button>
        </div>
      </form>
    </div>
  );
}
