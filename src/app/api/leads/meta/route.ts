import { leadFromMeta, leadgenIds, type MetaLead } from "@/lib/leads";
import { audit, env, fail, json, metaReady, supabaseReady } from "@/lib/server/backend";
import { saveInboundLeads } from "@/lib/server/leads";
import { validSignature } from "@/lib/metaSignature";

/**
 * Facebook + Instagram lead ads → CRM leads, in real time.
 *
 * Setup (Meta app → Webhooks → Page → subscribe to "leadgen"):
 *   Callback URL  https://<site>/api/leads/meta
 *   Verify token  META_VERIFY_TOKEN (any long random string, same value in both places)
 * Env:  META_APP_SECRET (signs each delivery), META_PAGE_TOKEN (long-lived Page token with
 *       leads_retrieval, pages_manage_ads, pages_read_engagement, pages_show_list, ads_management).
 */
const GRAPH = "https://graph.facebook.com/v26.0";
const FIELDS = "id,created_time,field_data,ad_name,campaign_name,form_id,platform";

/** Meta calls this once to confirm the callback URL. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (q.get("hub.mode") === "subscribe" && env.metaVerifyToken && q.get("hub.verify_token") === env.metaVerifyToken) {
    return new Response(q.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return fail("Forbidden", 403);
}

export async function POST(req: Request) {
  if (!metaReady() || !supabaseReady()) return fail("Not configured", 503);
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"), env.metaAppSecret)) return fail("Bad signature", 401);
  const ids = leadgenIds(JSON.parse(raw || "{}"));

  const leads = [];
  for (const { leadId, pageId } of ids) {
    try {
      const r = await fetch(`${GRAPH}/${encodeURIComponent(leadId)}?fields=${FIELDS}&access_token=${encodeURIComponent(env.metaPageToken)}`, { cache: "no-store" });
      if (!r.ok) {
        await audit("meta", "lead.fetch_failed", leadId, { status: r.status });
        continue;
      }
      leads.push(leadFromMeta((await r.json()) as MetaLead, { page: pageId }));
    } catch {
      await audit("meta", "lead.fetch_failed", leadId);
    }
  }
  const added = await saveInboundLeads(leads);
  if (ids.length) await audit("meta", "lead.received", undefined, { delivered: ids.length, added });
  // Always 200 once verified, so Meta doesn't retry deliveries we've already handled.
  return json({ received: ids.length, added });
}
