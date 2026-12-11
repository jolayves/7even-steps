"use client";

import { useActionState, useState } from "react";
import { login, type LoginState } from "@/app/login/actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="mt-8 grid gap-3">
      <input type="hidden" name="next" value={next} />
      <label className="grid gap-1.5">
        <span className="label">Email</span>
        <input className="input py-3.5" type="email" name="email" required autoComplete="username" placeholder="you@company.com" />
      </label>
      <label className="grid gap-1.5">
        <span className="label">Password</span>
        <span className="relative">
          <input className="input py-3.5 pr-16" type={show ? "text" : "password"} name="password" required autoComplete="current-password" placeholder="••••••••••" />
          <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-[12px] text-[color:var(--color-ink-mute)] hover:text-[color:var(--color-ink)]">
            {show ? "Hide" : "Show"}
          </button>
        </span>
      </label>
      {state.error && (
        <p role="alert" className="rounded-xl bg-[rgba(194,57,77,0.08)] px-3.5 py-2.5 text-[13px] text-[#b13245]">{state.error}</p>
      )}
      <button className="btn btn-ink mt-2 py-3.5 text-[15px] disabled:opacity-60" disabled={pending}>
        {pending ? "Signing in…" : "Sign in →"}
      </button>
    </form>
  );
}
