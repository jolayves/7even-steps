import { NextResponse, type NextRequest } from "next/server";
import { anon, supabaseReady } from "@/lib/server/backend";
import { finishSignIn, safePath } from "@/lib/server/signin";

/**
 * Where a custom (branded) sign-in email lands, once custom SMTP lets us edit the templates:
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}
 * Supabase's default email (free tier) is handled by /api/auth/session instead.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const next = safePath(url.searchParams.get("next"), url.origin);
  const wantsCrm = next.startsWith("/crm") || next.startsWith("/login");
  const bad = (why: string) => NextResponse.redirect(new URL(`${wantsCrm ? "/login" : "/portal"}?link=${why}`, url.origin));

  const tokenHash = url.searchParams.get("token_hash");
  if (!supabaseReady() || !tokenHash) return bad("invalid");
  const { data, error } = await anon().auth.verifyOtp({ token_hash: tokenHash, type: "email" });
  const email = data?.user?.email?.toLowerCase();
  if (error || !email) return bad("expired");
  return finishSignIn(email, wantsCrm, next, url.origin, "link");
}
