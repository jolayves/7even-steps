"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { setState, useStore } from "@/lib/store";

type Step = { sel: string; title: string; body: string };

const STEPS: Step[] = [
  { sel: "[data-tour='welcome']", title: "Welcome to your CRM 👋", body: "This quick tour shows how the 7even Steps CRM runs your day. It takes about a minute, and you can replay it anytime from the Academy." },
  { sel: "[data-tour='actions']", title: "Start every day here", body: "The Action Center writes your to-do list for you: late bureau responses, rounds ready to send, client messages, missing documents and payments. Click the button on any card to handle it." },
  { sel: "[data-tour='deadlines']", title: "The bureau clock", body: "Bureaus generally get 30 days to investigate. Every dot is a dispute waiting on a bureau. Gold means due soon, red means the window has passed." },
  { sel: "[data-tour='kpis']", title: "Your business at a glance", body: "Active clients, monthly revenue, total deletions and average points gained, all updating live." },
  { sel: "[data-tour='pipeline']", title: "Pipeline", body: "Leads from your website land here automatically. Drag clients between stages as they move from onboarding to graduated." },
  { sel: "[data-tour='nav-disputes']", title: "Dispute Tracker", body: "Every item at every bureau, sorted into lanes by what it needs next. Cards move on their own as clocks run and results come in." },
  { sel: "[data-tour='nav-letters']", title: "Letters in seconds", body: "Bureau, creditor and secondary-agency letters, filled in automatically. Batch all 3 bureaus, print, then press “Mark as mailed” to start the 30-day clock." },
  { sel: "[data-tour='nav-mail']", title: "Certified Mail", body: "Every letter you mail shows up here with its USPS tracking number and green-card date. The bureau's 30 days start at delivery, so this keeps your deadlines exact and your proof organized." },
  { sel: "[data-tour='nav-calendar']", title: "Calendar", body: "Every deadline on one calendar: bureau responses, letter deliveries, tasks, payments due, and each new client's 3-day cancellation window." },
  { sel: "[data-tour='nav-automations']", title: "Automations", body: "Celebrate deletions, set day-30 follow-ups, thank clients for payments, and welcome new clients, all on autopilot." },
  { sel: "[data-tour='search']", title: "Find anything with ⌘K", body: "Press ⌘K (Ctrl+K on Windows) anywhere to jump to a client, open letters, or run an action." },
  { sel: "[data-tour='nav-learn']", title: "Keep learning", body: "The Academy has short lessons on every feature, plus credit repair basics. You're all set!" },
];

export function Tour() {
  const path = usePathname();
  const router = useRouter();
  const tourDone = useStore((s) => s.tourDone);
  const [i, setI] = useState(-1);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const start = useCallback(() => {
    if (path !== "/crm") router.push("/crm");
    setTimeout(() => setI(0), path === "/crm" ? 0 : 400);
  }, [path, router]);

  useEffect(() => {
    window.addEventListener("start-tour", start);
    return () => window.removeEventListener("start-tour", start);
  }, [start]);

  // First visit to the dashboard → offer the tour automatically.
  useEffect(() => {
    if (tourDone === undefined && path === "/crm") {
      const t = setTimeout(() => setI(0), 900);
      return () => clearTimeout(t);
    }
  }, [tourDone, path]);

  useEffect(() => {
    if (i < 0) return;
    const measure = () => {
      const el = [...document.querySelectorAll(STEPS[i].sel)].find((e) => e.getBoundingClientRect().width > 0);
      if (!el) return setRect(null);
      const r = el.getBoundingClientRect();
      const tall = r.height > window.innerHeight * 0.55;
      if (tall ? Math.abs(r.top - 24) > 4 : r.top < 80 || r.bottom > window.innerHeight - 40) {
        if (tall) window.scrollBy({ top: r.top - 24, behavior: "smooth" });
        else el.scrollIntoView({ block: "center", behavior: "smooth" });
        setTimeout(() => setRect(el.getBoundingClientRect()), 420);
      } else setRect(r);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [i]);

  if (i < 0) return null;
  const step = STEPS[i];
  const finish = () => { setI(-1); setState((s) => ({ ...s, tourDone: true })); };
  const pad = 10;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const cardW = Math.min(360, vw - 32);
  let top = vh / 2 - 100;
  let left = vw / 2 - cardW / 2;
  if (rect && i > 0) {
    const below = rect.bottom + pad + 16;
    top = below + 220 < vh ? below : Math.max(16, rect.top - pad - 236);
    left = Math.min(vw - cardW - 16, Math.max(16, rect.left + rect.width / 2 - cardW / 2));
    if (rect.height > vh * 0.55) { top = Math.max(16, vh - 300); left = vw - cardW - 24; }
    else if (rect.width < 300 && rect.left < 300) { left = rect.right + pad + 16; top = Math.max(16, Math.min(vh - 260, rect.top - 20)); }
  }

  return (
    <div className="no-print fixed inset-0 z-[70]">
      {rect && i > 0 ? (
        <div
          className="pointer-events-none absolute rounded-[22px] ring-2 ring-[color:var(--color-mustard)] transition-all duration-500"
          style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: "0 0 0 9999px rgba(11,27,58,0.55)" }}
        />
      ) : (
        <div className="absolute inset-0 bg-[rgba(11,27,58,0.55)]" />
      )}
      <div className="absolute rounded-[24px] bg-white p-6 shadow-fluid-strong transition-all duration-500" style={{ top, left, width: cardW }}>
        <div className="flex items-center justify-between">
          <span className="label">Step {i + 1} of {STEPS.length}</span>
          <button onClick={finish} className="text-[12px] text-[color:var(--color-ink-mute)] hover:text-[color:var(--color-ink)]">Skip tour</button>
        </div>
        <h3 className="display mt-2 text-[22px] leading-tight">{step.title}</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--color-ink-soft)]">{step.body}</p>
        <div className="mt-5 flex items-center justify-between">
          <div className="flex gap-1">
            {STEPS.map((_, n) => <span key={n} className={`h-1.5 rounded-full transition-all ${n === i ? "w-5 bg-[color:var(--color-terracotta)]" : "w-1.5 bg-[color:var(--color-ink-faint)]"}`} />)}
          </div>
          <div className="flex gap-2">
            {i > 0 && <button className="btn btn-ghost py-2 text-[13px]" onClick={() => setI(i - 1)}>Back</button>}
            <button className="btn btn-ink py-2 text-[13px]" onClick={() => (i === STEPS.length - 1 ? finish() : setI(i + 1))}>{i === 0 ? "Show me" : i === STEPS.length - 1 ? "Finish" : "Next"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
