import type { Client, State } from "@/lib/store";
import { admin, audit, currentTeam, fail, json, supabaseReady } from "@/lib/server/backend";
import { mergeTeamWrite } from "@/lib/server/merge";
import { mergeLeadLists } from "@/lib/leads";

/** The whole CRM (clients + workspace) for a signed-in team member. */
export async function GET() {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  const db = admin();
  const [{ data: rows, error }, { data: ws }, { data: files }] = await Promise.all([
    db.from("clients").select("data, updated_at"),
    db.from("workspace").select("data").eq("id", 1).maybeSingle(),
    db.from("documents").select("client_id, doc_key"),
  ]);
  if (error) return fail(error.message, 500);
  const withFiles = new Map<string, Set<string>>();
  for (const f of files ?? []) (withFiles.get(f.client_id) ?? withFiles.set(f.client_id, new Set()).get(f.client_id)!).add(f.doc_key);
  const clients = (rows ?? []).map((r) => {
    const c = r.data as Client;
    const keys = withFiles.get(c.id);
    return keys ? { ...c, docs: { ...c.docs, ...Object.fromEntries([...keys].map((k) => [k, true])) } } : c;
  });
  return json({ clients, workspace: ws?.data ?? null });
}

/** Saves changed clients and/or the workspace. Client-side changes (messages, habits) are merged, never dropped. */
export async function PUT(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  const body = (await req.json().catch(() => null)) as { clients?: Client[]; workspace?: Partial<State> } | null;
  if (!body) return fail("Bad request");
  const db = admin();
  const saved: Client[] = [];
  if (Array.isArray(body.clients) && body.clients.length) {
    const incoming = body.clients.filter((c) => c && typeof c.id === "string" && typeof c.email === "string").slice(0, 200);
    const { data: existing } = await db.from("clients").select("id, data").in("id", incoming.map((c) => c.id));
    const old = new Map((existing ?? []).map((r) => [r.id as string, r.data as Client]));
    const now = new Date().toISOString();
    for (const c of incoming) saved.push(mergeTeamWrite(c, old.get(c.id) ?? null));
    const { error } = await db.from("clients").upsert(saved.map((c) => ({ id: c.id, email: c.email.trim().toLowerCase(), data: c, updated_at: now })));
    if (error) return fail(error.message, 500);
    const created = incoming.filter((c) => !old.has(c.id));
    for (const c of created) await audit(team.email, "client.created", c.id, { name: c.name });
  }
  if (body.workspace && typeof body.workspace === "object") {
    const { clients: _c, portalClientId: _p, ...ws } = body.workspace as State;
    // Leads can arrive on the server at any moment (website, check-up, Meta ads): never drop one the team's copy hasn't seen yet.
    const { data: cur } = await db.from("workspace").select("data").eq("id", 1).maybeSingle();
    const serverLeads = ((cur?.data as Partial<State> | null)?.leads ?? []) as State["leads"];
    const merged = { ...ws, leads: mergeLeadLists(serverLeads, Array.isArray(ws.leads) ? ws.leads : []) };
    const { error } = await db.from("workspace").upsert({ id: 1, data: merged, updated_at: new Date().toISOString() });
    if (error) return fail(error.message, 500);
  }
  // Return merged clients so the CRM picks up anything a client sent meanwhile.
  return json({ ok: true, clients: saved });
}
