"use client";

import Link from "next/link";
import { AUTOMATION_META, setState, timeAgo, useStore } from "@/lib/store";
import { PageHead } from "@/components/PageHead";

const FLOW: Record<string, [string, string]> = {
  notifyOnDelete: ["Item marked Deleted", "Message client in portal"],
  followUpOnMail: ["Letters marked mailed", "Task on day 30"],
  thankOnPayment: ["Invoice marked Paid", "Send thank-you"],
  welcomeOnConvert: ["Lead becomes client", "Welcome + doc checklist"],
};

export default function AutomationsPage() {
  const auto = useStore((s) => s.automations);
  const runs = useStore((s) =>
    s.clients.flatMap((c) => (c.activity ?? []).filter((a) => a.kind === "auto").map((a) => ({ ...a, client: c }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12)
  );

  return (
    <>
      <PageHead eyebrow="Work that does itself" title="Automations" />
      <div className="grid gap-4 md:grid-cols-2">
        {AUTOMATION_META.map((m) => {
          const on = auto[m.key];
          const [trigger, action] = FLOW[m.key];
          return (
            <div key={m.key} className={`card-elev relative overflow-hidden p-6 transition ${on ? "" : "opacity-70"}`}>
              {on && <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-[color:var(--color-terracotta-soft)] blur-2xl breathe" />}
              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <h3 className="display text-xl">{m.title}</h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[color:var(--color-ink-soft)]">{m.body}</p>
                </div>
                <button
                  role="switch"
                  aria-checked={on}
                  onClick={() => setState((s) => ({ ...s, automations: { ...s.automations, [m.key]: !on } }))}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-[color:var(--color-terracotta)]" : "bg-[color:var(--color-ink-faint)]"}`}
                >
                  <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-6" : "left-1"}`} />
                </button>
              </div>
              <div className="relative mt-5 flex items-center gap-3 text-[12.5px]">
                <span className="rounded-full border border-[color:var(--color-line-strong)] bg-white px-3 py-1.5">⚑ {trigger}</span>
                <svg width="40" height="10" viewBox="0 0 40 10" aria-hidden><path className={on ? "flow" : ""} d="M0 5 H34" stroke="#2b59c3" strokeWidth="2" /><path d="M32 1 L38 5 L32 9" fill="none" stroke="#2b59c3" strokeWidth="2" /></svg>
                <span className="rounded-full bg-[color:var(--color-ink)] px-3 py-1.5 text-white">⚡ {action}</span>
              </div>
            </div>
          );
        })}
      </div>

      <h2 className="display mb-4 mt-10 text-2xl">Recent runs</h2>
      <div className="card-elev p-3">
        {runs.length === 0 && <p className="p-8 text-center text-[color:var(--color-ink-mute)]">Automations will log here when they fire.</p>}
        {runs.map((r) => (
          <Link key={r.id} href={`/crm/clients/${r.client.id}?tab=timeline`} className="row-hover flex items-center gap-4 rounded-2xl px-4 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[color:var(--color-mustard-soft)] text-[13px]">⚡</span>
            <span className="flex-1 text-[14px]">{r.text.replace("Automation: ", "").replace(/^./, (m) => m.toUpperCase())} <span className="text-[color:var(--color-ink-mute)]">· {r.client.name}</span></span>
            <span className="text-[12px] text-[color:var(--color-ink-mute)]">{timeAgo(r.at)}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
