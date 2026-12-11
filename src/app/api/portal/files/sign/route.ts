import { currentClient, fail, json, supabaseReady, throttle } from "@/lib/server/backend";
import { checkFile, signUpload } from "@/lib/server/data";

const CLIENT_KEYS = ["id", "address", "report", "agreement", "other"];

/** A one-time upload URL into the signed-in client's own private folder. */
export async function POST(req: Request) {
  if (!supabaseReady()) return fail("Not live", 503);
  const me = await currentClient();
  if (!me) return fail("Not signed in", 401);
  const { docKey, name, type, size } = (await req.json().catch(() => ({}))) as { docKey?: string; name?: string; type?: string; size?: number };
  if (!docKey || !CLIENT_KEYS.includes(docKey) || !name) return fail("Missing details");
  const bad = checkFile(String(type), Number(size));
  if (bad) return fail(bad);
  if (throttle(`upload:${me.id}`, 20, 60 * 60_000)) return fail("Too many uploads. Try again later.", 429);
  return json(await signUpload(me.id, docKey, name));
}
