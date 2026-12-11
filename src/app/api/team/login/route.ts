import { anon, audit, fail, json, siteUrl, supabaseReady, throttle } from "@/lib/server/backend";
import { isTeamEmail } from "@/lib/server/data";

/** Passwordless team sign-in: emails a one-time link, only to addresses on the team list. Same answer either way. */
export async function POST(req: Request) {
  if (!supabaseReady()) return fail("Email sign-in isn't set up yet. Use your password.", 503);
  const { email, next } = (await req.json().catch(() => ({}))) as { email?: string; next?: string };
  const e = String(email ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return fail("Enter a valid email.");
  if (throttle(`team:${e}`, 3, 10 * 60_000)) return json({ ok: true });
  if (await isTeamEmail(e)) {
    const path = typeof next === "string" && next.startsWith("/crm") ? next : "/crm";
    await anon().auth.signInWithOtp({ email: e, options: { shouldCreateUser: true, emailRedirectTo: `${await siteUrl()}${path}` } });
    await audit(e, "team.link_requested");
  }
  return json({ ok: true });
}
