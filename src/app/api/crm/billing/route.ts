import { BRAND } from "@/lib/brand";
import { canBill, periodLabel } from "@/lib/billing";
import { admin, audit, currentTeam, fail, json, stripe, stripeReady, supabaseReady } from "@/lib/server/backend";
import { getClient, saveClient } from "@/lib/server/data";
import { customerFor, shortId } from "@/lib/server/stripe";

/**
 * Bills a client for a month of work that's already done (CROA: never in advance).
 * With a saved card it charges automatically; otherwise Stripe emails a secure pay link.
 */
export async function POST(req: Request) {
  const team = await currentTeam();
  if (!team || !supabaseReady()) return fail("Not signed in", 401);
  if (!stripeReady()) return fail("Connect Stripe first (Settings → Connections).", 412);
  const { clientId, period, amount } = (await req.json().catch(() => ({}))) as { clientId?: string; period?: string; amount?: number };
  const c = clientId ? await getClient(clientId) : null;
  if (!c || !period) return fail("Missing client or month");
  const guard = canBill(c, period);
  if (!guard.ok) return fail(guard.reasons.join(" "), 422);
  const dollars = Math.round(Number(amount ?? 99));
  if (!(dollars >= 1 && dollars <= 5000)) return fail("Amount must be between $1 and $5,000.");

  try {
    const s = stripe();
    const cust = await customerFor(c);
    const label = `Credit repair services · ${periodLabel(period)}`;
    const inv = await s.invoices.create(
      {
        customer: cust.id,
        collection_method: cust.autopay ? "charge_automatically" : "send_invoice",
        ...(cust.autopay ? {} : { days_until_due: 7 }),
        auto_advance: true,
        description: `${BRAND.name}: services already performed in ${periodLabel(period)}. Billed after the work, as the Credit Repair Organizations Act requires.`,
        metadata: { clientId: c.id, period },
      },
      { idempotencyKey: `inv-${c.id}-${period}` },
    );
    await s.invoiceItems.create({ customer: cust.id, invoice: inv.id, amount: dollars * 100, currency: "usd", description: label });
    const final = await s.invoices.finalizeInvoice(inv.id!);
    if (!cust.autopay) await s.invoices.sendInvoice(final.id!);

    await admin().from("payments").insert({ client_id: c.id, stripe_invoice_id: final.id, amount_cents: dollars * 100, period, status: final.status ?? "open", hosted_url: final.hosted_invoice_url });
    const now = new Date().toISOString();
    const next = {
      ...c,
      invoices: [...c.invoices, { id: shortId(), label, amount: dollars, date: now.slice(0, 10), status: "due" as const, stripe: final.id!, url: final.hosted_invoice_url ?? undefined, period }],
      activity: [{ id: shortId(), at: now, kind: "payment" as const, text: `${label} billed through Stripe · $${dollars}${cust.autopay ? " (autopay)" : " (pay link emailed)"}` }, ...c.activity],
    };
    await saveClient(next);
    await audit(team.email, "billing.invoice", c.id, { period, amount: dollars, invoice: final.id });
    return json({ ok: true, client: next, url: final.hosted_invoice_url, autopay: cust.autopay });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Stripe couldn't create the invoice", 502);
  }
}
