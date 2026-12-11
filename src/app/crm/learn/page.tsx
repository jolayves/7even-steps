"use client";

import { useState } from "react";
import Link from "next/link";
import { setState, useStore } from "@/lib/store";
import { PageHead } from "@/components/PageHead";
import { LESSONS, TOPICS, lessonKey } from "@/lib/education";

type Lesson = { id: string; title: string; mins: number; summary: string; steps: string[]; href?: string; cta?: string };
type Track = { key: string; title: string; blurb: string; icon: string; lessons: Lesson[] };

const TRACKS: Track[] = [
  {
    key: "start", title: "Getting started", icon: "✦", blurb: "Set up and learn your way around in 10 minutes.",
    lessons: [
      { id: "tour", title: "Take the guided tour", mins: 1, summary: "A spotlight walkthrough of the dashboard, tracker, letters and automations.", steps: ["Click “Start the tour” below (or “Take the tour” in the sidebar).", "Read each highlighted area, then press Next.", "Replay it anytime from the sidebar or with ⌘K → “tour”."], cta: "Start the tour" },
      { id: "first-client", title: "Add your first client", mins: 2, summary: "Create a client file with their goal and starting scores.", steps: ["Go to Clients → “+ New client”.", "Enter name, email, phone, mailing address and their goal.", "Add their starting Equifax, Experian and TransUnion scores from the monitoring report.", "Press Create. You land on their client page, ready for items."], href: "/crm/clients?new=1", cta: "Add a client" },
      { id: "convert", title: "Turn a lead into a client", mins: 2, summary: "Website, check-up and Facebook/Instagram ad leads all land in Leads.", steps: ["Open Leads. New leads show a ⏱ timer: reach out within 5 minutes when you can.", "Start with Hot leads. Hover the Hot badge to see why they scored high.", "Press Call, Text (only shown when they agreed to texts) or Email. The lead moves to Contacted automatically.", "Booked a consult? Press “Consult booked”. When they sign up, press “Convert to client”: their goal, issues and campaign carry over, and the welcome message goes out."], href: "/crm/leads", cta: "Open Leads" },
    ],
  },
  {
    key: "daily", title: "Your daily workflow", icon: "☀", blurb: "The 15-minute routine that keeps every client moving.",
    lessons: [
      { id: "actions", title: "Work the Action Center", mins: 2, summary: "Your to-do list writes itself, most urgent first.", steps: ["Open the Dashboard each morning.", "Handle red Urgent cards first: late bureau responses and unanswered client messages.", "Press the button on each card. It takes you exactly where you need to be.", "Not today? Hover a card and press Snooze to hide it until tomorrow."], href: "/crm", cta: "Open Dashboard" },
      { id: "cmdk", title: "Move fast with ⌘K", mins: 1, summary: "Jump to any client, page or action without clicking around.", steps: ["Press ⌘K (Mac) or Ctrl+K (Windows) anywhere in the CRM.", "Type part of a name, like “marc”, or an action, like “letters”.", "Use ↑ ↓ and Enter to open it."] },
      { id: "messages", title: "Reply to clients", mins: 1, summary: "Clients message you from their portal. Replies show up there instantly.", steps: ["A client waiting on you appears in the Action Center.", "Open their client page → Messages tab.", "Type your reply and press Send. They see it next time they open the portal."] },
    ],
  },
  {
    key: "disputes", title: "Running disputes", icon: "✉", blurb: "From credit report to deletion, round by round.",
    lessons: [
      { id: "import", title: "Import negative items in seconds", mins: 2, summary: "Paste rows from the monitoring report and the CRM figures out the rest.", steps: ["Open the client → Disputes tab → “Quick import”.", "Paste one item per line, e.g. “Midland Credit, collection, acct 4821, $1,240”.", "Check the preview. The type, last 4 digits and balance are detected automatically.", "Press Add. Every item starts as Negative at all 3 bureaus."] },
      { id: "round1", title: "Send round 1 & start the clock", mins: 3, summary: "Batch letters to all 3 bureaus, then mark them mailed.", steps: ["Open Letters (or “Start round 1” from the Action Center).", "Pick the client and “Round 1 · Dispute inaccurate items”.", "Press “Select all 3” to make one letter per bureau.", "Print (or save as PDF). The client signs and mails them with their ID and proof of address.", "Press “Mark as mailed”. Each bureau's 30-day clock starts and a day-30 follow-up task is created."], href: "/crm/letters", cta: "Open Letters" },
      { id: "ai-letters", title: "Write letters with AI", mins: 2, summary: "A custom letter for each situation, drafted in seconds.", steps: ["Open Letters and switch to \u201c✦ AI writer\u201d.", "Pick an AI template, such as Not my account, Inaccurate reporting, Goodwill request or Debt validation.", "Choose a tone and add facts in the notes, like dates paid or what's wrong. The AI uses only what you give it.", "Press \u201cWrite with AI\u201d. Edit the draft, fill in anything in [brackets], then print and mark as mailed."], href: "/crm/letters?mode=ai", cta: "Open AI writer" },
      { id: "results", title: "Log bureau results", mins: 2, summary: "Update each item as the bureaus respond.", steps: ["When results show up on the monitoring report, open the client → Disputes.", "Click a status pill and choose Deleted, Updated or Verified.", "Deletions automatically send the client a celebration message, if that automation is on.", "Log new scores in the Scores tab so their chart and progress report stay current."] },
      { id: "round2", title: "Round 2: method of verification", mins: 2, summary: "When a bureau says an item is “verified,” ask how.", steps: ["Verified items show up in the Action Center and in the Dispute Tracker's “Ready for next round” lane.", "Press “Prepare round”. The Round 2 letter is pre-selected with only the verified items.", "Print, then mark mailed. A new 30-day clock starts."] },
      { id: "late", title: "When a bureau misses the window", mins: 1, summary: "Red rings mean the 30-day window has passed.", steps: ["Late items appear as Urgent in the Action Center and in the Dispute Tracker's “Past 30 days” lane.", "Press “Send follow-up” to open the Round 3 letter.", "Ask the bureau to delete anything it could not verify in time."], href: "/crm/disputes", cta: "Open tracker" },
      { id: "history", title: "Letter history & the client's view", mins: 2, summary: "Every letter is saved, and clients can read and confirm theirs.", steps: ["Pressing “Mark as mailed” saves a copy of each letter to the client's file. Use “Save to client file” for letters you're not mailing yet.", "Leave “Show in portal” on and the client sees the letter, what it asks for in plain English, and each item's result as the bureau answers.", "Clients print, sign and mail from their portal, then press “I mailed it” and can add their tracking number. It appears in Certified Mail and their timeline.", "See every letter for one client in their Letters tab, or for everyone under Letters → History."], href: "/crm/letters?mode=history", cta: "Open history" },
      { id: "mail", title: "Track certified mail", mins: 2, summary: "Proof of mailing, and exact deadlines.", steps: ["Mark letters as mailed. Each bureau gets its own row in Certified Mail.", "Click a row and paste the USPS tracking number from the receipt.", "When the green card comes back, enter the delivery date. The 30-day deadline is recalculated from delivery.", "Use “Export CSV” for your records or if a dispute ever needs proof."], href: "/crm/mail", cta: "Open Certified Mail" },
      { id: "calendar", title: "Plan the week with the Calendar", mins: 1, summary: "Every deadline on one screen.", steps: ["Open Calendar. Colored dots show bureau responses, deliveries, tasks, payments and cancellation windows.", "Click a day to see everything due, and click an item to jump to it.", "Tap a color in the legend to hide that kind of event."], href: "/crm/calendar", cta: "Open Calendar" },
      { id: "agencies", title: "Secondary agency opt-outs", mins: 2, summary: "LexisNexis, Innovis, ChexSystems and others. Lenders check them too.", steps: ["Open the client → Agencies tab.", "Press “Opt-out letters” and pick an agency. Verify the current mailing address on the agency's site.", "Click the status to move it from Not started → Requested → Opted out."] },
      { id: "creditor", title: "Creditor letters: validation & goodwill", mins: 2, summary: "Go straight to the source.", steps: ["Debt validation asks a collector to prove the debt. Use it for collections.", "Goodwill asks an original creditor to remove a late payment as a courtesy.", "Both are under Letters → “Creditors & collectors”. One letter is created per account."] },
    ],
  },
  {
    key: "business", title: "Clients & business", icon: "$", blurb: "Billing, reporting and putting the work on autopilot.",
    lessons: [
      { id: "compliance", title: "Keep every file compliant", mins: 3, summary: "The Credit Repair Organizations Act, checked client by client.", steps: ["Open a client → Compliance tab.", "Before they sign, give the “Consumer Credit File Rights” disclosure, then the contract and two Notice of Cancellation forms. Check each one off.", "Wait out the 3-business-day cancellation window before mailing any letters. The CRM flags it if letters go out too early.", "Never charge before the work is done. The CRM compares the first payment date to the first mailing.", "The Clients list shows each file's score, so gaps are easy to spot."], href: "/crm/clients", cta: "Open Clients" },
      { id: "profile", title: "Coach with the credit profile", mins: 2, summary: "Utilization, account age and the five score factors.", steps: ["Open a client → Credit profile tab.", "Add their open accounts from the monitoring report: limit, balance and the month opened.", "The CRM shows card utilization overall and per card, plus exactly how much to pay to get under 30% and 10%.", "Score factors grade payment history, amounts owed, age, new credit and mix, so you know what to coach next."] },
      { id: "billing", title: "Get paid at month-end", mins: 2, summary: "Bill everyone whose month is done in one click, the lawful way.", steps: ["After a month ends, open Get Paid and pick that month.", "Clients marked “Ready to bill” passed every CROA check: month over, 3-day window passed, agreement signed, work mailed. Anyone else shows why not.", "Press “Send invoices”. With Stripe, saved cards are charged and everyone else gets a pay link. Without Stripe, invoices are recorded so you can mark cash or Zelle paid.", "Use “Who owes what” to remind anyone with an open invoice. A client's own fee is set on their Billing tab."], href: "/crm/billing", cta: "Open Get Paid" },
      { id: "team", title: "Run a team of credit specialists", mins: 2, summary: "Give every client one owner and keep workloads even.", steps: ["Open Team. As the owner, add a specialist with their name and email. They sign in with a one-tap link.", "Unassigned clients wait in the queue. Pick a specialist or press “Auto-assign” to spread them evenly.", "Each card shows that person's clients, open items, late bureau responses, tasks and money owed.", "Specialists see “My clients” and can filter tasks to their own. Only the owner can run month-end billing."], href: "/crm/team", cta: "Open Team" },
      { id: "ads", title: "Get leads from Facebook & Instagram", mins: 3, summary: "Lead ads and the free check-up page feed your pipeline.", steps: ["Lead-form ads: connect them once (Leads → “How to connect”). Every ad lead then lands in Leads within seconds, tagged with the campaign and ad.", "Traffic ads: point them at your free check-up page, /check, and add ?utm_source=facebook&utm_campaign=your-campaign to the link.", "Watch “Where leads come from” to see which source turns into clients, and put your budget there.", "Only text people who ticked the consent box. The Text button only appears for them."], href: "/crm/leads", cta: "Open Leads" },
      { id: "client-lessons", title: "Teach clients with the Credit Academy", mins: 1, summary: "Free lessons that answer the questions clients ask most.", steps: ["Each client's portal suggests lessons based on their items and goal, under “Improve my credit”.", "Share any lesson link in a message: scroll to “Client lessons” below and press Copy link.", "The public library at /learn also brings in search traffic, and every lesson ends with the free check-up."] },
      { id: "report", title: "Send a progress report", mins: 1, summary: "A beautiful one-page summary of a client's wins.", steps: ["Client page → “Progress report”.", "Print or save it as a PDF to text or email to the client.", "“Copy summary text” gives you a ready-to-send message.", "Great for testimonials, with the client's permission."] },
      { id: "automations", title: "Put it on autopilot", mins: 1, summary: "Four automations handle the repetitive parts.", steps: ["Open Automations.", "Toggle each rule on or off: celebrate deletions, 30-day follow-ups, payment thank-yous, welcome messages.", "“Recent runs” shows everything that fired."], href: "/crm/automations", cta: "Open Automations" },
      { id: "analytics", title: "Read your analytics", mins: 1, summary: "See what's working.", steps: ["Deletion rate by bureau shows which bureau is easiest to win with.", "Wins by item type shows where your letters work best.", "Revenue by month comes from paid invoices."], href: "/crm/analytics", cta: "Open Analytics" },
    ],
  },
];

const GLOSSARY: [string, string][] = [
  ["FCRA", "Fair Credit Reporting Act. Gives consumers the right to dispute inaccurate or unverifiable information, and requires bureaus to investigate."],
  ["CROA", "Credit Repair Organizations Act. Rules for credit repair companies: written contract, 3-day right to cancel, no fees before services are performed, no false promises."],
  ["FDCPA", "Fair Debt Collection Practices Act. Governs debt collectors, including the right to request validation of a debt."],
  ["Investigation window", "Bureaus generally have 30 days (up to 45 in some cases) to investigate a dispute and respond."],
  ["Method of verification", "A request asking a bureau to describe how it verified a disputed item. Used in round 2."],
  ["Collection", "A debt sold or assigned to a collection agency. Often disputed for validation or accuracy."],
  ["Charge-off", "A debt the original creditor wrote off as a loss. It can still be owed and reported."],
  ["Hard inquiry", "A credit check from an application. Unauthorized inquiries can be disputed."],
  ["Utilization", "Card balances divided by limits. Under 30% (ideally under 10%) helps scores."],
  ["Secondary agencies", "Specialty reporting companies (LexisNexis, Innovis, ChexSystems…) that lenders may check."],
  ["Goodwill letter", "A polite request to an original creditor to remove a late payment as a courtesy."],
  ["Tri-merge", "A report combining Equifax, Experian and TransUnion. Mortgage lenders use the middle score."],
];

export default function LearnPage() {
  const learned = useStore((s) => s.learned ?? {});
  const [open, setOpen] = useState<string | null>("tour");
  const [q, setQ] = useState("");
  const all = TRACKS.flatMap((t) => t.lessons);
  const done = all.filter((l) => learned[l.id]).length;
  const pct = Math.round((done / all.length) * 100);
  const mark = (id: string, v: boolean) => setState((s) => ({ ...s, learned: { ...(s.learned ?? {}), [id]: v } }));
  const r = 30;
  const len = 2 * Math.PI * r;

  return (
    <>
      <PageHead eyebrow="Learn the CRM" title={<>7even Steps <span className="display-italic shimmer">Academy</span></>} />

      {/* Hero */}
      <div className="relative overflow-hidden rounded-[32px] bg-[color:var(--color-ink)] p-8 text-white shadow-fluid-strong sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[color:var(--color-terracotta)] opacity-40 blur-3xl breathe" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-[color:var(--color-mustard)] opacity-15 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-8">
          <div className="relative h-[84px] w-[84px] shrink-0">
            <svg width="84" height="84" className="-rotate-90">
              <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="7" />
              <circle cx="42" cy="42" r={r} fill="none" stroke="url(#acad)" strokeWidth="7" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - pct / 100)} className="transition-all duration-700" />
              <defs><linearGradient id="acad"><stop offset="0%" stopColor="#6fa3ea" /><stop offset="100%" stopColor="#d9b764" /></linearGradient></defs>
            </svg>
            <span className="display tabular absolute inset-0 flex items-center justify-center text-xl">{pct}%</span>
          </div>
          <div className="min-w-[240px] flex-1">
            <h2 className="display text-[30px] leading-tight">{done === 0 ? "Learn everything in about 30 minutes." : done === all.length ? "You've mastered the CRM. 🎓" : `${done} of ${all.length} lessons complete. Keep going!`}</h2>
            <p className="mt-2 max-w-xl text-[14.5px] text-white/65">Short, hands-on lessons. Each one has a &ldquo;Try it&rdquo; button that takes you right to the feature.</p>
          </div>
          <button onClick={() => window.dispatchEvent(new Event("start-tour"))} className="btn btn-gold px-6 py-3">✦ Start the tour</button>
        </div>
      </div>

      {/* Tracks */}
      <div className="mt-8 grid gap-6">
        {TRACKS.map((t) => {
          const tDone = t.lessons.filter((l) => learned[l.id]).length;
          return (
            <section key={t.key} className="card-elev p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[color:var(--color-terracotta-soft)] text-[16px] text-[color:var(--color-terracotta-deep)]">{t.icon}</span>
                  <div>
                    <h2 className="display text-xl">{t.title}</h2>
                    <p className="text-[13px] text-[color:var(--color-ink-mute)]">{t.blurb}</p>
                  </div>
                </div>
                <span className="text-[12px] text-[color:var(--color-ink-mute)]">{tDone}/{t.lessons.length} done</span>
              </div>
              <div className="grid gap-2">
                {t.lessons.map((l) => {
                  const isOpen = open === l.id;
                  const isDone = !!learned[l.id];
                  return (
                    <div key={l.id} className={`overflow-hidden rounded-2xl border transition ${isOpen ? "border-[color:var(--color-line-strong)] bg-white" : "border-[color:var(--color-line)] bg-white/60"}`}>
                      <button className="flex w-full items-center gap-4 px-4 py-3.5 text-left" onClick={() => setOpen(isOpen ? null : l.id)}>
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] ${isDone ? "bg-[color:var(--color-sage)] text-white" : "border-2 border-[color:var(--color-line-strong)]"}`}>{isDone ? "✓" : ""}</span>
                        <span className="flex-1">
                          <span className="block text-[14.5px] font-medium">{l.title}</span>
                          <span className="block text-[12.5px] text-[color:var(--color-ink-mute)]">{l.summary}</span>
                        </span>
                        <span className="hidden text-[12px] text-[color:var(--color-ink-mute)] sm:block">{l.mins} min</span>
                        <span className={`text-[color:var(--color-ink-mute)] transition ${isOpen ? "rotate-90" : ""}`}>›</span>
                      </button>
                      {isOpen && (
                        <div className="border-t border-[color:var(--color-line)] px-5 pb-5 pt-4 sm:pl-[60px]">
                          <ol className="grid gap-2.5">
                            {l.steps.map((s, n) => (
                              <li key={n} className="flex gap-3 text-[14px] leading-relaxed text-[color:var(--color-ink-soft)]">
                                <span className="tabular mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-paper)] text-[11px] font-semibold text-[color:var(--color-ink)]">{n + 1}</span>
                                {s}
                              </li>
                            ))}
                          </ol>
                          <div className="mt-5 flex flex-wrap gap-2">
                            {l.id === "tour" ? (
                              <button className="btn btn-ink py-2 text-[13px]" onClick={() => { mark("tour", true); window.dispatchEvent(new Event("start-tour")); }}>Start the tour →</button>
                            ) : l.href ? (
                              <Link href={l.href} className="btn btn-ink py-2 text-[13px]">Try it: {l.cta} →</Link>
                            ) : null}
                            <button className="btn btn-ghost py-2 text-[13px]" onClick={() => mark(l.id, !isDone)}>{isDone ? "Mark as not done" : "✓ Mark complete"}</button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <ClientLessons />

      {/* Compliance + glossary */}
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="card-elev p-6">
          <span className="label">Stay compliant</span>
          <h2 className="display mt-2 text-xl">Credit repair ground rules</h2>
          <ul className="mt-4 grid gap-3 text-[14px] leading-relaxed text-[color:var(--color-ink-soft)]">
            {[
              "Use a written contract that lists services, cost and timeline.",
              "Give clients the right to cancel within 3 business days of signing.",
              "Don't charge for services before they're fully performed.",
              "Never promise specific deletions or score increases.",
              "Only dispute information that is inaccurate, incomplete or unverifiable.",
              "Tell clients they can dispute with the bureaus themselves, for free.",
            ].map((x) => (
              <li key={x} className="flex gap-3"><span className="mt-0.5 text-[color:var(--color-sage)]">✓</span>{x}</li>
            ))}
          </ul>
          <p className="mt-4 text-[12px] text-[color:var(--color-ink-mute)]">General education under the federal Credit Repair Organizations Act. State rules (including New York&apos;s) can add requirements, so confirm with an attorney.</p>
        </section>

        <section className="card-elev p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="label">Glossary</span>
              <h2 className="display mt-2 text-xl">Credit repair, in plain English</h2>
            </div>
            <input className="input w-48 py-2" placeholder="Search terms…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            {GLOSSARY.filter(([t, d]) => (t + d).toLowerCase().includes(q.toLowerCase())).map(([t, d]) => (
              <div key={t} className="rounded-2xl bg-[color:var(--color-paper)] p-4">
                <dt className="text-[14px] font-semibold">{t}</dt>
                <dd className="mt-1 text-[13px] leading-relaxed text-[color:var(--color-ink-soft)]">{d}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}

/** The client-facing library, with share links and how many clients finished each lesson. */
function ClientLessons() {
  const clients = useStore((s) => s.clients);
  const [copied, setCopied] = useState("");
  const copy = (slug: string) => {
    navigator.clipboard?.writeText(`${window.location.origin}/learn/${slug}`);
    setCopied(slug);
    setTimeout(() => setCopied(""), 1500);
  };
  return (
    <section className="card-elev mt-8 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="label">For your clients</span>
          <h2 className="display mt-2 text-xl">Client lessons · {LESSONS.length}</h2>
          <p className="mt-1 text-[13.5px] text-[color:var(--color-ink-soft)]">Free public lessons. Portals recommend them automatically; share a link in any message.</p>
        </div>
        <a href="/learn" target="_blank" className="btn btn-ghost py-2 text-[13px]">Open the library ↗</a>
      </div>
      <div className="mt-5 grid gap-1">
        {LESSONS.map((l) => {
          const finished = clients.filter((c) => c.habits?.[lessonKey(l.slug)]).length;
          return (
            <div key={l.slug} className="row-hover flex flex-wrap items-center gap-3 rounded-2xl px-3 py-2.5 text-[14px]">
              <span className="pill bg-[color:var(--color-paper)] text-[color:var(--color-ink-soft)]">{TOPICS.find((t) => t.key === l.topic)?.title}</span>
              <a href={`/learn/${l.slug}`} target="_blank" className="min-w-[200px] flex-1 font-medium hover:underline">{l.title}</a>
              <span className="text-[12px] text-[color:var(--color-ink-mute)]">{finished ? `${finished} client${finished === 1 ? "" : "s"} finished` : `${l.mins} min`}</span>
              <button onClick={() => copy(l.slug)} className="w-20 text-right text-[12.5px] text-[color:var(--color-terracotta-deep)]">{copied === l.slug ? "Copied ✓" : "Copy link"}</button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
