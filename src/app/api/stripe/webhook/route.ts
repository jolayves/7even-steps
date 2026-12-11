import type Stripe from "stripe";
import { admin, audit, env, fail, json, stripe, stripeReady, supabaseReady } from "@/lib/server/backend";
import { getClient, saveClient } from "@/lib/server/data";
import { shortId } from "@/lib/server/stripe";

/** Stripe → app. Signature-verified; marks invoices paid/failed and turns on autopay after a card is saved. */
export async function POST(req: Request) {
  if (!stripeReady() || !env.stripeWebhook || !supabaseReady()) return fail("Not configured", 503);
  const sig = req.headers.get("stripe-signature");
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(raw, sig ?? "", env.stripeWebhook);
  } catch {
    return fail("Bad signature", 400);
  }

  if (event.type === "invoice.paid" || event.type === "invoice.payment_failed") {
    const inv = event.data.object as Stripe.Invoice;
    const clientId = inv.metadata?.clientId;
    const paid = event.type === "invoice.paid";
    await admin().from("payments").update({ status: paid ? "paid" : "failed", ...(paid ? { paid_at: new Date().toISOString() } : {}) }).eq("stripe_invoice_id", inv.id);
    const c = clientId ? await getClient(clientId) : null;
    if (c) {
      const now = new Date().toISOString();
      const ws = await admin().from("workspace").select("data").eq("id", 1).maybeSingle();
      const thank = paid && (ws.data?.data as { automations?: { thankOnPayment?: boolean } } | null)?.automations?.thankOnPayment !== false;
      const label = c.invoices.find((i) => i.stripe === inv.id)?.label ?? "Your invoice";
      await saveClient({
        ...c,
        invoices: c.invoices.map((i) => (i.stripe === inv.id ? { ...i, status: paid ? "paid" : "due", paidAt: paid ? now : i.paidAt, failedAt: paid ? undefined : now } : i)),
        activity: [{ id: shortId(), at: now, kind: "payment", text: paid ? `${label} paid · $${(inv.amount_paid / 100).toFixed(0)} (Stripe)` : `${label}: card payment failed` }, ...c.activity],
        messages: thank ? [...c.messages, { id: shortId(), from: "team", body: `Thank you, ${c.name.split(" ")[0]}, your payment for ${label.replace("Credit repair services · ", "")} is received. 🙏`, at: now }] : c.messages,
      });
    }
    await audit("stripe", paid ? "billing.paid" : "billing.failed", clientId, { invoice: inv.id });
  }

  if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session;
    if (s.mode === "setup" && s.setup_intent && s.customer) {
      const si = await stripe().setupIntents.retrieve(String(s.setup_intent));
      const pm = typeof si.payment_method === "string" ? si.payment_method : si.payment_method?.id;
      if (pm) {
        await stripe().customers.update(String(s.customer), { invoice_settings: { default_payment_method: pm } });
        await admin().from("billing_customers").update({ autopay: true, updated_at: new Date().toISOString() }).eq("stripe_customer_id", String(s.customer));
        const clientId = s.metadata?.clientId;
        const c = clientId ? await getClient(clientId) : null;
        if (c) await saveClient({ ...c, activity: [{ id: shortId(), at: new Date().toISOString(), kind: "payment", text: "Card saved for autopay (charged only after each month's work)" }, ...c.activity] });
        await audit("stripe", "billing.autopay_on", clientId);
      }
    }
  }

  return json({ received: true });
}
