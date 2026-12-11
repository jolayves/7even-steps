import { admin, audit, currentTeam, fail, supabaseReady } from "@/lib/server/backend";
import { getClient, listFiles } from "@/lib/server/data";

/** A complete, downloadable copy of one client's file (records requests, transfers, audits). */
export async function GET(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  const id = new URL(req.url).searchParams.get("clientId");
  const c = id ? await getClient(id) : null;
  if (!c) return fail("Not found", 404);
  const [files, { data: payments }, { data: log }] = await Promise.all([
    listFiles(c.id),
    admin().from("payments").select("period, amount_cents, status, created_at, paid_at").eq("client_id", c.id),
    admin().from("audit_log").select("at, actor, action, detail").eq("target", c.id).order("at"),
  ]);
  await audit(team.email, "client.exported", c.id);
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), exportedBy: team.email, client: c, files, payments, auditTrail: log }, null, 2);
  return new Response(body, {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${c.name.replace(/[^\w]+/g, "-")}-file.json"`, "Cache-Control": "no-store" },
  });
}
