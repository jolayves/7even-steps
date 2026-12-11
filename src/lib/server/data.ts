import "server-only";
import type { Client } from "@/lib/store";
import { BUCKET, FILE_TYPES, MAX_FILE, admin } from "./backend";

export type DocFile = { id: string; client_id: string; doc_key: string; file_name: string; mime: string; size: number; uploaded_by: string; created_at: string };

export async function getClient(id: string): Promise<Client | null> {
  const { data } = await admin().from("clients").select("data").eq("id", id).maybeSingle();
  return (data?.data as Client) ?? null;
}

export async function findClientByEmail(email: string): Promise<Client | null> {
  const { data } = await admin().from("clients").select("data").ilike("email", email.trim()).limit(1).maybeSingle();
  return (data?.data as Client) ?? null;
}

export async function saveClient(c: Client) {
  const { error } = await admin().from("clients").upsert({ id: c.id, email: c.email.trim().toLowerCase(), data: c, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function isTeamEmail(email: string) {
  const { data } = await admin().from("team_members").select("email, role").ilike("email", email.trim()).maybeSingle();
  return (data as { email: string; role: "owner" | "staff" } | null) ?? null;
}

/* ─────────────── Files ─────────────── */

const safeName = (n: string) => n.normalize("NFKD").replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "-").slice(-80) || "file";

export function checkFile(type: string, size: number) {
  if (!FILE_TYPES.includes(type)) return "Upload a PDF or a photo (JPG, PNG, HEIC or WebP).";
  if (!(size > 0) || size > MAX_FILE) return "Files can be up to 10 MB.";
  return null;
}

/** A one-time signed upload URL for a path under the client's own folder. */
export async function signUpload(clientId: string, docKey: string, name: string) {
  const path = `${clientId}/${docKey}/${crypto.randomUUID()}-${safeName(name)}`;
  const { data, error } = await admin().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw error ?? new Error("Couldn't prepare the upload");
  return { path, token: data.token };
}

/** Records an upload after confirming the object really exists in the client's folder. */
export async function recordUpload(clientId: string, docKey: string, path: string, name: string, by: string) {
  if (!path.startsWith(`${clientId}/${docKey}/`) || path.includes("..")) throw new Error("Bad path");
  const folder = path.slice(0, path.lastIndexOf("/"));
  const file = path.slice(path.lastIndexOf("/") + 1);
  const { data: found } = await admin().storage.from(BUCKET).list(folder, { search: file, limit: 1 });
  const obj = found?.find((f) => f.name === file);
  if (!obj) throw new Error("Upload not found");
  const meta = (obj.metadata ?? {}) as { mimetype?: string; size?: number };
  const { data, error } = await admin()
    .from("documents")
    .insert({ client_id: clientId, doc_key: docKey, file_name: safeName(name), path, mime: meta.mimetype ?? "application/octet-stream", size: meta.size ?? 0, uploaded_by: by })
    .select()
    .single();
  if (error) throw error;
  return data as DocFile;
}

export async function listFiles(clientId: string): Promise<DocFile[]> {
  const { data } = await admin().from("documents").select("id, client_id, doc_key, file_name, mime, size, uploaded_by, created_at").eq("client_id", clientId).order("created_at", { ascending: false });
  return (data as DocFile[]) ?? [];
}

/** A 60-second link to view one file. */
export async function signedView(id: string, clientId?: string) {
  let q = admin().from("documents").select("path, client_id, file_name").eq("id", id);
  if (clientId) q = q.eq("client_id", clientId);
  const { data } = await q.maybeSingle();
  if (!data) return null;
  const { data: s } = await admin().storage.from(BUCKET).createSignedUrl(data.path, 60);
  return s ? { url: s.signedUrl, client_id: data.client_id as string, file_name: data.file_name as string } : null;
}

export async function deleteFile(id: string) {
  const { data } = await admin().from("documents").select("path, client_id, doc_key").eq("id", id).maybeSingle();
  if (!data) return null;
  await admin().storage.from(BUCKET).remove([data.path]);
  await admin().from("documents").delete().eq("id", id);
  return data as { path: string; client_id: string; doc_key: string };
}
