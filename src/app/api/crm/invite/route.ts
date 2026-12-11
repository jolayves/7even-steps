import { anon, audit, currentTeam, fail, json, siteUrl, supabaseReady } from "@/lib/server/backend";
import { getClient } from "@/lib/server/data";

/** Emails a client a one-tap sign-in link to their portal. */
export async function POST(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  const { clientId } = (await req.json().catch(() => ({}))) as { clientId?: string };
  const c = clientId ? await getClient(clientId) : null;
  if (!c) return fail("Save this client first, then send the invite.", 404);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)) return fail("This client needs a valid email address.");
  const { error } = await anon().auth.signInWithOtp({ email: c.email, options: { shouldCreateUser: true, emailRedirectTo: `${await siteUrl()}/portal` } });
  if (error) return fail(error.message.includes("rate") ? "Too many emails just now. Try again in a minute." : error.message, 429);
  await audit(team.email, "portal.invite", c.id, { email: c.email });
  return json({ ok: true, email: c.email });
}
