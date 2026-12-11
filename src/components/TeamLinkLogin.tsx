"use client";

import { useState } from "react";

/** Passwordless team sign-in (live mode only): emails a one-time link to addresses on the team list. */
export function TeamLinkLogin({ next }: { next: string }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    const r = await fetch("/api/team/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, next }) });
    const j = await r.json();
    if (!r.ok) return setErr(j.error ?? "Something went wrong.");
    setSent(true);
  };
  if (!open) return <button onClick={() => setOpen(true)} className="mt-4 w-full text-center text-[13px] text-[color:var(--color-terracotta-deep)] underline underline-offset-4">Teammate? Email me a sign-in link instead</button>;
  if (sent) return <p className="mt-4 rounded-2xl bg-[color:var(--color-sage-soft)]/60 p-4 text-[14px]">If <b>{email}</b> is on the team, a sign-in link is on its way. It works once.</p>;
  return (
    <form onSubmit={send} className="mt-4 grid gap-2">
      <input className="input py-3" type="email" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className="btn btn-ghost py-3">Email me a link →</button>
      {err && <p className="text-[13px] text-[color:var(--color-terracotta-deep)]">{err}</p>}
    </form>
  );
}
