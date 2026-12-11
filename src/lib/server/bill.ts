import "server-only";
import { BRAND } from "@/lib/brand";
import { MAX_FEE, canBill, periodLabel } from "@/lib/billing";
import type { Client } from "@/lib/store";
import { admin, audit, stripe } from "./backend";
import { saveClient } from "./data";
import { customerFor, shortId } from "./stripe";

export type BillResult = { ok: true; client: Client; url?: string; autopay: boolean } | { ok: false; error: string; status: number };

/**
 * Bills one client for a month of work that's already done (CROA: never in advance).
 * The guard is checked here, on the server, every time; the browser's check is only a preview.
 * With a saved card Stripe charges automatically; otherwise it emails a secure pay link.
 */
export async function billClient(c: Client, period: string, amount: number, actor: string): Promise<BillResult> {
  const guard = canBill(c, period);
  if (!guard.ok) return { ok: false, error: guard.reasons.join(" "), status: 422 };
  const dollars = Math.round(Number(amount));
  if (!(dollars >= 1 && dollars <= MAX_FEE)) return { ok: false, error: "Amount must be between $1 and $5,000.", status: 400 };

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
    const next: Client = {
      ...c,
      invoices: [...c.invoices, { id: shortId(), label, amount: dollars, date: now.slice(0, 10), status: "due", stripe: final.id!, url: final.hosted_invoice_url ?? undefined, period }],
      activity: [{ id: shortId(), at: now, kind: "payment", text: `${label} billed through Stripe · $${dollars}${cust.autopay ? " (autopay)" : " (pay link emailed)"}` }, ...c.activity],
    };
    await saveClient(next);
    await audit(actor, "billing.invoice", c.id, { period, amount: dollars, invoice: final.id });
    return { ok: true, client: next, url: final.hosted_invoice_url ?? undefined, autopay: cust.autopay };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Stripe couldn't create the invoice", status: 502 };
  }
}
