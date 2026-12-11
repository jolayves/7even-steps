import "server-only";
import type { Client } from "@/lib/store";
import { admin, stripe } from "./backend";

/** Finds or creates the Stripe customer for a client (one per client). */
export async function customerFor(c: Client) {
  const { data } = await admin().from("billing_customers").select("stripe_customer_id, autopay").eq("client_id", c.id).maybeSingle();
  if (data) return { id: data.stripe_customer_id as string, autopay: !!data.autopay };
  const cust = await stripe().customers.create({ email: c.email, name: c.name, phone: c.phone || undefined, metadata: { clientId: c.id } });
  await admin().from("billing_customers").insert({ client_id: c.id, stripe_customer_id: cust.id });
  return { id: cust.id, autopay: false };
}

export const shortId = () => Math.random().toString(36).slice(2, 10);
