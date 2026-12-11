import { NextResponse, type NextRequest } from "next/server";
import { admin, supabaseReady } from "@/lib/server/backend";
import { finishSignIn, safePath } from "@/lib/server/signin";

/**
 * Supabase's default sign-in email sends people back with "#access_token=…" in the address.
 * The browser can't send a fragment to the server, so <AuthFragment /> posts the token here as a
 * form; we check it with Supabase, then set our own signed cookie and redirect.
 */
export async function POST(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const from = req.headers.get("origin");
  if (from && from !== origin) return new NextResponse("Forbidden", { status: 403 });
  const form = await req.formData();
  const token = String(form.get("access_token") ?? "");
  const next = safePath(String(form.get("next") ?? ""), origin);
  const wantsCrm = next.startsWith("/crm") || next.startsWith("/login");
  const bad = (why: string) => NextResponse.redirect(new URL(`${wantsCrm ? "/login" : "/portal"}?link=${why}`, origin), 303);

  if (!supabaseReady() || !token) return bad("invalid");
  const { data, error } = await admin().auth.getUser(token);
  const email = data?.user?.email?.toLowerCase();
  if (error || !email) return bad("expired");
  return finishSignIn(email, wantsCrm, next, origin, "email", 303);
}
