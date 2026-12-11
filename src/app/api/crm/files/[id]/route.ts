import { audit, currentTeam, fail, json, supabaseReady } from "@/lib/server/backend";
import { deleteFile, signedView } from "@/lib/server/data";

/** A 60-second view link. Every view is written to the audit log. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  const { id } = await ctx.params;
  const v = await signedView(id);
  if (!v) return fail("Not found", 404);
  await audit(team.email, "file.viewed", v.client_id, { file: v.file_name });
  return json({ url: v.url });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  if (team.role !== "owner") return fail("Only the owner can delete client files.", 403);
  const { id } = await ctx.params;
  const d = await deleteFile(id);
  if (!d) return fail("Not found", 404);
  await audit(team.email, "file.deleted", d.client_id, { docKey: d.doc_key });
  return json({ ok: true });
}
