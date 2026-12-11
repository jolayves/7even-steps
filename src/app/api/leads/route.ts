import { leadFromIntake, type IntakeInput } from "@/lib/leads";
import { audit, fail, json, supabaseReady, throttle } from "@/lib/server/backend";
import { saveInboundLeads } from "@/lib/server/leads";
import { headers } from "next/headers";

/**
 * Public intake: the website form and the free credit check-up post here.
 * No sign-in (these are prospects), so it is throttled per IP, has a honeypot field,
 * and only ever adds a lead; it can't read or change anything.
 */
export async function POST(req: Request) {
  if (!supabaseReady()) return fail("Not available", 503);
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (throttle(`lead:${ip}`, 5, 10 * 60_000)) return fail("Too many submissions. Please try again in a few minutes.", 429);
  const body = (await req.json().catch(() => null)) as (IntakeInput & { website?: string }) | null;
  if (!body) return fail("Bad request");
  if (body.website) return json({ ok: true }); // honeypot: bots fill every field; pretend it worked
  const r = leadFromIntake(body);
  if ("error" in r) return fail(r.error);
  try {
    await saveInboundLeads([r.lead]);
  } catch {
    return fail("We couldn't save that. Please try again.", 500);
  }
  await audit("public", "lead.received", undefined, { source: r.lead.source, campaign: r.lead.attribution?.utm_campaign });
  return json({ ok: true });
}
