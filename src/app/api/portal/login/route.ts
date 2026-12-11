import { anon, audit, fail, json, siteUrl, supabaseReady, throttle } from "@/lib/server/backend";
import { findClientByEmail } from "@/lib/server/data";

/**
 * A client asks for a sign-in link. The answer is the same whether or not the email is on file,
 * so nobody can use this to find out who is a client.
 */
export async function POST(req: Request) {
  if (!supabaseReady()) return fail("Not live yet", 503);
  const { email } = (await req.json().catch(() => ({}))) as { email?: string };
  const e = String(email ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return fail("Enter a valid email.");
  if (throttle(`portal:${e}`, 3, 10 * 60_000)) return json({ ok: true });
  const c = await findClientByEmail(e);
  if (c) {
    await anon().auth.signInWithOtp({ email: e, options: { shouldCreateUser: true, emailRedirectTo: `${await siteUrl()}/portal` } });
    await audit(e, "portal.link_requested", c.id);
  }
  return json({ ok: true });
}
