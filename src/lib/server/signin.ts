import { NextResponse } from "next/server";
import { audit } from "@/lib/server/backend";
import { findClientByEmail, isTeamEmail } from "@/lib/server/data";
import { CLIENT_COOKIE, CLIENT_DAYS, DEMO_COOKIE, SESSION_COOKIE, SESSION_DAYS, createSession } from "@/lib/session";

/** Safe in-site path from a user-supplied value (never redirect off-site). */
export function safePath(raw: string | null | undefined, origin: string, fallback = "/portal") {
  try {
    const p = new URL(raw ?? fallback, origin).pathname;
    return p.startsWith("/") ? p : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Turns a verified email into our own signed session cookie: a team session for CRM sign-ins
 * (only emails on the team list) or a portal session for clients. Returns the redirect response.
 */
export async function finishSignIn(email: string, wantsCrm: boolean, next: string, origin: string, via: string, status = 307) {
  const secure = process.env.NODE_ENV === "production";
  const bad = (why: string) => NextResponse.redirect(new URL(`${wantsCrm ? "/login" : "/portal"}?link=${why}`, origin), status);
  if (wantsCrm) {
    const member = await isTeamEmail(email);
    if (!member) return bad("not-team");
    const dest = next.startsWith("/crm") ? next : "/crm";
    const res = NextResponse.redirect(new URL(dest, origin), status);
    res.cookies.delete(DEMO_COOKIE);
    res.cookies.set(SESSION_COOKIE, await createSession(email, { role: member.role, email }), { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400 });
    await audit(email, "team.signed_in", undefined, { via });
    return res;
  }
  const client = await findClientByEmail(email);
  if (!client) return bad("not-client");
  const res = NextResponse.redirect(new URL("/portal", origin), status);
  res.cookies.set(CLIENT_COOKIE, await createSession(client.id, { email }, CLIENT_DAYS), { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: CLIENT_DAYS * 86400 });
  await audit(email, "portal.signed_in", client.id, { via });
  return res;
}
