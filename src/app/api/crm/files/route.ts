import { currentTeam, fail, json, supabaseReady } from "@/lib/server/backend";
import { listFiles } from "@/lib/server/data";

export async function GET(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  const clientId = new URL(req.url).searchParams.get("clientId");
  if (!clientId) return fail("clientId required");
  return json({ files: await listFiles(clientId) });
}
