"use client";

import { useState } from "react";
import { clientAction, money, newId, type Client, type Tradeline } from "@/lib/store";
import { accountsOf, compliance, confirmCheck, creditProfile, factorGrades, fmtAge } from "@/lib/pro";
import { Section } from "@/components/ui";

const nowISO = () => new Date().toISOString();
const logged = (c: Client, text: string): Client => ({ ...c, activity: [{ id: newId(), at: nowISO(), kind: "doc", text }, ...(c.activity ?? [])] });

/* ═══════════════════════════ Compliance ═══════════════════════════ */

export function Compliance({ c }: { c: Client }) {
  const { checks, ok, total } = compliance(c);
  const missing = checks.filter((x) => x.state === "missing").length;
  const pct = Math.round((ok / total) * 100);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
      <div className="relative self-start overflow-hidden rounded-[28px] bg-[color:var(--color-ink)] p-7 text-white shadow-fluid-strong">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[color:var(--color-terracotta)] opacity-35 blur-3xl" />
        <div className="label relative !text-white/50">CROA file check</div>
        <div className="display relative mt-3 text-[44px] leading-none">{ok}<span className="text-white/40">/{total}</span></div>
        <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: missing ? "linear-gradient(90deg,#c2394d,#d9b764)" : "linear-gradient(90deg,#6fa3ea,#5fd0b8)" }} />
        </div>
        <p className="relative mt-4 text-[14px] leading-relaxed text-white/70">
          {missing ? `${missing} item${missing === 1 ? "" : "s"} need${missing === 1 ? "s" : ""} attention before this file is fully protected.` : "This file meets every requirement we track."}
        </p>
        <p className="relative mt-5 border-t border-white/10 pt-4 text-[12px] leading-relaxed text-white/45">
          The Credit Repair Organizations Act (15 U.S.C. § 1679) applies to every client. Your state may add its own rules, such as registration or a surety bond. This checklist is a guide, not legal advice.
        </p>
      </div>

      <Section title="Requirements">
        <div className="grid gap-2">
          {checks.map((x) => (
            <div key={x.key} className={`flex items-start gap-3.5 rounded-2xl border px-4 py-3.5 ${x.state === "missing" ? "border-[#c2394d]/25 bg-[#c2394d]/[0.04]" : "border-[color:var(--color-line)] bg-white/70"}`}>
              {x.manual ? (
                <button
                  aria-pressed={x.state === "ok"}
                  aria-label={`${x.state === "ok" ? "Unconfirm" : "Confirm"}: ${x.label}`}
                  onClick={() => clientAction(c.id, (cl) => logged({ ...cl, compliance: confirmCheck(cl, x.key, x.state !== "ok") }, `Compliance: ${x.label.replace(/[“”]/g, "")} ${x.state === "ok" ? "unconfirmed" : "confirmed"}`))}
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] transition ${x.state === "ok" ? "bg-[color:var(--color-sage)] text-white" : "border-2 border-[color:var(--color-line-strong)] hover:border-[color:var(--color-sage)]"}`}
                >{x.state === "ok" ? "✓" : ""}</button>
              ) : (
                <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] ${x.state === "ok" ? "bg-[color:var(--color-sage-soft)] text-[#17675c]" : x.state === "pending" ? "bg-[color:var(--color-mustard-soft)] text-[#80601a]" : "bg-[#c2394d]/12 text-[#b13245]"}`}>
                  {x.state === "ok" ? "✓" : x.state === "pending" ? "…" : "!"}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-[14.5px] font-medium">{x.label}</span>
                  <span className="text-[11px] uppercase tracking-[0.1em] text-[color:var(--color-ink-mute)]">{x.law}</span>
                </div>
                <div className="mt-0.5 text-[13px] leading-relaxed text-[color:var(--color-ink-mute)]">{x.detail}</div>
                {x.note && <div className="mt-1 text-[12px] text-[color:var(--color-ink-soft)]">{x.note}</div>}
              </div>
              <span className="shrink-0 text-[11px] text-[color:var(--color-ink-mute)]">{x.manual ? "You confirm" : "Automatic"}</span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

/* ═══════════════════════════ Credit profile ═══════════════════════════ */

const GRADE = {
  good: { bg: "var(--color-sage-soft)", fg: "#17675c", label: "Strong" },
  fair: { bg: "var(--color-mustard-soft)", fg: "#80601a", label: "Fair" },
  poor: { bg: "rgba(194,57,77,0.12)", fg: "#b13245", label: "Needs work" },
};
const utilColor = (u: number) => (u >= 50 ? "#c2394d" : u >= 30 ? "#c9a24c" : u >= 10 ? "#2b59c3" : "#2f9e8f");

export function CreditProfile({ c }: { c: Client }) {
  const p = creditProfile(c);
  const factors = factorGrades(p);
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ creditor: "", kind: "Revolving" as Tradeline["kind"], limit: "", balance: "", opened: "" });
  const save = (next: Tradeline[], text: string) => clientAction(c.id, (cl) => logged({ ...cl, accounts: next }, text));
  const accts = accountsOf(c);

  return (
    <div className="grid gap-6">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        {/* Utilization */}
        <Section title="Card utilization">
          <div className="flex flex-wrap items-end gap-6">
            <div>
              <div className="display text-[56px] leading-none" style={{ color: utilColor(p.util) }}>{p.util}%</div>
              <div className="mt-1 text-[13px] text-[color:var(--color-ink-mute)]">{money(p.balance)} of {money(p.limit)} across {p.cards.length} card{p.cards.length === 1 ? "" : "s"}</div>
            </div>
            <div className="grid w-full grid-cols-2 gap-2 text-[13px] sm:w-auto sm:min-w-[260px] sm:flex-1">
              <div className="rounded-2xl bg-[color:var(--color-paper)] px-3.5 py-3">
                <div className="text-[color:var(--color-ink-mute)]">Pay down to 30%</div>
                <div className="mt-0.5 text-[17px] font-semibold">{p.payTo(0.3) ? money(p.payTo(0.3)) : "✓ There"}</div>
              </div>
              <div className="rounded-2xl bg-[color:var(--color-paper)] px-3.5 py-3">
                <div className="text-[color:var(--color-ink-mute)]">Pay down to 10%</div>
                <div className="mt-0.5 text-[17px] font-semibold">{p.payTo(0.1) ? money(p.payTo(0.1)) : "✓ There"}</div>
              </div>
            </div>
          </div>
          <div className="relative mt-5 h-3 overflow-hidden rounded-full bg-[color:var(--color-line)]">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, p.util)}%`, background: utilColor(p.util) }} />
            {[10, 30, 50].map((m) => <span key={m} className="absolute top-0 h-full w-px bg-white" style={{ left: `${m}%` }} />)}
          </div>
          <div className="relative mt-1 h-4 text-[11px] text-[color:var(--color-ink-mute)]">
            {[10, 30, 50].map((m) => <span key={m} className="absolute -translate-x-1/2" style={{ left: `${m}%` }}>{m}%</span>)}
          </div>
          <div className="mt-4 grid gap-2">
            {p.perCard.map((a) => (
              <div key={a.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-2xl bg-white/70 px-4 py-3">
                <span className="truncate text-[14px] font-medium">{a.creditor}</span>
                <span className="text-[13px] font-semibold tabular" style={{ color: utilColor(a.util) }}>{a.util}%</span>
                <div className="h-1.5 overflow-hidden rounded-full bg-[color:var(--color-line)]"><div className="h-full rounded-full" style={{ width: `${Math.min(100, a.util)}%`, background: utilColor(a.util) }} /></div>
                <span className="text-[12px] text-[color:var(--color-ink-mute)]">{a.toThirty ? `pay ${money(a.toThirty)} → 30%` : "under 30%"}</span>
              </div>
            ))}
            {p.cards.length === 0 && <p className="text-[13px] text-[color:var(--color-ink-mute)]">No open cards on file. Add accounts below. A secured card can help build history.</p>}
          </div>
        </Section>

        {/* Factors */}
        <Section title="Score factors">
          <div className="grid gap-2">
            {factors.map((x) => (
              <div key={x.name} className="flex items-center gap-4 rounded-2xl bg-white/70 px-4 py-3">
                <span className="w-10 text-center text-[13px] font-semibold text-[color:var(--color-ink-mute)] tabular">{x.weight}%</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium">{x.name}</span>
                  <span className="block text-[12.5px] text-[color:var(--color-ink-mute)]">{x.note}</span>
                </span>
                <span className="pill" style={{ background: GRADE[x.grade].bg, color: GRADE[x.grade].fg }}>{GRADE[x.grade].label}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[12px]">
            {[["Avg. age", fmtAge(p.avgAge)], ["Oldest", fmtAge(p.oldest)], ["Open accounts", String(p.accts.length)]].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-[color:var(--color-paper)] px-2 py-3">
                <div className="text-[15px] font-semibold text-[color:var(--color-ink)]">{v}</div>
                <div className="mt-0.5 text-[color:var(--color-ink-mute)]">{k}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-[color:var(--color-ink-mute)]">Weights are FICO&apos;s published averages. Grades are estimates from the accounts and items on file.</p>
        </Section>
      </div>

      {/* Accounts */}
      <Section title="Accounts on the report" action={<button className="text-[13px] text-[color:var(--color-terracotta-deep)]" onClick={() => setAdding((v) => !v)}>{adding ? "Cancel" : "+ Add account"}</button>}>
        {adding && (
          <form className="mb-4 grid gap-2 rounded-2xl bg-[color:var(--color-paper)] p-3 sm:grid-cols-[1.5fr_1fr_1fr_1fr_1fr_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              if (!f.creditor.trim() || !f.limit) return;
              const t: Tradeline = { id: newId(), creditor: f.creditor.trim(), kind: f.kind, limit: +f.limit, balance: +f.balance || 0, opened: f.opened || new Date().toISOString().slice(0, 7), status: "Open" };
              save([...accts, t], `Account added: ${t.creditor}`);
              setF({ creditor: "", kind: "Revolving", limit: "", balance: "", opened: "" });
              setAdding(false);
            }}>
            <input className="input" placeholder="Creditor" value={f.creditor} onChange={(e) => setF({ ...f, creditor: e.target.value })} />
            <select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Tradeline["kind"] })}>
              {["Revolving", "Installment", "Auto", "Mortgage"].map((k) => <option key={k}>{k}</option>)}
            </select>
            <input className="input" type="number" min="0" placeholder="Limit / loan" value={f.limit} onChange={(e) => setF({ ...f, limit: e.target.value })} />
            <input className="input" type="number" min="0" placeholder="Balance" value={f.balance} onChange={(e) => setF({ ...f, balance: e.target.value })} />
            <input className="input" type="month" value={f.opened} onChange={(e) => setF({ ...f, opened: e.target.value })} aria-label="Opened" />
            <button className="btn btn-ink">Add</button>
          </form>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-[13.5px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-ink-mute)]">
                <th className="pb-2 font-normal">Account</th><th className="pb-2 font-normal">Type</th><th className="pb-2 font-normal">Opened</th>
                <th className="pb-2 text-right font-normal">Limit / loan</th><th className="pb-2 text-right font-normal">Balance</th><th className="pb-2" />
              </tr>
            </thead>
            <tbody>
              {accts.map((a) => (
                <tr key={a.id} className="border-t border-[color:var(--color-line)]">
                  <td className="py-2.5 font-medium">{a.creditor}{a.status === "Closed" && <span className="ml-2 text-[11px] text-[color:var(--color-ink-mute)]">closed</span>}</td>
                  <td className="py-2.5 text-[color:var(--color-ink-soft)]">{a.kind}</td>
                  <td className="py-2.5 text-[color:var(--color-ink-soft)]">{a.opened}</td>
                  <td className="py-2.5 text-right tabular">{money(a.limit)}</td>
                  <td className="py-2.5 text-right">
                    <input type="number" min="0" aria-label={`${a.creditor} balance`} defaultValue={a.balance}
                      className="w-28 rounded-lg border border-transparent bg-transparent px-2 py-1 text-right tabular hover:border-[color:var(--color-line)] focus:border-[color:var(--color-line-strong)] focus:bg-white focus:outline-none"
                      onBlur={(e) => { const v = +e.target.value || 0; if (v !== a.balance) save(accts.map((x) => (x.id === a.id ? { ...x, balance: v } : x)), `${a.creditor} balance updated to ${money(v)}`); }} />
                  </td>
                  <td className="py-2.5 pl-2 text-right">
                    <button className="text-[12px] text-[color:var(--color-ink-mute)] hover:text-[#b13245]" onClick={() => save(accts.map((x) => (x.id === a.id ? { ...x, status: x.status === "Open" ? "Closed" : "Open" } : x)), `${a.creditor} marked ${a.status === "Open" ? "closed" : "open"}`)}>
                      {a.status === "Open" ? "Mark closed" : "Reopen"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {accts.length === 0 && <p className="py-6 text-center text-[13px] text-[color:var(--color-ink-mute)]">No accounts yet. Add them from the client&apos;s monitoring report.</p>}
        </div>
      </Section>
    </div>
  );
}
