"use client";

import { addLead } from "./store";

const KEY = "7s_attr";
const TAGS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "fbclid", "gclid"];

/** Remembers the ad/UTM tags a visitor landed with, so a form filled later still credits the ad. */
export function rememberAttribution() {
  if (typeof window === "undefined") return;
  const q = new URLSearchParams(window.location.search);
  const found = Object.fromEntries(TAGS.map((k) => [k, q.get(k) ?? ""]).filter(([, v]) => v));
  if (Object.keys(found).length) sessionStorage.setItem(KEY, JSON.stringify(found));
}

export function attribution(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

export type IntakePayload = {
  name: string; email: string; phone: string; goal: string; range: string;
  monitoring?: string; issues?: string[]; timeline?: string; consent?: boolean;
  form?: "credit-check" | "website"; website?: string;
};

/**
 * Sends a prospect's form to the CRM. When the site isn't connected to the database
 * (demo / local preview) the lead is kept in this browser's demo CRM instead.
 */
export async function submitIntake(p: IntakePayload): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const r = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...p, attribution: attribution() }) });
    if (r.ok) return { ok: true };
    if (r.status !== 503) {
      const j = await r.json().catch(() => ({}));
      return { ok: false, error: j.error ?? "Something went wrong. Please try again." };
    }
  } catch {
    /* offline or no server: fall through to demo storage */
  }
  addLead({
    name: p.name, email: p.email, phone: p.phone, goal: p.goal, range: p.range,
    ...(p.monitoring ? { monitoring: p.monitoring } : {}),
    ...(p.issues?.length ? { issues: p.issues } : {}),
    ...(p.timeline ? { timeline: p.timeline } : {}),
    source: p.form === "credit-check" ? "credit-check" : "website",
  });
  return { ok: true };
}
