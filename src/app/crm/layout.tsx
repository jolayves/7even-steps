"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { deriveActions, resetDemo, useStore } from "@/lib/store";
import { mailLog } from "@/lib/pro";
import { Logo } from "@/components/Logo";
import { MotionBackground } from "@/components/MotionBackground";
import { CommandPalette } from "@/components/CommandPalette";
import { Tour } from "@/components/Tour";
import { logout } from "@/app/login/actions";
import { useSyncExternalStore } from "react";
import { useLiveCrm, useSync } from "@/lib/live";
import { SyncPill } from "@/components/SyncPill";

const NAV = [
  { href: "/crm", label: "Dashboard", tour: "nav-dashboard", icon: "M3 12l9-8 9 8M5 10v10h14V10" },
  { href: "/crm/disputes", label: "Dispute Tracker", tour: "nav-disputes", icon: "M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18" },
  { href: "/crm/clients", label: "Clients", tour: "nav-clients", icon: "M16 20v-2a4 4 0 00-8 0v2M12 11a3 3 0 100-6 3 3 0 000 6M20 20v-1.5a3 3 0 00-2.2-2.9M4 20v-1.5a3 3 0 012.2-2.9" },
  { href: "/crm/billing", label: "Get Paid", tour: "nav-billing", icon: "M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" },
  { href: "/crm/team", label: "Team", tour: "nav-team", icon: "M17 20v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M10 10a4 4 0 100-8 4 4 0 000 8M21 20v-2a4 4 0 00-3-3.9M16 2.1a4 4 0 010 7.8" },
  { href: "/crm/leads", label: "Leads", tour: "nav-leads", icon: "M4 6h16M4 12h10M4 18h6" },
  { href: "/crm/letters", label: "Letters", tour: "nav-letters", icon: "M4 5h16v14H4zM4 6l8 7 8-7" },
  { href: "/crm/mail", label: "Certified Mail", tour: "nav-mail", icon: "M3 8l9 6 9-6M3 8v10h18V8M3 8l9-5 9 5" },
  { href: "/crm/calendar", label: "Calendar", tour: "nav-calendar", icon: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" },
  { href: "/crm/tasks", label: "Tasks", tour: "nav-tasks", icon: "M9 11l2 2 4-4M5 4h14v16H5z" },
  { href: "/crm/analytics", label: "Analytics", tour: "nav-analytics", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
  { href: "/crm/automations", label: "Automations", tour: "nav-automations", icon: "M13 2L4 14h7l-1 8 9-12h-7z" },
  { href: "/crm/learn", label: "Academy", tour: "nav-learn", icon: "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5" },
  { href: "/crm/settings", label: "Settings & Security", tour: "nav-settings", icon: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM9 12l2 2 4-4" },
];

export default function CrmLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  useLiveCrm();
  const sync = useSync();
  const live = sync.status !== "demo" && sync.status !== "checking";
  const me = sync.info?.team;
  const isDemo = useSyncExternalStore(() => () => {}, () => document.cookie.includes("7s_demo=1"), () => false);
  const newLeads = useStore((s) => s.leads.filter((l) => l.status === "new").length);
  const openTasks = useStore((s) => s.tasks.filter((t) => !t.done).length);
  const late = useStore((s) => deriveActions(s).filter((a) => a.kind === "overdue" || a.kind === "next-round").length);
  const untracked = useStore((s) => mailLog(s).filter((m) => m.open && !m.meta.tracking).length);
  const badge: Record<string, number> = { "/crm/leads": newLeads, "/crm/tasks": openTasks, "/crm/disputes": late, "/crm/mail": untracked };

  return (
    <div className="relative min-h-screen lg:pl-[264px]">
      <MotionBackground calm />

      <aside className="no-print fixed inset-y-3 left-3 z-30 hidden w-[240px] flex-col overflow-hidden rounded-[28px] bg-[color:var(--color-ink)] p-5 text-white shadow-fluid-strong lg:flex">
        <div className="pointer-events-none absolute -left-20 -top-20 h-60 w-60 rounded-full bg-[color:var(--color-terracotta)] opacity-30 blur-3xl breathe" />
        <div className="pointer-events-none absolute -bottom-24 -right-20 h-60 w-60 rounded-full bg-[color:var(--color-mustard)] opacity-15 blur-3xl" />
        <Link href="/" className="relative px-1 pt-1 text-white"><Logo size={26} /></Link>
                <button data-tour="search" onClick={() => window.dispatchEvent(new Event("open-palette"))} className="relative mt-6 flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5 text-left text-[13px] text-white/55 transition hover:bg-white/10">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <span className="flex-1">Search…</span>
          <kbd className="rounded-md border border-white/15 px-1.5 text-[10px]">⌘K</kbd>
        </button>
        <nav className="relative mt-3 -mr-2 grid min-h-0 gap-0.5 overflow-y-auto pr-2">
          {NAV.map((n) => {
            const active = n.href === "/crm" ? path === "/crm" : path.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                data-tour={n.tour}
                className={`group flex items-center gap-3 rounded-2xl px-3 py-2 text-[14px] transition ${
                  active ? "bg-white text-[color:var(--color-ink)] shadow-fluid" : "text-white/65 hover:bg-white/10 hover:text-white"
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={n.icon} /></svg>
                <span className="flex-1">{n.label}</span>
                {badge[n.href] ? (
                  <span className={`rounded-full px-2 text-[11px] ${active ? "bg-[color:var(--color-ink)] text-white" : "bg-[color:var(--color-mustard)] text-[color:var(--color-ink)]"}`}>{badge[n.href]}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="relative mt-auto">
          <button onClick={() => window.dispatchEvent(new Event("start-tour"))} className="glass-dark flex w-full items-center gap-3 rounded-2xl p-3 text-left transition hover:bg-white/15">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#d9b764] to-[#c9a24c] text-[13px] text-[color:var(--color-ink)]">✦</span>
            <span className="leading-tight"><span className="block text-[13px] font-medium">Take the tour</span><span className="block text-[11px] text-white/55">1-minute walkthrough</span></span>
          </button>
          {live ? (
            <div className="mt-2 px-1"><SyncPill dark /></div>
          ) : (
            <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-white/45">
              <span>Demo data · this browser only</span>
              <button onClick={() => confirm("Reset all demo data?") && resetDemo()} className="text-[color:var(--color-mustard)] underline underline-offset-2">Reset</button>
            </div>
          )}
          <div className="mt-4 flex items-center gap-3 px-1">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#d9b764] to-[#c9a24c] text-[12px] font-semibold text-[color:var(--color-ink)]">TB</span>
            <div className="leading-tight">
              <div className="max-w-[120px] truncate text-[13px] font-medium">{me && me.role !== "owner" ? me.email : BRAND.founder}</div>
              <div className="text-[11px] text-white/50">{me?.role === "staff" ? "Team" : "Owner"}</div>
            </div>
            <form action={logout} className="ml-auto">
              <button title="Sign out" aria-label="Sign out" className="flex h-8 w-8 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11" /></svg>
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile top nav */}
      <div className="no-print glass sticky top-0 z-30 flex items-center gap-2 overflow-x-auto px-4 py-3 lg:hidden">
        <Link href="/" className="mr-2 shrink-0"><Logo size={24} wordmark={false} /></Link>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] ${(n.href === "/crm" ? path === "/crm" : path.startsWith(n.href)) ? "bg-[color:var(--color-ink)] text-[color:var(--color-paper)]" : "text-[color:var(--color-ink-soft)]"}`}>{n.label}</Link>
        ))}
        <form action={logout} className="shrink-0"><button className="rounded-full px-3 py-1.5 text-[13px] text-[color:var(--color-ink-mute)]">Sign out</button></form>
      </div>

      <main className="mx-auto max-w-[1200px] px-5 pb-20 pt-8 lg:px-10" data-tour="welcome">
        {isDemo && (
          <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[color:var(--color-mustard)]/40 bg-[color:var(--color-mustard-soft)]/70 px-4 py-3 text-[13px]">
            <span><span className="font-semibold">Demo mode.</span> You&apos;re exploring with sample clients. Changes stay in this browser only.</span>
            <form action={logout}><button className="font-medium text-[color:var(--color-terracotta-deep)] underline underline-offset-4">Exit demo · team sign-in →</button></form>
          </div>
        )}
        {sync.status === "checking" || sync.status === "loading" ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-[14px] text-[color:var(--color-ink-mute)]">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-[color:var(--color-line-strong)] border-t-[color:var(--color-terracotta)]" />
            {sync.status === "loading" ? "Loading your clients securely…" : ""}
          </div>
        ) : (
          children
        )}
      </main>
      <CommandPalette />
      <Tour />
    </div>
  );
}
