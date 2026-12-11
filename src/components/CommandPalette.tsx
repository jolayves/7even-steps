"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { avgScore, useStore } from "@/lib/store";

type Cmd = { id: string; label: string; hint?: string; group: string; icon: string; run: () => void };

/** ⌘K / Ctrl+K: jump anywhere, find any client, run any action. */
export function CommandPalette() {
  const router = useRouter();
  const clients = useStore((s) => s.clients);
  const leads = useStore((s) => s.leads);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-palette", onOpen);
    };
  }, []);
  useEffect(() => {
    if (open) {
      setQ("");
      setSel(0);
      setTimeout(() => input.current?.focus(), 10);
    }
  }, [open]);

  const go = (href: string) => () => router.push(href);
  const cmds: Cmd[] = useMemo(
    () => [
      { id: "p-dash", label: "Dashboard", group: "Go to", icon: "⌂", run: go("/crm") },
      { id: "p-disputes", label: "Dispute Tracker", group: "Go to", icon: "◷", run: go("/crm/disputes") },
      { id: "p-clients", label: "Clients", group: "Go to", icon: "◉", run: go("/crm/clients") },
      { id: "p-billing", label: "Get Paid (billing run)", group: "Go to", icon: "$", run: go("/crm/billing") },
      { id: "p-team", label: "Team · credit specialists", group: "Go to", icon: "◎", run: go("/crm/team") },
      { id: "p-leads", label: "Leads", group: "Go to", icon: "★", run: go("/crm/leads") },
      { id: "p-letters", label: "Letters", group: "Go to", icon: "✉", run: go("/crm/letters") },
      { id: "p-mail", label: "Certified Mail · tracking numbers", group: "Go to", icon: "✉", run: go("/crm/mail") },
      { id: "p-cal", label: "Calendar · deadlines", group: "Go to", icon: "▦", run: go("/crm/calendar") },
      { id: "p-tasks", label: "Tasks", group: "Go to", icon: "✓", run: go("/crm/tasks") },
      { id: "p-analytics", label: "Analytics", group: "Go to", icon: "↗", run: go("/crm/analytics") },
      { id: "p-auto", label: "Automations", group: "Go to", icon: "⚡", run: go("/crm/automations") },
      { id: "p-learn", label: "Academy · learn the CRM", group: "Go to", icon: "🎓", run: go("/crm/learn") },
      { id: "a-new", label: "New client", group: "Actions", icon: "+", run: go("/crm/clients?new=1") },
      { id: "a-tour", label: "Take the guided tour", group: "Actions", icon: "✦", run: () => { router.push("/crm"); setTimeout(() => window.dispatchEvent(new Event("start-tour")), 350); } },
      ...clients.flatMap((c) => [
        { id: `c-${c.id}`, label: c.name, hint: `${avgScore(c)} avg · ${c.email}`, group: "Clients", icon: "◉", run: go(`/crm/clients/${c.id}`) },
        { id: `l-${c.id}`, label: `Letters for ${c.name}`, group: "Actions", icon: "✉", run: go(`/crm/letters?client=${c.id}`) },
        { id: `r-${c.id}`, label: `Progress report · ${c.name}`, group: "Actions", icon: "📈", run: go(`/crm/clients/${c.id}/report`) },
        { id: `u-${c.id}`, label: `Credit profile · ${c.name}`, hint: "Utilization & score factors", group: "Actions", icon: "%", run: go(`/crm/clients/${c.id}?tab=profile`) },
        { id: `k-${c.id}`, label: `Compliance file · ${c.name}`, hint: "CROA checklist", group: "Actions", icon: "⚖", run: go(`/crm/clients/${c.id}?tab=compliance`) },
      ]),
      ...leads.filter((l) => l.status !== "converted").map((l) => ({ id: `ld-${l.id}`, label: l.name, hint: `Lead · ${l.goal}`, group: "Leads", icon: "★", run: go("/crm/leads") })),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clients, leads]
  );

  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const results = (terms.length ? cmds.filter((c) => terms.every((t) => (c.label + " " + (c.hint ?? "") + " " + c.group).toLowerCase().includes(t))) : cmds.filter((c) => c.group !== "Actions" || !c.id.startsWith("l-") && !c.id.startsWith("r-"))).slice(0, 12);
  const groups = [...new Set(results.map((r) => r.group))];

  if (!open) return null;
  const run = (c: Cmd) => { c.run(); setOpen(false); };

  return (
    <div className="no-print fixed inset-0 z-[60] flex items-start justify-center bg-[rgba(11,27,58,0.35)] px-4 pt-[12vh] backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div className="w-full max-w-xl overflow-hidden rounded-[24px] border border-white/60 bg-white shadow-fluid-strong" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-[color:var(--color-line)] px-5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8693ad" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input
            ref={input}
            value={q}
            onChange={(e) => { setQ(e.target.value); setSel(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
              if (e.key === "Enter" && results[sel]) run(results[sel]);
            }}
            placeholder="Search clients, pages, actions…"
            className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[color:var(--color-ink-mute)]"
          />
          <kbd className="rounded-md border border-[color:var(--color-line-strong)] px-1.5 text-[11px] text-[color:var(--color-ink-mute)]">esc</kbd>
        </div>
        <div className="max-h-[420px] overflow-y-auto p-2">
          {results.length === 0 && <p className="p-8 text-center text-[14px] text-[color:var(--color-ink-mute)]">No matches.</p>}
          {groups.map((g) => (
            <div key={g} className="mb-1">
              <div className="label px-3 pb-1 pt-2">{g}</div>
              {results.filter((r) => r.group === g).map((r) => {
                const i = results.indexOf(r);
                return (
                  <button
                    key={r.id}
                    onMouseEnter={() => setSel(i)}
                    onClick={() => run(r)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] ${i === sel ? "bg-[color:var(--color-ink)] text-white" : ""}`}
                  >
                    <span className={`flex h-7 w-7 items-center justify-center rounded-lg text-[13px] ${i === sel ? "bg-white/15" : "bg-[color:var(--color-paper)]"}`}>{r.icon}</span>
                    <span className="flex-1">{r.label}</span>
                    {r.hint && <span className={`text-[12px] ${i === sel ? "text-white/60" : "text-[color:var(--color-ink-mute)]"}`}>{r.hint}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex gap-4 border-t border-[color:var(--color-line)] px-5 py-2.5 text-[11px] text-[color:var(--color-ink-mute)]">
          <span>↑↓ navigate</span><span>↵ open</span><span>⌘K toggle</span>
        </div>
      </div>
    </div>
  );
}
