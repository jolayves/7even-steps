"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BRAND, BUREAUS, BUREAU_KEYS, type BureauKey } from "@/lib/brand";
import { AGENCIES, RESPONSE_DAYS, addDays, fmtDate, markMailed, newId, saveLetters, todayISO, updateLetter, useStore, type AgencyKey, type Client, type DisputeItem, type SavedLetter } from "@/lib/store";
import { composeLetter, typeOut } from "@/lib/writer";
import { LetterHistory } from "@/components/LetterHistory";
import { PageHead } from "@/components/PageHead";
import { HelpTip } from "@/components/crm";
import { AI_TEMPLATES, TONES, type Tone } from "@/lib/ai-templates";

type Group = "bureau" | "creditor" | "agency";
type T = {
  name: string;
  group: Group;
  round?: number;
  re: string;
  intro: (n: number, ctx: { creditor?: string }) => string;
  close: string;
};

const TEMPLATES = {
  r1: { group: "bureau", round: 1, name: "Round 1 · Dispute inaccurate items", re: "Dispute of inaccurate information",
    intro: (n) => `I am writing to dispute the following ${n === 1 ? "item" : `${n} items`} on my credit report. Under the Fair Credit Reporting Act, 15 U.S.C. § 1681i, I am requesting that you conduct a reasonable investigation and correct or delete any information that is inaccurate, incomplete or cannot be verified.`,
    close: "Please send me written results of your investigation and an updated copy of my credit report once it is complete." },
  r2: { group: "bureau", round: 2, name: "Round 2 · Method of verification", re: "Request for method of verification",
    intro: () => `I previously disputed the items below, and your response stated they were verified. Under 15 U.S.C. § 1681i(a)(7), I am requesting a description of the procedure used to determine their accuracy, including the name, address and phone number of anyone contacted.`,
    close: "If these items cannot be properly verified, please delete them and send me an updated copy of my credit report." },
  r3: { group: "bureau", round: 3, name: "Round 3 · Follow-up / no response", re: "Follow-up on unresolved dispute",
    intro: () => `This is a follow-up to my earlier disputes about the items below. More than ${RESPONSE_DAYS} days have passed, or the items remain unresolved. I am again asking you to investigate and to correct or remove any information that is inaccurate, incomplete or unverifiable.`,
    close: "Please respond in writing with the results and an updated copy of my credit report. I am keeping records of all correspondence." },
  info: { group: "bureau", name: "Personal information cleanup", re: "Personal information update",
    intro: () => `Please update my personal information so that only the details below appear on my file. Remove any other names, addresses or employers that do not belong to me.`,
    close: "Please send me an updated copy of my credit report reflecting these corrections." },
  validation: { group: "creditor", name: "Debt validation (to collector)", re: "Request for debt validation",
    intro: (_n, { creditor }) => `I am writing about the account listed below that ${creditor ?? "your company"} is reporting or attempting to collect. Under the Fair Debt Collection Practices Act, 15 U.S.C. § 1692g, I request validation of this debt, including the amount owed, the name of the original creditor, and proof that you are authorized to collect it.`,
    close: "Until this debt is validated, please cease collection activity and do not report it to any credit bureau as valid." },
  goodwill: { group: "creditor", name: "Goodwill adjustment (to creditor)", re: "Goodwill adjustment request",
    intro: (_n, { creditor }) => `I have valued my relationship with ${creditor ?? "your company"}, and I am writing to ask for a goodwill adjustment on the late payment(s) listed below. The late payment(s) happened during a difficult period, and my account has been in good standing since.`,
    close: "I would be grateful if you would consider removing the late payment notation from my credit reports as a gesture of goodwill. Thank you for your time and consideration." },
  agency: { group: "agency", name: "Secondary agency: opt-out & file request", re: "Opt-out, security freeze and file disclosure request",
    intro: () => `I am writing to request a copy of my consumer file, to opt out of any prescreened offers, and to place a security freeze on my file as permitted under the Fair Credit Reporting Act.`,
    close: "Please confirm in writing once the freeze and opt-out are in place, and send me a copy of my file." },
} satisfies Record<string, T>;
type TKey = keyof typeof TEMPLATES;
const GROUPS: { key: Group; label: string }[] = [
  { key: "bureau", label: "Credit bureaus" },
  { key: "creditor", label: "Creditors & collectors" },
  { key: "agency", label: "Secondary agencies" },
];

const isDemoCookie = () => typeof document !== "undefined" && document.cookie.includes("7s_demo=1");

/** The printed template letter as plain text, so it can be saved to the client's file. */
function templateText(T: T, items: DisputeItem[], c: Client, creditor?: string) {
  const parts = ["To whom it may concern,", T.intro(items.length, { creditor })];
  if (T.name.startsWith("Personal")) parts.push(`Correct name: ${c.name}\nCurrent address: ${c.address || "________________"}`);
  else if (items.length)
    parts.push(items.map((i, n) => `${n + 1}. ${i.creditor}, account ${i.account} (${i.type.toLowerCase()})${T.group === "bureau" ? `\nReason: ${i.reason}.` : ""}`).join("\n"));
  parts.push(T.close, "I have enclosed a copy of my photo ID and proof of address.");
  return parts.join("\n\n");
}

export default function LettersPage() {
  return <Suspense><Letters /></Suspense>;
}

function Letters() {
  const clients = useStore((s) => s.clients);
  const params = useSearchParams();
  const [clientId, setClientId] = useState(params.get("client") ?? clients[0]?.id ?? "");
  const initialB = params.get("bureau") as BureauKey | null;
  const [bureaus, setBureaus] = useState<BureauKey[]>(initialB ? [initialB] : ["EQ"]);
  const [tpl, setTpl] = useState<TKey>((params.get("tpl") as TKey) in TEMPLATES ? (params.get("tpl") as TKey) : "r1");
  const [agency, setAgency] = useState<AgencyKey>("lexis");
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState("");
  const initialMode = params.get("mode");
  const [mode, setMode] = useState<"templates" | "ai" | "history">(initialMode === "ai" || initialMode === "history" ? initialMode : "templates");
  const [draftSource, setDraftSource] = useState<"ai" | "writer">("ai");
  const [share, setShare] = useState(true);
  const [saved, setSaved] = useState<Record<string, string>>({}); // letter key → saved letter id
  const [aiKey, setAiKey] = useState(AI_TEMPLATES[0].key);
  const [tone, setTone] = useState<Tone>("Professional");
  const [notes, setNotes] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiErr, setAiErr] = useState("");
  const ai = mode === "ai";
  const aiT = AI_TEMPLATES.find((x) => x.key === aiKey)!;
  const c = clients.find((x) => x.id === clientId);
  const T: T = ai
    ? { name: aiT.name, group: aiT.group, round: aiT.round, re: aiT.name, intro: () => "", close: "" }
    : TEMPLATES[tpl];
  const kind = ai ? ({ mov: "r2", goodwill: "goodwill", validation: "validation" } as Record<string, string>)[aiKey] ?? aiKey : tpl;

  // Items relevant to this letter type
  const eligible = useMemo(() => {
    if (!c) return [];
    if (kind === "r2") return c.items.filter((i) => bureaus.some((b) => i.status[b] === "verified"));
    if (kind === "goodwill") return c.items.filter((i) => i.type === "Late payment");
    if (kind === "inquiry") return c.items.filter((i) => i.type === "Hard inquiry");
    if (T.group === "creditor") return c.items.filter((i) => i.type === "Collection" || i.type === "Charge-off");
    return c.items.filter((i) => bureaus.some((b) => i.status[b] !== "deleted"));
  }, [c, kind, bureaus, T.group]);
  const checked = eligible.filter((i) => picked[i.id] ?? true);
  // AI creditor letters go to one creditor at a time
  const chosen = ai && T.group === "creditor" ? checked.slice(0, 1) : checked;

  const generate = async () => {
    if (!c) return;
    setBusy(true); setAiErr(""); setDraft(""); setSaved({});
    const payload = {
      template: aiKey, tone, notes,
      recipient: T.group === "bureau" ? bureaus.map((b) => BUREAUS[b].name).join(", ") : chosen[0]?.creditor ?? "Creditor",
      client: { name: c.name, goal: c.goal },
      items: chosen.map((i) => ({ creditor: i.creditor, account: i.account, type: i.type, balance: i.balance, reason: i.reason, round: i.round })),
    };
    const builtIn = async () => { setDraftSource("writer"); await typeOut(composeLetter(payload), setDraft); };
    try {
      const res = await fetch("/api/letters/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      // Demo sessions and accounts without an AI key use the built-in writer instead.
      if (res.status === 403 || res.status === 503) { await builtIn(); return; }
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        setAiErr(j.error ?? "Couldn't reach the AI writer.");
        return;
      }
      setDraftSource("ai");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        setDraft(text);
      }
    } catch {
      await builtIn();
    } finally {
      setBusy(false);
    }
  };

  const toggleBureau = (b: BureauKey) =>
    setBureaus((cur) => (cur.includes(b) ? (cur.length > 1 ? cur.filter((x) => x !== b) : cur) : [...cur, b].sort((x, y) => BUREAU_KEYS.indexOf(x) - BUREAU_KEYS.indexOf(y))));

  const canMail = T.group === "bureau" && T.round && chosen.length > 0;
  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 5000); };

  /** Snapshot each letter on screen into SavedLetter records. */
  const snapshot = (mailed?: string): SavedLetter[] =>
    !c ? [] : letters.map((l) => ({
      id: newId(), date: todayISO(), title: T.name, re: T.re, to: l.to,
      recipient: l.creditor ?? (T.group === "bureau" ? BUREAUS[l.key as BureauKey].name : l.to[0]),
      bureau: T.group === "bureau" ? (l.key as BureauKey) : undefined,
      round: T.round, body: ai ? draft : templateText(T, l.items, c, l.creditor),
      items: l.items.map((i) => ({ id: i.id, creditor: i.creditor, account: i.account, type: i.type })),
      source: ai ? draftSource : "template", mailed, shared: share,
    }));

  const saveToFile = () => {
    if (!c) return;
    const snap = snapshot();
    const fresh = snap.filter((s, n) => !saved[letters[n].key]);
    snap.forEach((s, n) => { const id = saved[letters[n].key]; if (id) updateLetter(c.id, id, { body: s.body, shared: share }); });
    if (fresh.length) saveLetters(c.id, fresh, `${fresh.length} letter${fresh.length === 1 ? "" : "s"} saved to file: ${T.name}`);
    setSaved({ ...saved, ...Object.fromEntries(snap.map((s, n) => [letters[n].key, saved[letters[n].key] ?? s.id])) });
    flash(`Saved to ${c.name.split(" ")[0]}'s file${share ? " and shared in their portal" : ""}.`);
  };

  const mail = () => {
    if (!c || !canMail) return;
    const today = todayISO();
    const snap = snapshot(today);
    const fresh = snap.filter((s, n) => !saved[letters[n].key]);
    snap.forEach((s, n) => { const id = saved[letters[n].key]; if (id) updateLetter(c.id, id, { body: s.body, mailed: today, shared: share }); });
    if (fresh.length) saveLetters(c.id, fresh);
    setSaved({});
    markMailed(c.id, bureaus, chosen.map((i) => i.id), T.round!, T.name.split(" · ")[0]);
    flash(`Marked mailed and saved to the file. Response due ${fmtDate(addDays(today, RESPONSE_DAYS))}.`);
  };

  // One letter per recipient
  const letters: { key: string; to: string[]; creditor?: string; items: DisputeItem[] }[] = !c
    ? []
    : T.group === "bureau"
    ? bureaus.map((b) => ({ key: b, to: [...BUREAUS[b].address], items: kind === "r2" ? chosen.filter((i) => i.status[b] === "verified") : chosen.filter((i) => i.status[b] !== "deleted") }))
    : T.group === "agency"
    ? [{ key: agency, to: [AGENCIES.find((a) => a.key === agency)!.name, "[Verify current mailing address on the agency's website]"], items: [] }]
    : chosen.map((i) => ({ key: i.id, to: [i.creditor, "[Creditor mailing address]"], creditor: i.creditor, items: [i] }));

  return (
    <>
      <div className="no-print">
        <PageHead
          eyebrow="Generate · print · track"
          title={<span className="flex items-center">Letters<HelpTip>Pick a client and a letter, then print. When you mail bureau letters, press &ldquo;Mark as mailed&rdquo;. That starts each bureau&apos;s 30-day clock and creates a follow-up task automatically.</HelpTip></span>}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-[350px_1fr]">
        <div className="no-print grid content-start gap-5">
          <div className="card-elev grid gap-4 p-5">
            <label className="grid gap-1.5"><span className="label">Client</span>
              <select className="input" value={clientId} onChange={(e) => { setClientId(e.target.value); setPicked({}); }}>
                {clients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>

            <div className="grid grid-cols-3 gap-1 rounded-full bg-[color:var(--color-paper)] p-1">
              {(["templates", "ai", "history"] as const).map((m) => (
                <button key={m} onClick={() => { setMode(m); setPicked({}); setSaved({}); }} className={`rounded-full py-2 text-[13px] font-medium transition ${mode === m ? "bg-white shadow-[var(--shadow-warm-sm)]" : "text-[color:var(--color-ink-mute)]"}`}>
                  {m === "ai" ? "✦ AI writer" : m === "history" ? "History" : "Templates"}
                </button>
              ))}
            </div>

            {mode === "history" ? (
              <p className="text-[13px] leading-relaxed text-[color:var(--color-ink-soft)]">Every letter saved for every client: what was sent, to whom, when, and whether the client can see it in their portal. Click a letter to read or reprint it.</p>
            ) : ai ? (
              <div className="grid gap-4">
                <div className="grid gap-1.5">
                  <span className="label flex items-center">AI template<HelpTip>Pick the situation. The AI writes a custom letter from the client&apos;s items, your notes and the tone you choose. You can edit the draft before printing.</HelpTip></span>
                  <div className="grid gap-1">
                    {AI_TEMPLATES.map((x) => (
                      <button key={x.key} onClick={() => { setAiKey(x.key); setPicked({}); }} className={`rounded-xl border px-3.5 py-2.5 text-left transition ${aiKey === x.key ? "border-[color:var(--color-ink)] bg-[color:var(--color-ink)] text-white" : "border-[color:var(--color-line-strong)] bg-white/60 hover:bg-white"}`}>
                        <span className="flex items-center justify-between text-[13px] font-medium">{x.name}<span className={`text-[10.5px] font-normal ${aiKey === x.key ? "text-white/55" : "text-[color:var(--color-ink-mute)]"}`}>{x.group === "bureau" ? "Bureaus" : "Creditor"}</span></span>
                        <span className={`mt-0.5 block text-[11.5px] ${aiKey === x.key ? "text-white/65" : "text-[color:var(--color-ink-mute)]"}`}>{x.blurb}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-1.5">
                  <span className="label">Tone</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TONES.map((x) => <button key={x} onClick={() => setTone(x)} className="chip-fluid px-2 text-center" aria-pressed={tone === x}>{x}</button>)}
                  </div>
                </div>
                <label className="grid gap-1.5">
                  <span className="label">Notes for the AI</span>
                  <textarea className="input min-h-[96px] text-[13px] leading-relaxed" maxLength={1500} value={notes} onChange={(e) => setNotes(e.target.value)}
                    placeholder="Facts only, e.g. “Client paid Capital One in full in March 2025, but it still shows a $640 balance.”" />
                  <span className="text-[11px] text-[color:var(--color-ink-mute)]">Never include a full SSN or account number. The AI fills in only what you give it.</span>
                </label>
              </div>
            ) : (
            <div className="grid gap-1.5"><span className="label">Letter</span>
              {GROUPS.map((g) => (
                <div key={g.key} className="mt-1">
                  <div className="mb-1 text-[11px] font-medium text-[color:var(--color-ink-mute)]">{g.label}</div>
                  <div className="grid gap-1">
                    {(Object.keys(TEMPLATES) as TKey[]).filter((k) => TEMPLATES[k].group === g.key).map((k) => (
                      <button key={k} onClick={() => { setTpl(k); setPicked({}); }} className={`rounded-xl border px-3.5 py-2.5 text-left text-[13px] transition ${tpl === k ? "border-[color:var(--color-ink)] bg-[color:var(--color-ink)] text-white" : "border-[color:var(--color-line-strong)] bg-white/60 hover:bg-white"}`}>{TEMPLATES[k].name}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            )}

            {mode !== "history" && T.group === "bureau" && (
              <div className="grid gap-1.5">
                <span className="label flex items-center">Bureaus<HelpTip>Select one, two or all three. You get one letter per bureau, ready to print as a batch.</HelpTip></span>
                <div className="grid grid-cols-3 gap-1.5">
                  {BUREAU_KEYS.map((k) => <button key={k} onClick={() => toggleBureau(k)} className="chip-fluid px-2 text-center" aria-pressed={bureaus.includes(k)}>{BUREAUS[k].name}</button>)}
                </div>
                <button className="text-left text-[12px] text-[color:var(--color-terracotta-deep)]" onClick={() => setBureaus([...BUREAU_KEYS])}>Select all 3 →</button>
              </div>
            )}
            {mode !== "history" && T.group === "agency" && (
              <label className="grid gap-1.5"><span className="label">Agency</span>
                <select className="input" value={agency} onChange={(e) => setAgency(e.target.value as AgencyKey)}>
                  {AGENCIES.map((a) => <option key={a.key} value={a.key}>{a.name}</option>)}
                </select>
              </label>
            )}
          </div>

          {mode !== "history" && T.group !== "agency" && (ai || tpl !== "info") && (
            <div className="card-elev p-5">
              <div className="label mb-3">{ai && T.group === "creditor" ? "Account (one per creditor letter)" : "Items to include"}</div>
              {eligible.length === 0 && <p className="text-[13px] text-[color:var(--color-ink-mute)]">No matching items for this letter.</p>}
              {eligible.map((i) => (
                <label key={i.id} className="row-hover flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 text-[13px]">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#2b59c3]" checked={ai && T.group === "creditor" ? chosen[0]?.id === i.id : picked[i.id] ?? true}
                    onChange={(e) => setPicked(ai && T.group === "creditor" ? Object.fromEntries(eligible.map((x) => [x.id, x.id === i.id])) : { ...picked, [i.id]: e.target.checked })} />
                  <span><span className="font-medium">{i.creditor}</span> <span className="text-[color:var(--color-ink-mute)]">· {i.type} · R{i.round}</span></span>
                </label>
              ))}
            </div>
          )}

          {mode !== "history" && <div className="grid gap-2">
            {ai && (
              <button className="btn btn-gold py-3 disabled:opacity-50" onClick={generate} disabled={busy || !c || (aiKey !== "custom" && chosen.length === 0)}>
                {busy ? <span className="breathe">✦ Writing…</span> : draft ? "✦ Rewrite with AI" : "✦ Write with AI"}
              </button>
            )}
            {aiErr && <div role="alert" className="rounded-2xl bg-[rgba(194,57,77,0.08)] px-4 py-3 text-[13px] text-[#b13245]">{aiErr}</div>}
            <button className="btn btn-ink py-3" onClick={() => window.print()} disabled={!c || (ai && !draft)}>🖨 Print {letters.length > 1 ? `${letters.length} letters` : "letter"} / save PDF</button>
            <button className="btn btn-ghost py-3 disabled:opacity-40" onClick={saveToFile} disabled={!c || !letters.length || (ai && !draft)}>
              {letters.some((l) => saved[l.key]) ? "↻ Update saved copy" : "＋ Save to client file"}
            </button>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl bg-white/60 px-3.5 py-2.5 text-[13px] text-[color:var(--color-ink-soft)]">
              <input type="checkbox" className="h-4 w-4 accent-[#2b59c3]" checked={share} onChange={(e) => setShare(e.target.checked)} />
              <span>Show in {c?.name.split(" ")[0] ?? "the client"}&apos;s portal <span className="text-[color:var(--color-ink-mute)]">(read, print, confirm mailing)</span></span>
            </label>
            {T.group === "bureau" && T.round && (
              <button className="btn btn-terra py-3 disabled:opacity-40" onClick={mail} disabled={!canMail || (ai && !draft)}>✓ Mark as mailed · start 30-day clock</button>
            )}
            {toast && (
              <div className="rounded-2xl bg-[color:var(--color-sage-soft)] px-4 py-3 text-[13px] text-[#17675c]">
                {toast} <Link href={`/crm/clients/${clientId}?tab=letters`} className="underline">View letters</Link>
              </div>
            )}
          </div>}
          {mode !== "history" && <p className="text-[12px] leading-relaxed text-[color:var(--color-ink-mute)]">The client signs and mails each letter with a copy of their ID and proof of address. These templates are a starting point, so review the wording before you send.</p>}
        </div>

        <div className="grid content-start gap-6">
          {mode === "history" && <div className="no-print"><LetterHistory /></div>}
          {ai && (
            <div className="no-print card-elev p-5">
              <div className="flex items-center justify-between">
                <span className="label flex items-center gap-2"><span className="text-[color:var(--color-mustard)]">✦</span> {draft && draftSource === "writer" ? "Built-in writer draft" : "AI draft"} {draft && !busy && "· edit freely"}</span>
                {draft && !busy && <button className="text-[12px] text-[color:var(--color-ink-mute)] hover:text-[color:var(--color-ink)]" onClick={() => setDraft("")}>Clear</button>}
              </div>
              {draft || busy ? (
                <textarea className="input mt-3 min-h-[260px] font-[Georgia,serif] text-[14px] leading-[1.7]" value={draft} onChange={(e) => setDraft(e.target.value)} readOnly={busy} />
              ) : (
                <div className="mt-3 rounded-2xl border border-dashed border-[color:var(--color-line-strong)] px-6 py-10 text-center">
                  <div className="text-2xl text-[color:var(--color-mustard)]">✦</div>
                  <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-[color:var(--color-ink-soft)]">Pick an AI template, add any facts in the notes, then press <b>Write with AI</b>. The draft appears here and in the printable letters below.</p>
                </div>
              )}
              {draft && draftSource === "writer" && !busy && (
                <p className="mt-3 rounded-xl bg-[color:var(--color-paper)] px-3 py-2 text-[12px] text-[color:var(--color-ink-soft)]">Written by the built-in writer from your template, tone, notes and items{isDemoCookie() ? ", because AI writing is off in demo mode" : ", because AI writing isn't connected yet"}. It costs nothing and you can edit every word.</p>
              )}
              <p className="mt-3 text-[11.5px] text-[color:var(--color-ink-mute)]">AI drafts can make mistakes. Read every letter and check the facts before it&apos;s mailed. Text in [brackets] needs to be filled in.</p>
            </div>
          )}
          {mode === "history" ? null : c ? (ai && !draft ? null : letters.map((l, n) => <Letter key={l.key} c={c} T={T} to={l.to} items={l.items} creditor={l.creditor} body={ai ? draft : undefined} last={n === letters.length - 1} />)) : <div className="card p-10 text-center">Add a client first.</div>}
          {mode !== "history" && c && letters.length === 0 && <div className="card p-10 text-center text-[color:var(--color-ink-mute)]">Select at least one item.</div>}
        </div>
      </div>
    </>
  );
}

function Letter({ c, T, to, items, creditor, body, last }: { c: Client; T: T; to: string[]; items: DisputeItem[]; creditor?: string; body?: string; last: boolean }) {
  const today = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const [street, ...rest] = (c.address || "Street address, City, ST ZIP").split(", ");
  return (
    <article className={`mx-auto w-full max-w-[720px] rounded-[24px] border border-[color:var(--color-line)] bg-white px-10 py-12 font-[Georgia,serif] text-[14.5px] leading-[1.7] text-[#0b1b3a] shadow-fluid-strong print:max-w-none print:rounded-none print:border-0 print:shadow-none sm:px-14 ${last ? "" : "print:break-after-page"}`}>
      <div className="text-[13.5px]">
        <div className="font-semibold">{c.name}</div>
        <div>{street}</div>
        <div>{rest.join(", ")}</div>
        <div className="mt-2">Date of birth: ____________ &nbsp; SSN (last 4): ________</div>
      </div>
      <div className="mt-6">{today}</div>
      <div className="mt-6">{to.map((l) => <div key={l} className={l.startsWith("[") ? "text-[#8693ad]" : ""}>{l}</div>)}</div>
      <div className="mt-6 font-semibold">Re: {T.re}</div>
      {body !== undefined ? (
        <div className="mt-5 grid gap-4">
          {body.split(/\n\s*\n/).map((para, n) => (
            <p key={n} className="whitespace-pre-line">
              {para.split(/(\[[^\]]+\])/).map((s, k) => (s.startsWith("[") ? <span key={k} className="rounded bg-[#fff4d6] px-1 text-[#80601a] print:bg-transparent">{s}</span> : s))}
            </p>
          ))}
        </div>
      ) : (<>
      <p className="mt-5">To whom it may concern,</p>
      <p className="mt-4">{T.intro(items.length, { creditor })}</p>

      {T.name.startsWith("Personal") ? (
        <div className="mt-4 rounded border border-[#dde3ee] p-4">
          <div>Correct name: {c.name}</div>
          <div>Current address: {c.address || "________________"}</div>
        </div>
      ) : items.length > 0 ? (
        <ol className="mt-4 list-decimal space-y-3 pl-6">
          {items.map((i) => (
            <li key={i.id}>
              <span className="font-semibold">{i.creditor}</span>, account {i.account} ({i.type.toLowerCase()})
              {T.group === "bureau" && <><br /><span className="text-[#4b5a78]">Reason: {i.reason}.</span></>}
            </li>
          ))}
        </ol>
      ) : null}

      <p className="mt-5">{T.close}</p>
      <p className="mt-5">I have enclosed a copy of my photo ID and proof of address.</p>
      </>)}
      <p className="mt-8">Sincerely,</p>
      <div className="mt-10 w-60 border-t border-[#0b1b3a] pt-1 text-[13px]">{c.name}</div>
      <div className="mt-10 text-[11px] text-[#8693ad] print:hidden">Prepared with {BRAND.name}</div>
    </article>
  );
}
