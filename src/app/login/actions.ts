"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_COOKIE, SESSION_COOKIE, SESSION_DAYS, createSession } from "@/lib/session";

export type LoginState = { error?: string };

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "/crm");

  const wantEmail = (process.env.CRM_EMAIL ?? "").trim().toLowerCase();
  const wantPass = process.env.CRM_PASSWORD ?? "";
  if (!wantEmail || !wantPass || !process.env.SESSION_SECRET) return { error: "Login isn't configured yet. Contact your administrator." };

  const ok = same(email, wantEmail) && same(password, wantPass);
  if (!ok) {
    await new Promise((r) => setTimeout(r, 600)); // slow down guessing
    return { error: "That email and password don't match." };
  }

  (await cookies()).delete(DEMO_COOKIE);
  (await cookies()).set(SESSION_COOKIE, await createSession(email, { role: "owner", email }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
  redirect(next.startsWith("/crm") ? next : "/crm");
}

/** Demo access: a short session flagged as demo. The CRM only holds sample data. */
export async function demoLogin() {
  if (!process.env.SESSION_SECRET) redirect("/login");
  const jar = await cookies();
  const opts = { secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: 86400 };
  jar.set(SESSION_COOKIE, await createSession("demo"), { ...opts, httpOnly: true });
  jar.set(DEMO_COOKIE, "1", opts); // readable by the CRM to show the demo banner
  redirect("/crm");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  (await cookies()).delete(DEMO_COOKIE);
  redirect("/login");
}
