"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { BUREAUS, BUREAU_KEYS } from "@/lib/brand";
import {
  AGENCIES, DOCS, STAGES, STATUS_META, avgScore, clientAction, clock, deletedCount, fmtDate, fmtShort, money, newId,
  assignClient, scoreGain, setItemStatus, timeAgo, toggleInvoice, updateClient, useStore,
  type ActivityKind, type AgencyStatus, type Client, type DisputeItem, type ItemStatus, type ItemType, type Stage,
} from "@/lib/store";
import { ScoreGauge } from "@/components/ScoreGauge";
import { ScoreChart } from "@/components/ScoreChart";
import { Kpi, Section, StatusPill, Tabs, Thread } from "@/components/ui";
import { Avatar, ClockRing, HelpTip } from "@/components/crm";
import { Compliance, CreditProfile } from "@/components/ClientPro";
import { LetterHistory } from "@/components/LetterHistory";
import { lettersOf } from "@/lib/sample-letters";
import { compliance } from "@/lib/pro";
import { BillingPanel, InviteButton, Vault } from "@/components/Vault";
import { AssignSelect } from "@/components/AssignSelect";
import { ownerOf } from "@/lib/team";
import { useTeam } from "@/lib/useTeam";

type Tab = "disputes" | "timeline" | "scores" | "agencies" | "documents" | "messages" | "billing" | "notes" | "profile" | "compliance" | "letters";
const TYPES: ItemType[] = ["Collection", "Late payment", "Charge-off", "Hard inquiry", "Public record", "Repossession", "Personal info"];
const STATUSES = Object.keys(STATUS_META) as ItemStatus[];
const nowISO = () => new Date().toISOString();
const withLog = (c: Client, kind: ActivityKind, text: string): Client => ({ ...c, activity: [{ id: newId(), at: nowISO(), kind, text }, ...(c.activity ?? [])] });

export default function Page() {
  return <Suspense><ClientDetail /></Suspense>;
}

function ClientDetail() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const c = useStore((s) => s.clients.find((x) => x.id === id));
  const { team } = useTeam();
  const [tab, setTab] = useState<Tab>((params.get("tab") as Tab) || "disputes");

  if (!c)
    return (
      <div className="py-24 text-center">
        <p className="text-[color:var(--color-ink-soft)]">Client not found.</p>
        <Link href="/crm/clients" className="btn btn-ghost mt-4">← Back to clients</Link>
      </div>
    );

  const unread = c.messages.length && c.messages[c.messages.length - 1].from === "client" ? 1 : 0;
  const agencyDone = AGENCIES.filter((a) => c.agencies?.[a.key] === "done").length;
  const comp = compliance(c);
  const compMissing = comp.checks.filter((x) => x.state === "missing").length;

  return (
    <>
      <Link href="/crm/clients" className="text-[13px] text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">← Clients</Link>

      <div className="card-elev shadow-fluid relative mt-4 overflow-hidden p-7">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[color:var(--color-terracotta-soft)] opacity-60 blur-3xl breathe" />
        <div className="relative flex flex-wrap items-center gap-6">
          <Avatar name={c.name} size={64} />
          <div className="min-w-[220px] flex-1">
            <h1 className="display text-[clamp(1.8rem,3vw,2.6rem)] leading-tight">{c.name}</h1>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[color:var(--color-ink-soft)]">
              <a href={`mailto:${c.email}`}>{c.email}</a>
              {c.phone && <a href={`tel:${c.phone}`}>{c.phone}</a>}
              <span>Joined {fmtDate(c.joined)}</span>
              <span>{c.plan}</span>
            </div>
            <div className="mt-2 text-[13px]"><span className="text-[color:var(--color-ink-mute)]">Goal:</span> {c.goal}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="input py-2"
              style={{ width: "auto" }}
              value={c.stage}
              onChange={(e) => clientAction(c.id, (x) => withLog({ ...x, stage: e.target.value as Stage }, "stage", `Moved to ${STAGES.find((s) => s.key === e.target.value)?.label}`))}
            >
              {STAGES.filter((s) => s.key !== "lead").map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <AssignSelect team={team} value={ownerOf(c, team)?.email ?? ""} onChange={(e) => assignClient(c.id, e, team.find((m) => m.email === e)?.name)} />
            <InviteButton c={c} />
            <Link href={`/crm/clients/${c.id}/report`} className="btn btn-ghost">📈 Progress report</Link>
            <Link href={`/crm/letters?client=${c.id}`} className="btn btn-terra">✉ Letters</Link>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Average score" value={avgScore(c)} />
        <Kpi label="Points gained" value={`${scoreGain(c) >= 0 ? "+" : ""}${scoreGain(c)}`} accent="var(--color-sage-soft)" />
        <Kpi label="Items deleted" value={`${deletedCount(c)}/${c.items.length * 3}`} sub="bureau line items" accent="var(--color-sage-soft)" />
        <Kpi label="Agency opt-outs" value={`${agencyDone}/${AGENCIES.length}`} sub="secondary agencies" accent="var(--color-mustard-soft)" />
      </div>

      <div className="mt-8 overflow-x-auto pb-1">
        <Tabs value={tab} onChange={setTab} tabs={[
          { key: "disputes", label: "Disputes" },
          { key: "letters", label: "Letters", badge: lettersOf(c).length || undefined },
          { key: "timeline", label: "Timeline" },
          { key: "scores", label: "Scores" },
          { key: "profile", label: "Credit profile" },
          { key: "agencies", label: "Agencies" },
          { key: "documents", label: "Documents" },
          { key: "messages", label: "Messages", badge: unread || undefined },
          { key: "billing", label: "Billing" },
          { key: "compliance", label: "Compliance", badge: compMissing || undefined },
          { key: "notes", label: "Notes" },
        ]} />
      </div>

      <div className="mt-6">
        {tab === "disputes" && <Disputes c={c} />}
        {tab === "timeline" && <Timeline c={c} />}
        {tab === "scores" && <Scores c={c} />}
        {tab === "agencies" && <Agencies c={c} />}
        {tab === "profile" && <CreditProfile c={c} />}
        {tab === "letters" && <LetterHistory clientId={c.id} />}
        {tab === "compliance" && <Compliance c={c} />}
        {tab === "documents" && <Vault c={c} />}
        {tab === "messages" && (
          <Section title={`Messages with ${c.name.split(" ")[0]}`}>
            <Thread me="team" messages={c.messages} placeholder="Reply as Toni…"
              onSend={(body) => clientAction(c.id, (x) => withLog({ ...x, messages: [...x.messages, { id: newId(), from: "team", body, at: nowISO() }] }, "message", "Toni replied"))} />
          </Section>
        )}
        {tab === "billing" && <BillingPanel c={c} />}
        {tab === "notes" && (
          <Section title="Private notes">
            <textarea className="input min-h-[220px] leading-relaxed" placeholder="Only you can see these…" value={c.notes} onChange={(e) => updateClient(c.id, { notes: e.target.value })} />
            <p className="mt-2 text-[12px] text-[color:var(--color-ink-mute)]">Saves automatically.</p>
          </Section>
        )}
      </div>
    </>
  );
}

/* ─────────────── Disputes ─────────────── */

function parseImport(text: string): DisputeItem[] {
  const guessType = (s: string): ItemType => {
    const l = s.toLowerCase();
    if (/collect/.test(l)) return "Collection";
    if (/late|30|60|90/.test(l)) return "Late payment";
    if (/charge/.test(l)) return "Charge-off";
    if (/inquir/.test(l)) return "Hard inquiry";
    if (/repo/.test(l)) return "Repossession";
    if (/judg|lien|bankrupt|public/.test(l)) return "Public record";
    return "Collection";
  };
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/[,\t|]/).map((p) => p.trim());
      const digits = line.match(/\b\d{4}\b/);
      const bal = line.match(/\$\s?([\d,]+)/);
      return {
        id: newId(),
        creditor: parts[0] || "Unknown creditor",
        account: digits ? `••${digits[0]}` : "—",
        type: guessType(line),
        balance: bal ? +bal[1].replace(/,/g, "") : 0,
        reason: "Inaccurate or unverifiable information",
        round: 1,
        status: { EQ: "negative", EX: "negative", TU: "negative" },
      } as DisputeItem;
    });
}

function Disputes({ c }: { c: Client }) {
  const [mode, setMode] = useState<"none" | "add" | "import">("none");
  const blank = { creditor: "", account: "", type: "Collection" as ItemType, balance: "", reason: "" };
  const [f, setF] = useState(blank);
  const [paste, setPaste] = useState("");
  const preview = paste ? parseImport(paste) : [];

  const addItems = (items: DisputeItem[]) =>
    clientAction(c.id, (x) => withLog({ ...x, items: [...x.items, ...items] }, "item", `${items.length} item${items.length === 1 ? "" : "s"} added: ${items.map((i) => i.creditor).join(", ")}`));

  return (
    <Section
      title="Dispute items"
      action={
        <div className="flex gap-2">
          <button className="btn btn-ghost py-2 text-[13px]" onClick={() => setMode(mode === "import" ? "none" : "import")}>⇣ Quick import</button>
          <button className="btn btn-ink py-2 text-[13px]" onClick={() => setMode(mode === "add" ? "none" : "add")}>{mode === "add" ? "Close" : "+ Add item"}</button>
        </div>
      }
    >
      {mode === "import" && (
        <div className="mb-6 rounded-2xl border border-dashed border-[color:var(--color-line-strong)] bg-[color:var(--color-paper)]/70 p-5">
          <div className="flex items-center text-[14px] font-medium">
            Paste negative items, one per line
            <HelpTip>Copy rows from the client&apos;s monitoring report (creditor, account, balance). We detect the type, last 4 digits and balance, so you can add a whole report in seconds.</HelpTip>
          </div>
          <textarea
            className="input mt-3 min-h-[120px] font-mono text-[13px]"
            placeholder={"Midland Credit, collection, acct 4821, $1,240\nCapital One, 30 day late, 0193\nSynchrony Bank charge off 8812 $1,980"}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
          />
          {preview.length > 0 && (
            <div className="mt-4 grid gap-1.5">
              <div className="label">Preview · {preview.length} item{preview.length === 1 ? "" : "s"}</div>
              {preview.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-3 py-2 text-[13px]">
                  <span className="font-medium">{p.creditor}</span>
                  <span className="pill bg-[color:var(--color-paper)] text-[color:var(--color-ink-soft)]">{p.type}</span>
                  <span className="text-[color:var(--color-ink-mute)]">{p.account}</span>
                  {p.balance > 0 && <span className="text-[color:var(--color-ink-mute)]">{money(p.balance)}</span>}
                </div>
              ))}
              <button className="btn btn-terra mt-2 w-fit" onClick={() => { addItems(preview); setPaste(""); setMode("none"); }}>Add {preview.length} item{preview.length === 1 ? "" : "s"}</button>
            </div>
          )}
        </div>
      )}

      {mode === "add" && (
        <form
          className="mb-6 grid gap-3 rounded-2xl border border-dashed border-[color:var(--color-line-strong)] bg-[color:var(--color-paper)]/60 p-4 sm:grid-cols-2 lg:grid-cols-5"
          onSubmit={(e) => {
            e.preventDefault();
            addItems([{ id: newId(), creditor: f.creditor, account: f.account ? `••${f.account.slice(-4)}` : "—", type: f.type, balance: +f.balance || 0, reason: f.reason || "Inaccurate information", round: 1, status: { EQ: "negative", EX: "negative", TU: "negative" } }]);
            setF(blank);
            setMode("none");
          }}
        >
          <input required className="input lg:col-span-2" placeholder="Creditor / collector" value={f.creditor} onChange={(e) => setF({ ...f, creditor: e.target.value })} />
          <input className="input" placeholder="Acct last 4" maxLength={4} value={f.account} onChange={(e) => setF({ ...f, account: e.target.value })} />
          <select className="input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as ItemType })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          <input className="input" inputMode="numeric" placeholder="Balance $" value={f.balance} onChange={(e) => setF({ ...f, balance: e.target.value })} />
          <input className="input sm:col-span-2 lg:col-span-4" placeholder="Dispute reason (e.g. Not mine, inaccurate balance)" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
          <button className="btn btn-terra">Add</button>
        </form>
      )}

      {c.items.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-[color:var(--color-ink-mute)]">No items yet. Use Quick import to paste them straight from the credit report.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-[14px]">
            <thead>
              <tr className="label">
                <th className="pb-3 font-normal">Account</th>
                <th className="pb-3 font-normal">Type / reason</th>
                <th className="pb-3 font-normal">Round</th>
                {BUREAU_KEYS.map((k) => <th key={k} className="pb-3 font-normal">{BUREAUS[k].name}</th>)}
                <th />
              </tr>
            </thead>
            <tbody>
              {c.items.map((it) => (
                <tr key={it.id} className="border-t border-[color:var(--color-line)] align-top">
                  <td className="py-4 pr-3"><div className="font-medium">{it.creditor}</div><div className="text-[12px] text-[color:var(--color-ink-mute)]">{it.account}{it.balance ? ` · ${money(it.balance)}` : ""}</div></td>
                  <td className="py-4 pr-3"><div>{it.type}</div><div className="text-[12px] text-[color:var(--color-ink-mute)]">{it.reason}</div></td>
                  <td className="py-4 pr-3"><span className="tabular inline-flex h-7 w-7 items-center justify-center rounded-full bg-[color:var(--color-paper)] text-[13px] font-medium">{it.round}</span></td>
                  {BUREAU_KEYS.map((k) => {
                    const ck = clock(it, k);
                    return (
                      <td key={k} className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          {ck && <ClockRing left={ck.left} elapsed={ck.elapsed} size={34} />}
                          <div>
                            <StatusSelect value={it.status[k]} onChange={(v) => setItemStatus(c.id, it.id, k, v)} />
                            {ck && <div className="mt-1 text-[10.5px] text-[color:var(--color-ink-mute)]">due {fmtShort(ck.due)}</div>}
                          </div>
                        </div>
                      </td>
                    );
                  })}
                  <td className="py-4 text-right">
                    <button className="text-[12px] text-[color:var(--color-ink-mute)] hover:text-[#b13245]" onClick={() => confirm(`Remove ${it.creditor}?`) && clientAction(c.id, (x) => withLog({ ...x, items: x.items.filter((i) => i.id !== it.id) }, "item", `${it.creditor} removed`))}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 flex items-center text-[12px] text-[color:var(--color-ink-mute)]">
        Click any status to change it. Rings count down each bureau&apos;s 30-day window.
        <HelpTip side="top">Statuses: <b>Negative</b> = not disputed yet · <b>In dispute</b> = letter mailed, clock running · <b>Deleted</b> = removed 🎉 · <b>Updated</b> = corrected · <b>Verified</b> = bureau kept it, so go to the next round.</HelpTip>
      </p>
    </Section>
  );
}

function StatusSelect({ value, onChange }: { value: ItemStatus; onChange: (v: ItemStatus) => void }) {
  return (
    <div className="relative inline-flex">
      <StatusPill status={value} />
      <select aria-label="Status" className="absolute inset-0 cursor-pointer opacity-0" value={value} onChange={(e) => onChange(e.target.value as ItemStatus)}>
        {STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
      </select>
    </div>
  );
}

/* ─────────────── Timeline ─────────────── */

const KIND_ICON: Record<ActivityKind, [string, string]> = {
  mailed: ["✉", "#2b59c3"], result: ["◎", "#17675c"], score: ["↗", "#1b3d8f"], message: ["✦", "#4c3f99"], doc: ["◱", "#4b5a78"],
  payment: ["$", "#17675c"], stage: ["➜", "#b88a33"], item: ["+", "#4b5a78"], agency: ["⊘", "#80601a"], auto: ["⚡", "#c9a24c"],
};

function Timeline({ c }: { c: Client }) {
  const list = c.activity ?? [];
  return (
    <Section title="Timeline" action={<span className="text-[12px] text-[color:var(--color-ink-mute)]">Everything that happened, logged automatically</span>}>
      {list.length === 0 && <p className="py-8 text-center text-[14px] text-[color:var(--color-ink-mute)]">Activity will appear here as you work.</p>}
      <ol className="relative ml-4 border-l border-[color:var(--color-line-strong)]">
        {list.map((a) => {
          const [icon, color] = KIND_ICON[a.kind];
          return (
            <li key={a.id} className="relative pb-5 pl-8 last:pb-0">
              <span className="absolute -left-[15px] top-0 flex h-[30px] w-[30px] items-center justify-center rounded-full border-4 border-white text-[12px] font-semibold text-white shadow-[var(--shadow-warm-sm)]" style={{ background: color }}>{icon}</span>
              <div className="text-[14px]">{a.text}</div>
              <div className="mt-0.5 text-[12px] text-[color:var(--color-ink-mute)]">{timeAgo(a.at)} · {new Date(a.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

/* ─────────────── Agencies ─────────────── */

function Agencies({ c }: { c: Client }) {
  const cycle: Record<AgencyStatus, AgencyStatus> = { todo: "requested", requested: "done", done: "todo" };
  const meta: Record<AgencyStatus, [string, string, string]> = {
    todo: ["Not started", "rgba(15,31,61,0.07)", "#4b5a78"],
    requested: ["Requested", "rgba(201,162,76,0.18)", "#80601a"],
    done: ["Opted out", "rgba(47,158,143,0.18)", "#17675c"],
  };
  return (
    <Section
      title="Secondary agencies"
      action={<Link href={`/crm/letters?client=${c.id}&tpl=agency`} className="btn btn-ghost py-2 text-[13px]">Opt-out letters →</Link>}
    >
      <p className="-mt-2 mb-5 flex items-center text-[13px] text-[color:var(--color-ink-soft)]">
        Lenders quietly check these specialty agencies too. Opting out and requesting file freezes is part of the 7even Steps service.
        <HelpTip>Click a status to move it forward: Not started → Requested → Opted out. Each change is logged on the timeline.</HelpTip>
      </p>
      <div className="grid gap-2 md:grid-cols-2">
        {AGENCIES.map((a) => {
          const st = c.agencies?.[a.key] ?? "todo";
          const [label, bg, fg] = meta[st];
          return (
            <div key={a.key} className="flex items-center justify-between gap-4 rounded-2xl border border-[color:var(--color-line)] bg-white/70 px-4 py-3.5">
              <div>
                <div className="text-[14px] font-medium">{a.name}</div>
                <div className="text-[12px] text-[color:var(--color-ink-mute)]">{a.what}</div>
              </div>
              <button
                className="pill shrink-0 transition hover:scale-105"
                style={{ background: bg, color: fg }}
                onClick={() => clientAction(c.id, (x) => withLog({ ...x, agencies: { ...x.agencies, [a.key]: cycle[st] } }, "agency", `${a.name}: ${meta[cycle[st]][0].toLowerCase()}`))}
              >
                {label}
              </button>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

/* ─────────────── Scores ─────────────── */

function Scores({ c }: { c: Client }) {
  const [f, setF] = useState({ EQ: String(c.scores.EQ), EX: String(c.scores.EX), TU: String(c.scores.TU) });
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
      <Section title="Current scores">
        <div className="grid grid-cols-3 gap-2">
          {BUREAU_KEYS.map((k) => <ScoreGauge key={k} score={c.scores[k]} size={120} stroke={9} label={BUREAUS[k].name} />)}
        </div>
        <form
          className="mt-6 rounded-2xl bg-[color:var(--color-paper)]/70 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const sc = { EQ: +f.EQ, EX: +f.EX, TU: +f.TU };
            const label = new Date().toLocaleDateString("en-US", { month: "short" });
            clientAction(c.id, (x) => {
              const h = [...x.history];
              if (h.length && h[h.length - 1].label === label) h[h.length - 1] = { label, ...sc };
              else h.push({ label, ...sc });
              return withLog({ ...x, scores: sc, history: h.slice(-12) }, "score", `Scores logged · EQ ${sc.EQ} · EX ${sc.EX} · TU ${sc.TU}`);
            });
          }}
        >
          <div className="label mb-2">Log new scores</div>
          <div className="grid grid-cols-3 gap-2">
            {BUREAU_KEYS.map((k) => <input key={k} className="input" inputMode="numeric" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-label={BUREAUS[k].name} />)}
          </div>
          <button className="btn btn-ink mt-3 w-full">Save scores</button>
        </form>
      </Section>
      <Section title="History"><ScoreChart history={c.history} /></Section>
    </div>
  );
}

