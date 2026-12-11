import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { cookies, headers } from "next/headers";
import { CLIENT_COOKIE, DEMO_COOKIE, SESSION_COOKIE, verifySession } from "@/lib/session";

/* ─────────────── Which services are connected (by env vars only; never exposes values) ─────────────── */

export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseService: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  stripeSecret: process.env.STRIPE_SECRET_KEY ?? "",
  stripeWebhook: process.env.STRIPE_WEBHOOK_SECRET ?? "",
  metaAppSecret: process.env.META_APP_SECRET ?? "",
  metaVerifyToken: process.env.META_VERIFY_TOKEN ?? "",
  metaPageToken: process.env.META_PAGE_TOKEN ?? "",
};

/** Facebook/Instagram lead ads: all three are needed to verify, accept and read leads. */
export const metaReady = () => !!(env.metaAppSecret && env.metaVerifyToken && env.metaPageToken);

export const supabaseReady = () => !!(env.supabaseUrl && env.supabaseAnon && env.supabaseService);
export const stripeReady = () => !!env.stripeSecret;

export const BUCKET = "client-docs";
export const MAX_FILE = 10 * 1024 * 1024;
export const FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/heic", "image/heif", "image/webp"];

/** Public site URL, for magic links and Stripe return URLs. */
export async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3014";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/* ─────────────── Clients ─────────────── */

let _admin: SupabaseClient | null = null;
/** Service-role client. Server only: it bypasses RLS, so every caller must check the session first. */
export function admin() {
  if (!supabaseReady()) throw new Error("Supabase isn't connected");
  return (_admin ??= createClient(env.supabaseUrl, env.supabaseService, { auth: { persistSession: false, autoRefreshToken: false } }));
}

/** Anon client for sending and verifying magic links (no session is stored server-side). */
export function anon() {
  return createClient(env.supabaseUrl, env.supabaseAnon, { auth: { persistSession: false, autoRefreshToken: false, flowType: "implicit" } });
}

let _stripe: Stripe | null = null;
export function stripe() {
  if (!stripeReady()) throw new Error("Stripe isn't connected");
  return (_stripe ??= new Stripe(env.stripeSecret));
}

/* ─────────────── Who is calling ─────────────── */

export type Team = { email: string; role: "owner" | "staff" };

/** A signed-in, non-demo team member, or null. */
export async function currentTeam(): Promise<Team | null> {
  const jar = await cookies();
  const s = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!s || s.sub === "demo" || jar.get(DEMO_COOKIE)) return null;
  return { email: s.email ?? s.sub, role: s.role ?? "owner" };
}

/** The signed-in portal client's id + email, or null. */
export async function currentClient(): Promise<{ id: string; email: string } | null> {
  const s = await verifySession((await cookies()).get(CLIENT_COOKIE)?.value);
  return s && s.email ? { id: s.sub, email: s.email } : null;
}

export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (error: string, status = 400) => json({ error }, status);

/* ─────────────── Audit trail ─────────────── */

export async function audit(actor: string, action: string, target?: string, detail: Record<string, unknown> = {}) {
  if (!supabaseReady()) return;
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
  await admin().from("audit_log").insert({ actor, action, target: target ?? null, detail, ip });
}

/** Simple in-memory throttle per key (best effort on serverless; Supabase also rate-limits emails). */
const hits = new Map<string, number[]>();
export function throttle(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  return list.length > max;
}
