import { audit, currentClient, fail, json, supabaseReady } from "@/lib/server/backend";
import { signedView } from "@/lib/server/data";

/** A client can open their own files only. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!supabaseReady()) return fail("Not live", 503);
  const me = await currentClient();
  if (!me) return fail("Not signed in", 401);
  const v = await signedView((await ctx.params).id, me.id);
  if (!v) return fail("Not found", 404);
  await audit(me.email, "file.viewed", me.id, { file: v.file_name });
  return json({ url: v.url });
}
