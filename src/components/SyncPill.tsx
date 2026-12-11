"use client";

import { useSync } from "@/lib/live";

const META = {
  checking: { dot: "#9aa3b5", text: "Connecting…" },
  demo: { dot: "#d9b764", text: "Demo data" },
  loading: { dot: "#9aa3b5", text: "Loading…" },
  saving: { dot: "#d9b764", text: "Saving…" },
  saved: { dot: "#22a37a", text: "All changes saved" },
  offline: { dot: "#c2394d", text: "Offline · will retry" },
  error: { dot: "#c2394d", text: "Couldn't save · retrying" },
} as const;

/** Live save status: green when everything is safely in the database. */
export function SyncPill({ dark = false }: { dark?: boolean }) {
  const { status } = useSync();
  const m = META[status];
  return (
    <span className={`inline-flex items-center gap-2 text-[11px] ${dark ? "text-white/60" : "text-[color:var(--color-ink-mute)]"}`} title="Saved to an encrypted database">
      <span className={`h-1.5 w-1.5 rounded-full ${status === "saving" ? "animate-pulse" : ""}`} style={{ background: m.dot }} />
      {m.text}
      {status === "saved" && <span aria-hidden>· 🔒</span>}
    </span>
  );
}
