import Link from "next/link";
import type { Metadata } from "next";
import { BRAND } from "@/lib/brand";
import { Logo } from "@/components/Logo";
import { LoginForm } from "@/components/LoginForm";
import { demoLogin } from "./actions";
import { MotionBackground } from "@/components/MotionBackground";
import { TeamLinkLogin } from "@/components/TeamLinkLogin";
import { supabaseReady } from "@/lib/server/backend";

const LINK_ERR: Record<string, string> = {
  expired: "That sign-in link expired or was already used. Request a new one.",
  invalid: "That sign-in link isn't valid. Request a new one.",
  "not-team": "That email isn't on the team. Ask Toni to add you in Settings & Security.",
};

const CRM_DESC = "The 7even Steps team workspace: clients, disputes, bureau deadlines and AI-written letters, all in one place.";
export const metadata: Metadata = {
  title: `CRM · ${BRAND.name}`,
  description: CRM_DESC,
  robots: { index: false },
  openGraph: { type: "website", url: "https://7evensteps-crm.vercel.app", siteName: BRAND.name, title: `${BRAND.short} CRM · Run the whole business here.`, description: CRM_DESC },
  twitter: { card: "summary_large_image", title: `${BRAND.short} CRM · Run the whole business here.`, description: CRM_DESC },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; link?: string }> }) {
  const { next, link } = await searchParams;
  const live = supabaseReady();
  const safeNext = next && next.startsWith("/crm") ? next : "/crm";

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4 sm:p-8">
      <MotionBackground calm />
      <div className="card-elev shadow-fluid-strong relative grid w-full max-w-5xl overflow-hidden rounded-[36px] lg:grid-cols-[1.05fr_1fr]">
        {/* Visual panel */}
        <div className="relative hidden overflow-hidden bg-[color:var(--color-ink)] p-10 text-[color:var(--color-paper)] lg:flex lg:flex-col">
          <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[color:var(--color-terracotta)] opacity-40 blur-3xl breathe" />
          <div className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-[color:var(--color-mustard)] opacity-20 blur-3xl breathe" style={{ animationDelay: "2s" }} />
          <div className="pointer-events-none absolute right-10 top-24 h-64 w-64 rounded-full border border-dashed border-white/15 mb-arc-spin-fast" />
          <Link href="/" className="relative text-[color:var(--color-paper)]"><Logo size={30} /></Link>
          <div className="relative mt-auto">
            <div className="flex items-end gap-2.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className="bar-rise w-7 rounded-t-lg" style={{ height: 22 + i * 18, animationDelay: `${i * 0.25}s`, background: i === 6 ? "var(--color-mustard)" : `rgba(255,255,255,${0.12 + i * 0.07})` }} />
              ))}
            </div>
            <h2 className="display mt-10 text-[44px] leading-[1.02]">Run the whole<br /><span className="display-italic text-[color:var(--color-mustard)]">business here.</span></h2>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed opacity-70">Clients, disputes, bureau deadlines, letters and billing, all in one secure workspace.</p>
          </div>
        </div>

        {/* Form panel */}
        <div className="flex flex-col justify-center p-8 sm:p-12">
          <Link href="/" className="mb-10 lg:hidden"><Logo size={30} /></Link>
          <div className="label flex items-center gap-2">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>
            CRM · Team access
          </div>
          <h1 className="display mt-3 text-[40px] leading-none">Welcome back.</h1>
          <p className="mt-3 text-[15px] text-[color:var(--color-ink-soft)]">Sign in to the {BRAND.short} CRM.</p>
          {link && LINK_ERR[link] && <p className="mt-5 rounded-xl bg-[color:var(--color-terracotta-soft)]/60 px-4 py-3 text-[13px] text-[color:var(--color-terracotta-deep)]">{LINK_ERR[link]}</p>}
          <LoginForm next={safeNext} />
          {live && <TeamLinkLogin next={safeNext} />}
          <form action={demoLogin} className="mt-5">
            <button className="flex w-full items-center justify-between rounded-2xl border border-dashed border-[color:var(--color-line-strong)] px-5 py-4 text-left transition hover:bg-white/60">
              <span>
                <span className="label block">Just looking?</span>
                <span className="mt-1 block text-[14px]">Preview the demo CRM with sample clients</span>
              </span>
              <span className="text-[color:var(--color-terracotta)]">→</span>
            </button>
          </form>
          <p className="mt-8 text-[13px] text-[color:var(--color-ink-mute)]">
            Are you a client? <Link href="/portal" className="text-[color:var(--color-terracotta-deep)] underline underline-offset-4">Go to the client portal →</Link>
          </p>
          <p className="mt-2 text-[12px] text-[color:var(--color-ink-mute)]">Trouble signing in? {BRAND.phone}</p>
        </div>
      </div>
    </div>
  );
}
