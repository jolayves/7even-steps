"use client";

import { useEffect, useState } from "react";
import { CONSENT_TEXT } from "@/lib/leads";
import { rememberAttribution, submitIntake } from "@/lib/intake";

const GOALS = ["Buy a home", "Car loan", "Rent an apartment", "Lower interest rates", "Business funding", "Just a fresh start"];
const RANGES = ["Under 550", "550–619", "620–679", "680+", "Not sure"];
const MONITORING = ["Not signed up yet", "IdentityIQ", "SmartCredit", "MyScoreIQ", "Other"];

export function ConsultForm() {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [consent, setConsent] = useState(false);
  const [trap, setTrap] = useState("");
  useEffect(rememberAttribution, []);
  const [f, setF] = useState({ name: "", email: "", phone: "", goal: GOALS[0], range: RANGES[1], monitoring: MONITORING[0] });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });

  if (done)
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <div className="breathe mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[color:var(--color-sage-soft)] text-2xl">✓</div>
        <h3 className="display text-3xl">Your intake is in.</h3>
        <p className="mt-3 max-w-sm text-[15px] text-[color:var(--color-ink-soft)]">
          Toni will reach out personally about your founding spot and next steps.
        </p>
      </div>
    );

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setErr("");
        setBusy(true);
        const r = await submitIntake({ ...f, consent, form: "website", website: trap });
        setBusy(false);
        if (r.ok) setDone(true);
        else setErr(r.error);
      }}
      className="grid gap-3 sm:grid-cols-2"
    >
      <input required className="input sm:col-span-2" placeholder="Full name" value={f.name} onChange={set("name")} />
      <input required type="email" className="input" placeholder="Email" value={f.email} onChange={set("email")} />
      <input required className="input" placeholder="Phone" value={f.phone} onChange={set("phone")} />
      <label className="flex flex-col gap-1.5">
        <span className="label">Your goal</span>
        <select className="input" value={f.goal} onChange={set("goal")}>
          {GOALS.map((g) => <option key={g}>{g}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="label">Score range (estimate)</span>
        <select className="input" value={f.range} onChange={set("range")}>
          {RANGES.map((g) => <option key={g}>{g}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 sm:col-span-2">
        <span className="label">Credit monitoring service</span>
        <select className="input" value={f.monitoring} onChange={set("monitoring")}>
          {MONITORING.map((g) => <option key={g}>{g}</option>)}
        </select>
        <span className="text-[12px] text-[color:var(--color-ink-mute)]">Toni will send sign-up options. Don&apos;t enter your monitoring password here.</span>
      </label>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" name="website" value={trap} onChange={(e) => setTrap(e.target.value)} />
      <label className="flex items-start gap-2.5 text-[12px] leading-relaxed text-[color:var(--color-ink-mute)] sm:col-span-2">
        <input type="checkbox" className="mt-0.5" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>{CONSENT_TEXT}</span>
      </label>
      {err && <p className="text-[13px] text-[#c2394d] sm:col-span-2">{err}</p>}
      <button disabled={busy} className="btn btn-ink mt-2 sm:col-span-2 py-3.5 text-[15px] disabled:opacity-60">{busy ? "Sending…" : "Complete the intake form →"}</button>
      <p className="text-center text-[12px] text-[color:var(--color-ink-mute)] sm:col-span-2">
        No payment info here. Payment details are shared when you sign up.
      </p>
    </form>
  );
}
