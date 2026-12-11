import { monthlyFee } from "@/lib/billing";
import { currentTeam, fail, json, stripeReady, supabaseReady } from "@/lib/server/backend";
import { billClient } from "@/lib/server/bill";
import { getClient } from "@/lib/server/data";

/** Bills one client for one finished month. See billClient for the CROA rules. */
export async function POST(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  if (!stripeReady()) return fail("Connect Stripe first (Settings → Connections).", 412);
  const { clientId, period, amount } = (await req.json().catch(() => ({}))) as { clientId?: string; period?: string; amount?: number };
  const c = clientId ? await getClient(clientId) : null;
  if (!c || !period) return fail("Missing client or month");
  const r = await billClient(c, period, amount ?? monthlyFee(c), team.email);
  return r.ok ? json(r) : fail(r.error, r.status);
}
