import { admin, currentTeam, fail, json, supabaseReady } from "@/lib/server/backend";

/** The latest 200 audit entries, optionally for one client. */
export async function GET(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  const target = new URL(req.url).searchParams.get("target");
  let q = admin().from("audit_log").select("id, at, actor, action, target, detail").order("at", { ascending: false }).limit(200);
  if (target) q = q.eq("target", target);
  const { data } = await q;
  return json({ entries: data ?? [] });
}
