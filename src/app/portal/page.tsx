"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BRAND, BUREAUS, BUREAU_KEYS } from "@/lib/brand";
import {
  DOCS, absorbClients, avgScore, clientAction, deletedCount, emptyState, fmtDate, hydrate, money, newId, onChange, scoreGain, setState, updateClient, useStore, type Client,
} from "@/lib/store";
import { FILE_ACCEPT, openFile, uploadFile } from "@/lib/live";
import { Logo } from "@/components/Logo";
import { MotionBackground } from "@/components/MotionBackground";
import { ScoreGauge } from "@/components/ScoreGauge";
import { ScoreChart } from "@/components/ScoreChart";
import { Kpi, Section, StatusPill, Tabs, Thread } from "@/components/ui";
import { ImprovePlan } from "@/components/ImprovePlan";
import { PortalLetters } from "@/components/PortalLetters";
import { lettersOf } from "@/lib/sample-letters";
import { LESSONS, lessonKey, lessonsDone, recommendLessons } from "@/lib/education";
import { accountsOf } from "@/lib/pro";

type Tab = "overview" | "disputes" | "letters" | "documents" | "billing" | "messages" | "learn";
type PFile = { id: string; doc_key: string; file_name: string; size: number; created_at: string };
export type Live = { files: PFile[]; payments: boolean; autopay: boolean } | null;

/* Live mode: the signed-in client's own file comes from the server (magic-link session cookie),
   and only what a client may change is sent back. Demo mode: sample clients in this browser. */
let syncing = false;
function startPortalSync(c: Client) {
  hydrate({ ...emptyState(), clients: [c], portalClientId: c.id });
  if (syncing) return;
  syncing = true;
  onChange((prev, next) => {
    const a = prev.clients[0];
    const b = next.clients[0];
    if (!b || a === b || next.portalClientId !== b.id) return;
    const patch: Partial<Client> = {};
    if (a?.messages !== b.messages) patch.messages = b.messages;
    if (a?.habits !== b.habits) patch.habits = b.habits;
    if (a?.letters !== b.letters) patch.letters = b.letters;
    if (a?.docs !== b.docs) patch.docs = b.docs;
    if (!Object.keys(patch).length) return;
    fetch("/api/portal/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j?.client && absorbClients([j.client]));
  });
}

export default function PortalPage() {
  const clientId = useStore((s) => s.portalClientId);
  const client = useStore((s) => s.clients.find((c) => c.id === s.portalClientId));
  const [mode, setMode] = useState<"checking" | "demo" | "live-out" | "live-in">("checking");
  const [live, setLive] = useState<Live>(null);

  useEffect(() => {
    fetch("/api/portal/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (!j.live) return setMode("demo");
        if (!j.client) return setMode("live-out");
        startPortalSync(j.client);
        setLive({ files: j.files ?? [], payments: !!j.payments, autopay: !!j.autopay });
        setMode("live-in");
      })
      .catch(() => setMode("demo"));
  }, []);

  return (
    <main className="relative min-h-screen">
      <MotionBackground calm />
      {mode === "checking" ? (
        <div className="flex min-h-screen items-center justify-center"><span className="h-8 w-8 animate-spin rounded-full border-2 border-[color:var(--color-line-strong)] border-t-[color:var(--color-terracotta)]" /></div>
      ) : mode === "live-out" ? (
        <Login live />
      ) : clientId && client ? (
        <Dashboard client={client} live={mode === "live-in" ? live : null} setLive={setLive} />
      ) : (
        <Login />
      )}
    </main>
  );
}

const LINK_ERR: Record<string, string> = {
  expired: "That sign-in link expired or was already used. Request a new one below.",
  invalid: "That sign-in link isn't valid. Request a new one below.",
  "not-client": "We couldn't match that email to a client file. Check with Toni.",
};

function Login({ live = false }: { live?: boolean }) {
  const clients = useStore((s) => s.clients);
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(() => {
    const k = new URLSearchParams(window.location.search).get("link");
    if (k && LINK_ERR[k]) setErr(LINK_ERR[k]);
  }, []);
  const requestLink = async () => {
    setErr("");
    const r = await fetch("/api/portal/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const j = await r.json();
    if (!r.ok) return setErr(j.error ?? "Something went wrong.");
    setSent(true);
  };
  const signIn = (e?: string) => {
    const match = clients.find((c) => c.email.toLowerCase() === (e ?? email).trim().toLowerCase());
    if (!match) return setErr("We couldn't find that email. Check with Toni.");
    setState((s) => ({ ...s, portalClientId: match.id }));
  };
  return (
    <div className="flex min-h-screen items-center justify-center p-4 sm:p-8">
      <div className="card-elev shadow-fluid-strong grid w-full max-w-5xl overflow-hidden rounded-[36px] lg:grid-cols-[1.05fr_1fr]">
        {/* Visual panel */}
        <div className="relative hidden overflow-hidden bg-[color:var(--color-ink)] p-10 text-[color:var(--color-paper)] lg:flex lg:flex-col">
          <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[color:var(--color-terracotta)] opacity-40 blur-3xl breathe" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-[color:var(--color-sky)] opacity-25 blur-3xl breathe" style={{ animationDelay: "2s" }} />
          <div className="pointer-events-none absolute right-10 top-24 h-64 w-64 rounded-full border border-dashed border-white/15 mb-arc-spin-fast" />
          <Link href="/" className="relative text-[color:var(--color-paper)]"><Logo size={30} /></Link>
          <div className="relative mt-auto">
            <div className="flex items-end gap-2.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className="bar-rise w-7 rounded-t-lg" style={{ height: 22 + i * 18, animationDelay: `${i * 0.25}s`, background: i === 6 ? "var(--color-terracotta)" : `rgba(255,255,255,${0.12 + i * 0.07})` }} />
              ))}
            </div>
            <h2 className="display mt-10 text-[44px] leading-[1.02]">Every step,<br /><span className="display-italic text-[color:var(--color-mustard)]">in one place.</span></h2>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed opacity-70">Your scores, every disputed item by bureau, a personal plan to keep improving, and a direct line to Toni.</p>
          </div>
        </div>

        {/* Form panel */}
        <div className="flex flex-col justify-center p-8 sm:p-12">
          <Link href="/" className="mb-10 lg:hidden"><Logo size={30} /></Link>
          <div className="label">Client Login</div>
          <h1 className="display mt-3 text-[40px] leading-none">Welcome back.</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[color:var(--color-ink-soft)]">See your progress and your personal plan to improve your credit. Sign in with the email you gave Toni.</p>
          {live && sent ? (
            <div className="mt-8 rounded-2xl bg-[color:var(--color-sage-soft)]/60 p-5">
              <div className="display text-xl">Check your email.</div>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[color:var(--color-ink-soft)]">If <b>{email}</b> is on file, a secure sign-in link is on its way. It works once and expires in an hour.</p>
              <button onClick={() => setSent(false)} className="mt-3 text-[13px] text-[color:var(--color-terracotta-deep)] underline underline-offset-4">Use a different email</button>
            </div>
          ) : (
          <form className="mt-8 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (live) requestLink(); else signIn(); }}>
            <input className="input py-3.5" type="email" required placeholder="you@email.com" value={email} onChange={(e) => { setEmail(e.target.value); setErr(""); }} />
            {err && <p className="text-[13px] text-[color:var(--color-terracotta-deep)]">{err}</p>}
            <button className="btn btn-ink py-3.5 text-[15px]">{live ? "Email me a sign-in link →" : "Sign in →"}</button>
            {live && <p className="text-[12px] text-[color:var(--color-ink-mute)]">No password needed. 🔒 Your file is private to you and Toni.</p>}
          </form>
          )}
          {!live && <button onClick={() => signIn("marcus@example.com")} className="mt-6 flex items-center justify-between rounded-2xl border border-dashed border-[color:var(--color-line-strong)] px-5 py-4 text-left transition hover:bg-white/50">
            <span>
              <span className="label block">Demo</span>
              <span className="mt-1 block text-[14px]">Preview as sample client Marcus</span>
            </span>
            <span className="text-[color:var(--color-terracotta)]">→</span>
          </button>}
          <p className="mt-8 text-[13px] text-[color:var(--color-ink-mute)]">On Toni&apos;s team? <Link href="/login" className="text-[color:var(--color-terracotta-deep)] underline underline-offset-4">CRM Login →</Link></p>
          <p className="mt-2 text-[12px] text-[color:var(--color-ink-mute)]">{live ? "" : "Demo mode: data is saved in this browser only. "}Need help? {BRAND.phone}</p>
        </div>
      </div>
    </div>
  );
}

function Dashboard({ client: c, live, setLive }: { client: Client; live: Live; setLive: (l: Live) => void }) {
  const [tab, setTab] = useState<Tab>(() => (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("billing") ? "billing" : "overview"));
  const signOut = async () => {
    if (live) {
      await fetch("/api/portal/logout", { method: "POST" });
      window.location.href = "/portal";
    } else setState((s) => ({ ...s, portalClientId: null }));
  };
  const first = c.name.split(" ")[0];
  const gain = scoreGain(c);
  const deleted = deletedCount(c);
  const inDispute = c.items.reduce((n, i) => n + Object.values(i.status).filter((x) => x === "in_dispute").length, 0);
  const docsDone = DOCS.filter((d) => c.docs[d.key]).length;
  const round = Math.max(0, ...c.items.map((i) => i.round));
  const journey = ["Intake", "Review", "Round 1", "Round 2", "Round 3+", "Build"];
  const journeyAt = c.stage === "graduated" ? 5 : c.stage === "onboarding" ? (docsDone === DOCS.length ? 1 : 0) : Math.min(4, round + 1);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20">
      <header className="no-print flex items-center justify-between py-6">
        <Link href="/"><Logo size={30} /></Link>
        <div className="flex items-center gap-3 text-[14px]">
          <span className="hidden text-[color:var(--color-ink-soft)] sm:inline">{c.name}</span>
          <button className="btn btn-ghost py-2" onClick={signOut}>Sign out</button>
        </div>
      </header>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="label">Welcome back</div>
          <h1 className="display fluid-h2 mt-2">Hi, <span className="display-italic shimmer">{first}</span>.</h1>
          <p className="mt-2 text-[15px] text-[color:var(--color-ink-soft)]">Goal: {c.goal}</p>
        </div>
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { key: "overview", label: "Overview" },
            { key: "disputes", label: "Disputes" },
            { key: "documents", label: "Documents", badge: DOCS.length - docsDone || undefined },
            { key: "letters", label: "Letters", badge: lettersOf(c).filter((l) => l.shared && !l.clientMailed).length || undefined },
            { key: "billing", label: "Billing", badge: c.invoices.filter((i) => i.status === "due").length || undefined },
            { key: "messages", label: "Messages" },
            { key: "learn", label: "Improve my credit" },
          ]}
        />
      </div>

      {/* Journey: seven-steps style progress */}
      <div className="card mt-8 p-5">
        <div className="flex items-center gap-2">
          {journey.map((j, i) => (
            <div key={j} className="flex flex-1 flex-col items-center gap-2">
              <div className="relative flex w-full items-center">
                <div className={`h-1.5 w-full rounded-full ${i <= journeyAt ? "bg-gradient-to-r from-[color:var(--color-terracotta)] to-[color:var(--color-mustard)]" : "bg-[color:var(--color-line-strong)]"}`} />
                {i === journeyAt && <span className="absolute right-0 h-3.5 w-3.5 translate-x-1/2 rounded-full bg-[color:var(--color-terracotta)] breathe ring-4 ring-[color:var(--color-terracotta-soft)]" />}
              </div>
              <span className={`text-[11px] sm:text-[12px] ${i <= journeyAt ? "text-[color:var(--color-ink)] font-medium" : "text-[color:var(--color-ink-mute)]"}`}>{j}</span>
            </div>
          ))}
        </div>
      </div>

      {tab === "overview" && (
        <div className="mt-6 grid gap-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Kpi label="Average score" value={avgScore(c)} sub="Across all 3 bureaus" />
            <Kpi label="Points gained" value={gain >= 0 ? `+${gain}` : gain} sub={`Since ${c.history[0]?.label}`} accent="var(--color-sage-soft)" />
            <Kpi label="Items deleted" value={deleted} sub="Bureau removals" accent="var(--color-sage-soft)" />
            <Kpi label="In dispute" value={inDispute} sub="Awaiting bureau results" accent="var(--color-mustard-soft)" />
          </div>
          <ImprovePlan client={c} compact onOpenDocs={() => setTab("documents")} onSeeAll={() => setTab("learn")} />
          <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <Section title="Your scores">
              <div className="grid grid-cols-3 gap-2">
                {BUREAU_KEYS.map((k) => (
                  <ScoreGauge key={k} score={c.scores[k]} size={120} stroke={9} label={BUREAUS[k].name} />
                ))}
              </div>
              <p className="mt-4 text-[12px] text-[color:var(--color-ink-mute)]">Pulled from your credit monitoring service. Keep it active so Toni can track your progress.</p>
            </Section>
            <Section title="Score history">
              <ScoreChart history={c.history} />
            </Section>
          </div>
          <Section title="Latest from Toni" action={<button className="text-[13px] text-[color:var(--color-terracotta-deep)]" onClick={() => setTab("messages")}>Open messages →</button>}>
            {c.messages.filter((m) => m.from === "team").slice(-1).map((m) => (
              <p key={m.id} className="display text-[19px] leading-snug">&ldquo;{m.body}&rdquo;</p>
            ))}
            {!c.messages.some((m) => m.from === "team") && <p className="text-[14px] text-[color:var(--color-ink-mute)]">Toni will post updates here.</p>}
          </Section>
        </div>
      )}

      {tab === "disputes" && (
        <Section title="Disputed items" className="mt-6">
          {c.items.length === 0 ? (
            <p className="py-6 text-[14px] text-[color:var(--color-ink-mute)]">Your review is in progress. Items will appear here once disputes go out.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[14px]">
                <thead>
                  <tr className="label">
                    <th className="pb-3 font-normal">Account</th>
                    <th className="pb-3 font-normal">Type</th>
                    <th className="pb-3 font-normal">Round</th>
                    {BUREAU_KEYS.map((k) => <th key={k} className="pb-3 font-normal">{BUREAUS[k].name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {c.items.map((it) => (
                    <tr key={it.id} className="border-t border-[color:var(--color-line)]">
                      <td className="py-4"><div className="font-medium">{it.creditor}</div><div className="text-[12px] text-[color:var(--color-ink-mute)]">{it.account}</div></td>
                      <td className="py-4 text-[color:var(--color-ink-soft)]">{it.type}</td>
                      <td className="py-4 tabular">{it.round}</td>
                      {BUREAU_KEYS.map((k) => <td key={k} className="py-4"><StatusPill status={it.status[k]} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-5 text-[12px] text-[color:var(--color-ink-mute)]">Bureaus typically take 30–45 days to investigate each round. Results vary and are not guaranteed.</p>
        </Section>
      )}

      {tab === "documents" && <PortalDocs c={c} live={live} setLive={setLive} />}

      {tab === "billing" && <PortalBilling c={c} live={live} />}

      {tab === "letters" && <PortalLetters c={c} />}

      {tab === "messages" && (
        <Section title="Messages with Toni" className="mt-6">
          <Thread
            me="client"
            messages={c.messages}
            onSend={(body) => updateClient(c.id, (x) => ({ messages: [...x.messages, { id: newId(), from: "client", body, at: new Date().toISOString() }] }))}
          />
        </Section>
      )}

      {tab === "learn" && (
        <>
        <div className="mt-6"><ImprovePlan client={c} onOpenDocs={() => setTab("documents")} /></div>
        <PortalLessons c={c} />
        <div className="relative mt-6 overflow-hidden rounded-[28px] bg-[color:var(--color-ink)] p-7 text-white shadow-fluid-strong sm:p-9">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[color:var(--color-terracotta)] opacity-40 blur-3xl breathe" />
          <div className="label relative !text-white/50">Start here</div>
          <h2 className="display relative mt-2 text-[28px] leading-tight">How your portal works</h2>
          <div className="relative mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["01", "Upload your documents", "Photo ID, one bill for proof of address, and your monitoring login status. Find them in the Documents tab."],
              ["02", "Watch your disputes", "The Disputes tab shows every item at each bureau: In dispute, Deleted, Updated or Verified."],
              ["03", "Track your scores", "Your dashboard charts all 3 scores over time, so you can see every point you gain."],
              ["04", "Message Toni anytime", "Questions, or a letter came in the mail? Send it in Messages and Toni will reply right here."],
            ].map(([n, t, d]) => (
              <div key={n} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <div className="display text-2xl text-[color:var(--color-mustard)]">{n}</div>
                <h3 className="mt-2 text-[15px] font-medium">{t}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-white/65">{d}</p>
              </div>
            ))}
          </div>
          <p className="relative mt-5 text-[12.5px] text-white/55">Bureaus generally take 30 to 45 days per round, so don&apos;t worry if nothing changes in the first few weeks.</p>
        </div>
        <h2 className="display mb-1 mt-10 text-2xl">Credit tips</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            ["Keep utilization under 30%", "Use less than 30% of each card's limit, and under 10% is even better. It's one of the fastest levers you control."],
            ["Never miss a payment", "Payment history is the biggest factor in your score. Set up autopay for at least the minimum."],
            ["Keep old accounts open", "Older accounts lengthen your history. Closing them can raise utilization and lower your average age."],
            ["Limit new applications", "Every hard inquiry can cost a few points. Apply only when you need to."],
            ["Keep monitoring active", "Toni uses your monitoring service to track every bureau response. Don't let it lapse during your program."],
            ["Read every letter", "If a bureau or creditor mails you something, snap a photo and send it to Toni in Messages."],
          ].map(([t, d], i) => (
            <div key={t} className="card p-6">
              <div className="display text-3xl text-[color:var(--color-terracotta)]">{String(i + 1).padStart(2, "0")}</div>
              <h3 className="display mt-3 text-lg">{t}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--color-ink-soft)]">{d}</p>
            </div>
          ))}
        </div>
        </>
      )}

      <p className="mt-12 text-center text-[12px] text-[color:var(--color-ink-mute)]">
        {BRAND.name} · {BRAND.phone} · {BRAND.email}
      </p>
    </div>
  );
}

const kb = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

function PortalDocs({ c, live, setLive }: { c: Client; live: Live; setLive: (l: Live) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const docsDone = DOCS.filter((d) => c.docs[d.key]).length;

  const upload = async (key: string, file?: File) => {
    if (!file) return;
    setErr("");
    if (!live) return updateClient(c.id, (x) => ({ docs: { ...x.docs, [key]: true } }));
    setBusy(key);
    try {
      const f = await uploadFile("portal", file, key);
      setLive({ ...live, files: [f, ...live.files] });
      absorbClients([{ ...c, docs: key === "other" ? c.docs : { ...c.docs, [key]: true } }]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed. Try again.");
    }
    setBusy(null);
  };

  return (
    <Section title="Your documents" className="mt-6" action={<span className="text-[13px] text-[color:var(--color-ink-soft)]">{docsDone} of {DOCS.length} complete</span>}>
      <div className="grid gap-3">
        {DOCS.map((d) => {
          const done = !!c.docs[d.key];
          const mine = live?.files.filter((f) => f.doc_key === d.key) ?? [];
          return (
            <div key={d.key} className="rounded-2xl border border-[color:var(--color-line)] bg-[color:var(--color-paper-soft)]/60 px-5 py-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[13px] ${done ? "bg-[color:var(--color-sage-soft)] text-[#17675c]" : "bg-[color:var(--color-terracotta-soft)] text-[color:var(--color-terracotta-deep)]"}`}>{done ? "✓" : "!"}</span>
                  <span className="text-[15px]">{d.label}</span>
                </div>
                {d.key === "report" ? (
                  done ? <span className="text-[13px] text-[#17675c]">Confirmed</span> : <button className="btn btn-ghost py-2 text-[13px]" onClick={() => updateClient(c.id, (x) => ({ docs: { ...x.docs, report: true } }))}>Mark done</button>
                ) : (
                  <label className={`btn ${done ? "btn-ghost" : "btn-ink"} cursor-pointer py-2 text-[13px] ${busy === d.key ? "opacity-60" : ""}`}>
                    {busy === d.key ? "Uploading…" : done ? "Add another" : "Upload"}
                    <input type="file" accept={FILE_ACCEPT} className="hidden" disabled={!!busy} onChange={(e) => upload(d.key, e.target.files?.[0])} />
                  </label>
                )}
              </div>
              {mine.length > 0 && (
                <div className="mt-2 grid gap-1 pl-10">
                  {mine.map((f) => (
                    <button key={f.id} onClick={() => openFile("portal", f.id)} className="text-left text-[13px] text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-terracotta-deep)]">🔒 {f.file_name} <span className="text-[11px] text-[color:var(--color-ink-mute)]">· {kb(f.size)} · {fmtDate(f.created_at.slice(0, 10))}</span></button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {live && (
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-dashed border-[color:var(--color-line-strong)] px-5 py-4 text-[14px] transition hover:bg-white/50">
            <span>{busy === "other" ? "Uploading…" : "Got a letter from a bureau or creditor? Upload it here."}</span>
            <span className="text-[color:var(--color-terracotta)]">＋</span>
            <input type="file" accept={FILE_ACCEPT} className="hidden" disabled={!!busy} onChange={(e) => upload("other", e.target.files?.[0])} />
          </label>
        )}
      </div>
      {err && <p className="mt-3 text-[13px] text-[color:var(--color-terracotta-deep)]">{err}</p>}
      <p className="mt-5 text-[12px] text-[color:var(--color-ink-mute)]">
        {live
          ? "🔒 Your files go straight into a private, encrypted vault that only you and Toni's team can open. PDF or photo, up to 10 MB."
          : "Demo: uploads are marked as received but not stored. In the live portal, files go to a private, encrypted vault."}
      </p>
    </Section>
  );
}

function PortalBilling({ c, live }: { c: Client; live: Live }) {
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const flag = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("billing") : null;
  const due = c.invoices.filter((i) => i.status === "due");
  const go = async (body: object, key: string) => {
    setBusy(key);
    setErr("");
    const r = await fetch("/api/portal/billing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json();
    if (r.ok && j.url) window.location.href = j.url;
    else { setErr(j.error ?? "Couldn't open the payment page."); setBusy(""); }
  };

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <Section title="Invoices">
        {flag === "saved" && <p className="mb-4 rounded-xl bg-[color:var(--color-sage-soft)]/60 px-4 py-3 text-[13.5px]">✓ Card saved. You&apos;ll only be charged after each month&apos;s work is done.</p>}
        {c.invoices.length === 0 && <p className="py-6 text-center text-[14px] text-[color:var(--color-ink-mute)]">No invoices yet. You&apos;re billed only after each month of work is complete.</p>}
        <div className="grid gap-1">
          {[...c.invoices].reverse().map((inv) => (
            <div key={inv.id} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[14px]">
              <span className="flex-1">{inv.label}<span className="block text-[12px] text-[color:var(--color-ink-mute)]">{fmtDate(inv.date)}</span></span>
              <span className="tabular">{money(inv.amount)}</span>
              {inv.status === "paid" ? (
                <span className="pill bg-[color:var(--color-sage-soft)] text-[#17675c]">Paid</span>
              ) : live?.payments && inv.stripe ? (
                <button onClick={() => go({ action: "pay", invoiceId: inv.id }, inv.id)} className="btn btn-ink py-1.5 text-[13px]">{busy === inv.id ? "Opening…" : "Pay securely"}</button>
              ) : (
                <span className="pill bg-[color:var(--color-mustard-soft)] text-[#80601a]">Due</span>
              )}
            </div>
          ))}
        </div>
        {due.length > 0 && !live?.payments && <p className="mt-3 text-[12.5px] text-[color:var(--color-ink-mute)]">To pay, call or text Toni at {BRAND.phone}.</p>}
        {err && <p className="mt-3 text-[13px] text-[color:var(--color-terracotta-deep)]">{err}</p>}
      </Section>
      <Section title="Autopay">
        <p className="text-[14px] leading-relaxed text-[color:var(--color-ink-soft)]">Save a card and each month is charged automatically, only after that month&apos;s work is finished. You never pay in advance; that&apos;s the law for credit repair, and how Toni works.</p>
        {live?.payments ? (
          live.autopay ? (
            <p className="mt-4 rounded-xl bg-[color:var(--color-sage-soft)]/60 px-4 py-3 text-[14px]">✓ Autopay is on.</p>
          ) : (
            <button onClick={() => go({ action: "setup" }, "setup")} className="btn btn-ink mt-4 w-full py-3">{busy === "setup" ? "Opening Stripe…" : "Save a card for autopay"}</button>
          )
        ) : (
          <p className="mt-4 text-[13px] text-[color:var(--color-ink-mute)]">{live ? "Online payments are coming soon." : "Demo: in the live portal this opens Stripe's secure card page."}</p>
        )}
        <p className="mt-4 text-[11.5px] text-[color:var(--color-ink-mute)]">🔒 Payments are handled by Stripe. Your card number never touches this site.</p>
      </Section>
    </div>
  );
}

/* ─────────────── Credit Academy lessons picked for this client ─────────────── */

function PortalLessons({ c }: { c: Client }) {
  const picks = recommendLessons({ ...c, accounts: accountsOf(c) }, 6);
  const done = lessonsDone(c);
  const toggle = (slug: string, v: boolean) => clientAction(c.id, (x) => ({ ...x, habits: { ...(x.habits ?? {}), [lessonKey(slug)]: v } }));
  return (
    <Section title="Lessons picked for you" className="mt-6" action={<a href="/learn" target="_blank" className="text-[13px] text-[color:var(--color-terracotta-deep)]">All {LESSONS.length} lessons ↗</a>}>
      <p className="-mt-2 mb-4 text-[13.5px] text-[color:var(--color-ink-soft)]">Chosen from what&apos;s on your reports and your goal. {done ? `${done} finished so far.` : "A few minutes each."}</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {picks.map((l) => {
          const on = !!c.habits?.[lessonKey(l.slug)];
          return (
            <div key={l.slug} className={`flex flex-col rounded-2xl border p-4 ${on ? "border-[#2f9e8f]/40 bg-[rgba(47,158,143,0.08)]" : "border-[color:var(--color-line)] bg-white/60"}`}>
              <div className="label">{l.mins} min</div>
              <a href={`/learn/${l.slug}`} target="_blank" className="mt-1 text-[15px] font-medium leading-snug hover:underline">{l.title}</a>
              <p className="mt-1 flex-1 text-[13px] text-[color:var(--color-ink-soft)]">{l.summary}</p>
              <label className="mt-3 flex items-center gap-2 text-[12.5px] text-[color:var(--color-ink-mute)]">
                <input type="checkbox" checked={on} onChange={(e) => toggle(l.slug, e.target.checked)} /> {on ? "Finished" : "Mark as finished"}
              </label>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
