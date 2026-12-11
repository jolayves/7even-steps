import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

/** Hostnames that should open straight into the CRM (e.g. 7evensteps-crm.vercel.app). */
const isCrmHost = (host: string | null) => !!host && host.split(".")[0].endsWith("-crm");

export async function proxy(req: NextRequest) {
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const { pathname, search } = req.nextUrl;

  // CRM short link: the root goes to the dashboard (signed in) or the login page.
  if (pathname === "/" && isCrmHost(req.headers.get("host"))) {
    return NextResponse.redirect(new URL(session ? "/crm" : "/login", req.url));
  }
  if (pathname.startsWith("/crm") && !session) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (pathname === "/login" && session) return NextResponse.redirect(new URL("/crm", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/", "/crm/:path*", "/login"] };
