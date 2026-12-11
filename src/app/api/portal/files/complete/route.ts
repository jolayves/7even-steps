import { audit, currentClient, fail, json, supabaseReady } from "@/lib/server/backend";
import { getClient, recordUpload, saveClient } from "@/lib/server/data";
import { shortId } from "@/lib/server/stripe";

const LABEL: Record<string, string> = { id: "Photo ID", address: "Proof of address", report: "Monitoring screenshot", agreement: "Signed agreement", other: "Document" };

export async function POST(req: Request) {
  if (!supabaseReady()) return fail("Not live", 503);
  const me = await currentClient();
  if (!me) return fail("Not signed in", 401);
  const { docKey, path, name } = (await req.json().catch(() => ({}))) as Record<string, string>;
  try {
    const file = await recordUpload(me.id, docKey, path, name, me.email);
    const c = await getClient(me.id);
    if (c) {
      await saveClient({
        ...c,
        docs: docKey === "other" ? c.docs : { ...c.docs, [docKey]: true },
        activity: [{ id: shortId(), at: new Date().toISOString(), kind: "doc", text: `${LABEL[docKey] ?? "Document"} uploaded by client` }, ...c.activity],
      });
    }
    await audit(me.email, "file.uploaded", me.id, { docKey, file: file.file_name });
    return json({ file: { id: file.id, doc_key: file.doc_key, file_name: file.file_name, size: file.size, created_at: file.created_at } });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Upload failed");
  }
}
