import { currentTeam, env, json, metaReady, stripeReady, supabaseReady } from "@/lib/server/backend";

/** Which services are connected. Values are never returned, only on/off. */
export async function GET() {
  const team = await currentTeam();
  const base = { live: supabaseReady(), payments: stripeReady() };
  if (!team) return json(base);
  return json({
    ...base,
    team,
    checks: {
      database: supabaseReady(),
      storage: supabaseReady(),
      clientLogin: supabaseReady(),
      payments: stripeReady(),
      paymentWebhook: !!env.stripeWebhook,
      siteUrl: !!process.env.NEXT_PUBLIC_SITE_URL,
      ai: !!process.env.ANTHROPIC_API_KEY,
      metaLeads: metaReady(),
      sessionSecret: (process.env.SESSION_SECRET ?? "").length >= 32,
    },
  });
}
