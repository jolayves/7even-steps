import { admin, audit, currentClient, fail, json, siteUrl, stripe, stripeReady, supabaseReady } from "@/lib/server/backend";
import { getClient } from "@/lib/server/data";
import { customerFor } from "@/lib/server/stripe";

/**
 * action "setup": save a card for autopay through Stripe Checkout (nothing is charged now).
 * action "pay":   open Stripe's secure page for one of the client's own invoices.
 * Card numbers never touch this app; Stripe hosts both pages.
 */
export async function POST(req: Request) {
  if (!supabaseReady() || !stripeReady()) return fail("Online payments aren't set up yet.", 503);
  const me = await currentClient();
  if (!me) return fail("Not signed in", 401);
  const c = await getClient(me.id);
  if (!c) return fail("Not found", 404);
  const { action, invoiceId } = (await req.json().catch(() => ({}))) as { action?: string; invoiceId?: string };

  if (action === "setup") {
    const cust = await customerFor(c);
    const base = await siteUrl();
    const s = await stripe().checkout.sessions.create({
      mode: "setup",
      customer: cust.id,
      currency: "usd",
      metadata: { clientId: c.id },
      success_url: `${base}/portal?billing=saved`,
      cancel_url: `${base}/portal?billing=cancelled`,
    });
    await audit(me.email, "billing.setup_started", c.id);
    return json({ url: s.url });
  }

  if (action === "pay" && invoiceId) {
    const inv = c.invoices.find((i) => i.id === invoiceId && i.stripe);
    if (!inv) return fail("Not found", 404);
    const { data } = await admin().from("payments").select("hosted_url").eq("stripe_invoice_id", inv.stripe!).eq("client_id", c.id).maybeSingle();
    const url = data?.hosted_url ?? (await stripe().invoices.retrieve(inv.stripe!)).hosted_invoice_url;
    return url ? json({ url }) : fail("This invoice can't be paid online.", 404);
  }

  return fail("Unknown action");
}
