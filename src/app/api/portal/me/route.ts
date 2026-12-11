import type { Client } from "@/lib/store";
import { admin, currentClient, fail, json, stripeReady, supabaseReady } from "@/lib/server/backend";
import { getClient, listFiles, saveClient } from "@/lib/server/data";
import { applyClientWrite } from "@/lib/server/merge";

/** Strip what a client shouldn't see in their own file (Toni's private notes, internal compliance log). */
const forClient = (c: Client): Client => ({ ...c, notes: "", compliance: undefined, letters: (c.letters ?? []).filter((l) => l.shared) });

export async function GET() {
  if (!supabaseReady()) return json({ live: false });
  const me = await currentClient();
  if (!me) return json({ live: true, client: null });
  const c = await getClient(me.id);
  if (!c || c.email.toLowerCase() !== me.email) return json({ live: true, client: null });
  const [files, { data: billing }] = await Promise.all([listFiles(c.id), admin().from("billing_customers").select("autopay").eq("client_id", c.id).maybeSingle()]);
  const keys = new Set(files.map((f) => f.doc_key));
  return json({
    live: true,
    client: forClient({ ...c, docs: { ...c.docs, ...Object.fromEntries([...keys].map((k) => [k, true])) } }),
    files: files.map(({ id, doc_key, file_name, size, created_at }) => ({ id, doc_key, file_name, size, created_at })),
    payments: stripeReady(),
    autopay: !!billing?.autopay,
  });
}

/** A client may only send messages, tick habits, mark letters mailed and confirm monitoring. */
export async function PATCH(req: Request) {
  if (!supabaseReady()) return fail("Not live", 503);
  const me = await currentClient();
  if (!me) return fail("Not signed in", 401);
  const c = await getClient(me.id);
  if (!c) return fail("Not found", 404);
  const patch = (await req.json().catch(() => null)) as Partial<Client> | null;
  if (!patch) return fail("Bad request");
  const next = applyClientWrite(c, patch);
  await saveClient(next);
  return json({ client: forClient(next) });
}
