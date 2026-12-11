// Signed session tokens (HMAC-SHA256 via Web Crypto) — works in proxy and server actions.
export const SESSION_COOKIE = "7s_session";
export const SESSION_DAYS = 7;
export const DEMO_COOKIE = "7s_demo";
/** Client portal session (magic-link sign-in). Separate from the team cookie. */
export const CLIENT_COOKIE = "7s_client";
export const CLIENT_DAYS = 14;

export type Payload = { sub: string; exp: number; role?: "owner" | "staff"; email?: string };

const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer | Uint8Array) =>
  Buffer.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf)).toString("base64url");

async function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET missing or too short");
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function createSession(sub: string, extra: Omit<Payload, "sub" | "exp"> = {}, days = SESSION_DAYS) {
  const payload: Payload = { sub, exp: Date.now() + days * 864e5, ...extra };
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign("HMAC", await key(), enc.encode(body));
  return `${body}.${b64url(sig)}`;
}

export async function verifySession(token: string | undefined): Promise<Payload | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(), Buffer.from(sig, "base64url"), enc.encode(body));
    if (!ok) return null;
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    return p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}
