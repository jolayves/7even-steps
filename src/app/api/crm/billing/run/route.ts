import { billingRun } from "@/lib/billing";
import type { Client } from "@/lib/store";
import { admin, audit, currentTeam, fail, json, stripeReady, supabaseReady } from "@/lib/server/backend";
import { billClient } from "@/lib/server/bill";

/**
 * Month-end billing run: bills every client who passes the CROA guard for `period`, at their own fee.
 * Clients who don't pass are skipped with the reasons. Re-running is safe: billed months are skipped
 * and Stripe calls carry an idempotency key per client + month.
 */
export async function POST(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  if (team.role !== "owner") return fail("Only the owner can run month-end billing.", 403);
  if (!stripeReady()) return fail("Connect Stripe first (Settings → Connections).", 412);
  const { period, clientIds } = (await req.json().catch(() => ({}))) as { period?: string; clientIds?: string[] };
  if (!period || !/^\d{4}-\d{2}$/.test(period)) return fail("Pick a month.");

  const { data } = await admin().from("clients").select("data");
  const all = ((data ?? []) as { data: Client }[]).map((r) => r.data);
  const pick = Array.isArray(clientIds) && clientIds.length ? new Set(clientIds) : null;
  const rows = billingRun(all, period).filter((r) => !pick || pick.has(r.client.id));

  const billed: { id: string; name: string; amount: number; autopay: boolean }[] = [];
  const failed: { id: string; name: string; error: string }[] = [];
  const skipped: { id: string; name: string; reasons: string[] }[] = [];
  const clients: Client[] = [];
  for (const r of rows) {
    if (!r.ok) {
      skipped.push({ id: r.client.id, name: r.client.name, reasons: r.reasons });
      continue;
    }
    const res = await billClient(r.client, period, r.fee, team.email);
    if (res.ok) {
      billed.push({ id: r.client.id, name: r.client.name, amount: r.fee, autopay: res.autopay });
      clients.push(res.client);
    } else failed.push({ id: r.client.id, name: r.client.name, error: res.error });
  }
  await audit(team.email, "billing.run", period, { billed: billed.length, failed: failed.length, skipped: skipped.length });
  return json({ ok: true, billed, failed, skipped, clients });
}
