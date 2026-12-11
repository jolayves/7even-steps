import { currentTeam, fail, json, supabaseReady } from "@/lib/server/backend";
import { checkFile, getClient, signUpload } from "@/lib/server/data";

/** Toni can upload on a client's behalf (e.g. a document handed over in person). */
export async function POST(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  const { clientId, docKey, name, type, size } = (await req.json().catch(() => ({}))) as Record<string, string & number>;
  if (!clientId || !docKey || !name) return fail("Missing details");
  const bad = checkFile(type, Number(size));
  if (bad) return fail(bad);
  if (!(await getClient(clientId))) return fail("Save this client first.", 404);
  return json(await signUpload(clientId, String(docKey).slice(0, 30), name));
}
