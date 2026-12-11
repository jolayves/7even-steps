"use client";

import { useEffect, useState } from "react";
import { CONSENT_TEXT, GOALS, ISSUES, RANGES, TIMELINES } from "@/lib/leads";
import { rememberAttribution, submitIntake } from "@/lib/intake";

/** What the plan says about each issue. Plain-language and careful: no promises (CROA). */
const PLAN: Record<string, string> = {
  "Late payments": "Late payments reported inaccurately (wrong dates, wrong amounts, or never late) can be disputed. Accurate ones can sometimes be addressed with a goodwill request to the lender.",
  Collections: "Collections must be accurate and verifiable. We check balances, dates and ownership, and ask collectors to validate the debt.",
  "Charge-offs": "Charge-offs often show mismatched balances or dates across the three bureaus. Every mismatch is a dispute point.",
  "Too many inquiries": "Hard inquiries you didn't authorize can be disputed. Authorized ones fall off on their own after two years and stop counting after one.",
  Repossession: "Repossessions frequently carry reporting errors in the deficiency balance and dates. We review every field.",
  "Bankruptcy or judgment": "Public records must be reported exactly right. Civil judgments and tax liens no longer appear on most reports at all.",
  "High card balances": "Utilization is often the fastest win: getting each card under 30%, ideally under 10%, can move scores within a month or two.",
  "Errors on my report": "You have the right to dispute anything inaccurate or unverifiable under the Fair Credit Reporting Act. Bureaus generally have 30 days to investigate.",
  "Not sure": "We start with a full three-bureau review, line by line, so you know exactly what's there before anything is disputed.",
};

const STEPS = ["Goal", "Score", "What's hurting", "Timeline", "Your plan"] as const;

function Choice({ options, value, onPick, multi = false }: { options: string[]; value: string | string[]; onPick: (v: string) => void; multi?: boolean }) {
  const on = (o: string) => (multi ? (value as string[]).includes(o) : value === o);
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <button
          type="button"
          key={o}
          onClick={() => onPick(o)}
          aria-pressed={on(o)}
          className={`rounded-2xl border px-4 py-3.5 text-left text-[15px] transition ${on(o) ? "border-[color:var(--color-ink)] bg-[color:var(--color-ink)] text-white" : "border-[color:var(--color-line-strong)] bg-white/70 hover:border-[color:var(--color-ink)]"}`}
        >
          {multi && <span className="mr-2">{on(o) ? "✓" : "○"}</span>}
          {o}
        </button>
      ))}
    </div>
  );
}

export function CreditCheckup() {
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState("");
  const [range, setRange] = useState("");
  const [issues, setIssues] = useState<string[]>([]);
  const [timeline, setTimeline] = useState("");
  const [c, setC] = useState({ name: "", email: "", phone: "" });
  const [consent, setConsent] = useState(false);
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  useEffect(rememberAttribution, []);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const pickAndGo = (set: (v: string) => void) => (v: string) => { set(v); setTimeout(next, 180); };
  const toggleIssue = (v: string) => setIssues((xs) => (xs.includes(v) ? xs.filter((x) => x !== v) : [...xs.filter((x) => (v === "Not sure" ? false : x !== "Not sure")), v]));

  if (done)
    return (
      <div>
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[color:var(--color-sage-soft)] text-xl">✓</span>
          <div>
            <h2 className="display text-2xl">Your plan, {c.name.split(" ")[0]}</h2>
            <p className="text-[13.5px] text-[color:var(--color-ink-soft)]">Toni will reach out personally to walk you through it.</p>
          </div>
        </div>
        <ol className="mt-6 grid gap-3">
          {(issues.length ? issues : ["Not sure"]).map((i, n) => (
            <li key={i} className="rounded-2xl bg-white/70 p-4">
              <div className="label">Step {n + 1} · {i}</div>
              <p className="mt-1.5 text-[14.5px] leading-relaxed">{PLAN[i]}</p>
            </li>
          ))}
          <li className="rounded-2xl bg-[color:var(--color-sage-soft)]/50 p-4">
            <div className="label">Timing</div>
            <p className="mt-1.5 text-[14.5px] leading-relaxed">
              Each dispute round takes the bureaus about 30–45 days, so most people see first results in 60–90 days.
              {timeline === "In the next 3 months" && " Since you need results soon, the first round should go out as quickly as your documents are in."}
              {goal === "Buy a home" && " For a mortgage, utilization and recent late payments usually matter most to lenders."}
            </p>
          </li>
        </ol>
        <a href="/#start" className="btn btn-ink mt-6 w-full justify-center py-3.5">See how 7even Steps works →</a>
      </div>
    );

  return (
    <div>
      <div className="mb-6 flex gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
        {STEPS.map((s, i) => <div key={s} className={`h-1.5 flex-1 rounded-full transition ${i <= step ? "bg-[color:var(--color-ink)]" : "bg-[color:var(--color-paper)]"}`} />)}
      </div>

      {step === 0 && (<><h2 className="display mb-4 text-2xl">What are you working toward?</h2><Choice options={GOALS} value={goal} onPick={pickAndGo(setGoal)} /></>)}
      {step === 1 && (<><h2 className="display mb-4 text-2xl">About where is your score?</h2><Choice options={RANGES} value={range} onPick={pickAndGo(setRange)} /></>)}
      {step === 2 && (
        <>
          <h2 className="display mb-1 text-2xl">What&apos;s hurting your credit?</h2>
          <p className="mb-4 text-[13.5px] text-[color:var(--color-ink-mute)]">Pick all that apply.</p>
          <Choice options={ISSUES} value={issues} onPick={toggleIssue} multi />
          <button type="button" onClick={next} disabled={!issues.length} className="btn btn-ink mt-5 w-full justify-center py-3 disabled:opacity-40">Continue →</button>
        </>
      )}
      {step === 3 && (<><h2 className="display mb-4 text-2xl">When do you need better credit?</h2><Choice options={TIMELINES} value={timeline} onPick={pickAndGo(setTimeline)} /></>)}
      {step === 4 && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setErr("");
            setBusy(true);
            const r = await submitIntake({ ...c, goal, range, issues, timeline, consent, form: "credit-check", website: trap });
            setBusy(false);
            if (r.ok) setDone(true);
            else setErr(r.error);
          }}
          className="grid gap-3"
        >
          <h2 className="display mb-1 text-2xl">Where should we send your plan?</h2>
          <input required className="input" placeholder="Full name" autoComplete="name" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
          <input required type="email" className="input" placeholder="Email" autoComplete="email" value={c.email} onChange={(e) => setC({ ...c, email: e.target.value })} />
          <input className="input" type="tel" placeholder="Phone (optional)" autoComplete="tel" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} />
          <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" name="website" value={trap} onChange={(e) => setTrap(e.target.value)} />
          <label className="flex items-start gap-2.5 text-[12px] leading-relaxed text-[color:var(--color-ink-mute)]">
            <input type="checkbox" className="mt-0.5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>{CONSENT_TEXT}</span>
          </label>
          {err && <p className="text-[13px] text-[#c2394d]">{err}</p>}
          <button disabled={busy} className="btn btn-ink mt-1 justify-center py-3.5 text-[15px] disabled:opacity-60">{busy ? "Building your plan…" : "Show my plan →"}</button>
          <p className="text-center text-[11.5px] text-[color:var(--color-ink-mute)]">No card. No hard pull. We never ask for your SSN here.</p>
        </form>
      )}

      {step > 0 && <button type="button" onClick={() => setStep((s) => s - 1)} className="mt-5 text-[13px] text-[color:var(--color-ink-mute)] hover:text-[color:var(--color-ink)]">← Back</button>}
    </div>
  );
}
