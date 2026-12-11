"use client";

import { useEffect, useSyncExternalStore } from "react";
import { absorbClients, absorbLeads, emptyState, getState, hydrate, onChange, storeMode, type Client, type State } from "./store";

/* Live sync for the CRM: loads the team's data from the server, saves every change a moment later,
   and pulls in what clients send from their portal. In demo mode none of this runs. */

export type SyncStatus = "checking" | "demo" | "loading" | "saved" | "saving" | "offline" | "error";
export type Status = {
  live: boolean;
  payments: boolean;
  team?: { email: string; role: "owner" | "staff" };
  checks?: Record<string, boolean>;
};

let status: SyncStatus = "checking";
let info: Status | null = null;
let lastSaved: string | null = null;
const subs = new Set<() => void>();
const set = (s: SyncStatus) => {
  status = s;
  if (s === "saved") lastSaved = new Date().toISOString();
  subs.forEach((f) => f());
};

export function useSync() {
  const s = useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => status,
    () => "checking" as SyncStatus,
  );
  return { status: s, info, lastSaved };
}

export async function fetchStatus(): Promise<Status> {
  const r = await fetch("/api/status", { cache: "no-store" });
  return r.json();
}

let started = false;
const dirty = new Set<string>();
let wsDirty = false;
let timer: ReturnType<typeof setTimeout> | null = null;

async function push() {
  timer = null;
  const st = getState();
  const clients = st.clients.filter((c) => dirty.has(c.id));
  const body: { clients?: Client[]; workspace?: Partial<State> } = {};
  if (clients.length) body.clients = clients;
  if (wsDirty) body.workspace = st;
  dirty.clear();
  wsDirty = false;
  if (!body.clients && !body.workspace) return;
  set("saving");
  try {
    const r = await fetch("/api/crm/state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { clients: Client[] };
    absorbClients(j.clients ?? []);
    set("saved");
  } catch {
    clients.forEach((c) => dirty.add(c.id));
    if (body.workspace) wsDirty = true;
    set(navigator.onLine ? "error" : "offline");
    timer = setTimeout(push, 5000);
  }
}

async function pull() {
  if (timer || dirty.size || wsDirty) return; // never overwrite unsaved work
  try {
    const r = await fetch("/api/crm/state", { cache: "no-store" });
    if (!r.ok) return;
    const j = (await r.json()) as { clients: Client[]; workspace?: Partial<State> | null };
    absorbClients(j.clients);
    absorbLeads(j.workspace?.leads); // new website / check-up / Meta ad leads
  } catch {}
}

/** Mount once in the CRM layout. */
export function useLiveCrm() {
  useEffect(() => {
    if (started) return;
    started = true;
    let stopChange = () => {};
    let poll: ReturnType<typeof setInterval> | null = null;
    (async () => {
      try {
        info = await fetchStatus();
      } catch {
        return set("demo");
      }
      if (!info.live || !info.team) return set("demo");
      set("loading");
      const r = await fetch("/api/crm/state", { cache: "no-store" });
      if (!r.ok) return set("error");
      const j = (await r.json()) as { clients: Client[]; workspace: Partial<State> | null };
      const base = emptyState();
      hydrate({ ...base, ...(j.workspace ?? {}), clients: j.clients, portalClientId: null });
      set("saved");
      stopChange = onChange((prev, next) => {
        if (storeMode() !== "remote") return;
        const before = new Map(prev.clients.map((c) => [c.id, c]));
        for (const c of next.clients) if (before.get(c.id) !== c) dirty.add(c.id);
        const { clients: _a, ...pw } = prev;
        const { clients: _b, ...nw } = next;
        if (Object.keys(nw).some((k) => (pw as Record<string, unknown>)[k] !== (nw as Record<string, unknown>)[k])) wsDirty = true;
        if (timer) clearTimeout(timer);
        set("saving");
        timer = setTimeout(push, 700);
      });
      poll = setInterval(pull, 20_000);
      window.addEventListener("focus", pull);
    })();
    const warn = (e: BeforeUnloadEvent) => {
      if (timer || dirty.size) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      stopChange();
      if (poll) clearInterval(poll);
      window.removeEventListener("focus", pull);
      window.removeEventListener("beforeunload", warn);
      started = false;
    };
  }, []);
}

/* ─────────────── Uploads (shared by CRM and portal) ─────────────── */

export const FILE_ACCEPT = "application/pdf,image/jpeg,image/png,image/heic,image/heif,image/webp";

/** Uploads straight to the private bucket with a one-time URL from the server, then records it. */
export async function uploadFile(scope: "crm" | "portal", file: File, docKey: string, clientId?: string) {
  if (file.size > 10 * 1024 * 1024) throw new Error("Files can be up to 10 MB.");
  const type = file.type || (file.name.toLowerCase().endsWith(".heic") ? "image/heic" : "");
  const sign = await fetch(`/api/${scope}/files/sign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clientId, docKey, name: file.name, type, size: file.size }),
  });
  const s = await sign.json();
  if (!sign.ok) throw new Error(s.error ?? "Couldn't start the upload");
  const { createClient } = await import("@supabase/supabase-js");
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const { error } = await sb.storage.from("client-docs").uploadToSignedUrl(s.path, s.token, file, { contentType: type });
  if (error) throw new Error(error.message);
  const done = await fetch(`/api/${scope}/files/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clientId, docKey, path: s.path, name: file.name }),
  });
  const d = await done.json();
  if (!done.ok) throw new Error(d.error ?? "Upload didn't finish");
  return d.file as { id: string; doc_key: string; file_name: string; size: number; created_at: string };
}

export async function openFile(scope: "crm" | "portal", id: string) {
  const w = window.open("about:blank", "_blank");
  const r = await fetch(`/api/${scope}/files/${id}`, { cache: "no-store" });
  const j = await r.json();
  if (r.ok && w) w.location.href = j.url;
  else w?.close();
}
