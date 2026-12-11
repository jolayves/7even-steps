import { audit, currentTeam, fail, json, supabaseReady } from "@/lib/server/backend";
import { getClient, recordUpload, saveClient } from "@/lib/server/data";

export async function POST(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  const { clientId, docKey, path, name } = (await req.json().catch(() => ({}))) as Record<string, string>;
  try {
    const file = await recordUpload(clientId, docKey, path, name, team.email);
    const c = await getClient(clientId);
    if (c) await saveClient({ ...c, docs: { ...c.docs, [docKey]: true } });
    await audit(team.email, "file.uploaded", clientId, { file: file.file_name, docKey });
    return json({ file });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Upload failed");
  }
}
