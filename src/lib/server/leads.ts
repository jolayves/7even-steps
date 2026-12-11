import "server-only";
import { addInbound } from "@/lib/leads";
import type { Lead, State } from "@/lib/store";
import { admin } from "./backend";
import { shortId } from "./stripe";

/**
 * Adds leads that arrived from outside (website, credit check-up, Meta lead ads) to the shared workspace.
 * Repeats are folded into the person's open lead. The CRM's own saves union leads by id, so a lead
 * added here is never overwritten by a team member's older copy.
 */
export async function saveInboundLeads(incoming: Omit<Lead, "id">[]): Promise<number> {
  if (!incoming.length) return 0;
  const db = admin();
  const { data } = await db.from("workspace").select("data").eq("id", 1).maybeSingle();
  const ws = ((data?.data as Partial<State> | null) ?? {}) as Partial<State>;
  const { leads, added } = addInbound(ws.leads ?? [], incoming.map((l) => ({ ...l, id: shortId() })));
  const { error } = await db.from("workspace").upsert({ id: 1, data: { ...ws, leads }, updated_at: new Date().toISOString() });
  if (error) throw error;
  return added;
}
