"use client";

import { useEffect, useState } from "react";
import { PageHead } from "@/components/PageHead";
import { useSync } from "@/lib/live";
import { timeAgo } from "@/lib/store";

type Member = { email: string; name: string; role: "owner" | "staff"; created_at: string };
type Entry = { id: number; at: string; actor: string; action: string; target: string | null; detail: Record<string, unknown> };

const CONNECTIONS = [
  { key: "database", title: "Encrypted database", body: "Every client, letter, task and note saved to Supabase Postgres, backed up daily, so nothing lives in one browser.", env: "NEXT_PUBLIC_SUPABASE_URL · NEXT_PUBLIC_SUPABASE_ANON_KEY · SUPABASE_SERVICE_ROLE_KEY" },
  { key: "storage", title: "Private document vault", body: "Photo IDs and proof of address go into a private, encrypted bucket. Files open through 60-second links, and every view is logged.", env: "Comes with Supabase (bucket client-docs from schema.sql)" },
  { key: "clientLogin", title: "Client & team sign-in links", body: "Clients and teammates sign in with one-tap email links. No passwords to leak or reset.", env: "Comes with Supabase + the Magic Link email template" },
  { key: "payments", title: "Stripe billing", body: "Bill each month after the work is done (CROA). Clients pay by secure link or save a card for autopay; card numbers never touch this app.", env: "STRIPE_SECRET_KEY" },
  { key: "paymentWebhook", title: "Payment updates", body: "Stripe tells the CRM the moment an invoice is paid or a card fails, and the client's file updates itself.", env: "STRIPE_WEBHOOK_SECRET" },
  { key: "siteUrl", title: "Site address for links", body: "Makes sign-in and payment links always point to your real domain.", env: "NEXT_PUBLIC_SITE_URL" },
  { key: "metaLeads", title: "Facebook & Instagram lead ads", body: "Leads from Meta lead-form ads land in Leads within seconds, with the campaign and ad they came from. Setup steps are on the Leads page.", env: "META_APP_SECRET · META_VERIFY_TOKEN · META_PAGE_TOKEN" },
  { key: "ai", title: "AI letter writer", body: "Drafts custom dispute and goodwill letters on demand.", env: "ANTHROPIC_API_KEY" },
] as const;

const SECURITY = [
  ["Row-level security on every table", "The browser can't read or write the database directly. Every request goes through the server, which checks who you are first."],
  ["Private file vault", "No public file URLs. Documents open through links that expire in 60 seconds, and only for the signed-in team or that client."],
  ["Upload checks", "PDF and photo types only, 10 MB max, enforced by the server and by the storage bucket itself."],
  ["Signed, httpOnly sessions", "Sign-in cookies are signed and can't be read by scripts on the page. Team sessions last 7 days; client sessions 14."],
  ["No account fishing", "Sign-in forms give the same answer whether or not an email is on file, and requests are rate-limited."],
  ["Clients see only their own file", "Toni's private notes and internal compliance log are stripped before anything reaches the portal."],
  ["Audit trail", "Sign-ins, file uploads and views, exports, billing and team changes are written to an append-only log."],
  ["Lawful billing", "The CRM won't bill a month until it's over, the 3-day cancellation window has passed, the agreement is signed and work went out."],
] as const;

const ACTION_LABEL: Record<string, string> = {
  "team.signed_in": "signed in to the CRM",
  "team.link_requested": "requested a CRM sign-in link",
  "team.added": "added a teammate",
  "team.removed": "removed a teammate",
  "lead.received": "received new leads",
  "lead.fetch_failed": "couldn't read a Meta lead",
  "billing.run": "ran month-end billing",
  "portal.invite": "sent a portal invite",
  "portal.signed_in": "signed in to their portal",
  "portal.link_requested": "requested a portal link",
  "file.uploaded": "uploaded a file",
  "file.viewed": "viewed a file",
  "file.deleted": "deleted a file",
  "client.created": "added a client",
  "client.exported": "exported a client file",
  "billing.invoice": "billed a month",
  "billing.paid": "payment received",
  "billing.failed": "payment failed",
  "billing.setup_started": "started saving a card",
  "billing.autopay_on": "turned on autopay",
};

export default function SettingsPage() {
  const { info, status } = useSync();
  const live = status !== "demo" && status !== "checking";
  const checks = info?.checks ?? {};
  const ready = CONNECTIONS.filter((c) => checks[c.key]).length;

  return (
    <>
      <PageHead eyebrow="Your practice, protected" title={<>Settings &amp; <span className="display-italic">Security</span></>} />

      <div className="relative mb-6 overflow-hidden rounded-[28px] bg-[color:var(--color-ink)] p-7 text-white shadow-fluid-strong sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[color:var(--color-terracotta)] opacity-40 blur-3xl breathe" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="label !text-white/50">Go-live status</div>
            <h2 className="display mt-2 text-[30px] leading-tight">{live ? (ready === CONNECTIONS.length ? "Fully live." : "Live, with a few connections left.") : "Demo mode."}</h2>
            <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-white/65">
              {live
                ? "Your clients, files and payments are saved to your own secure database. Connect the rest to switch on every feature."
                : "Everything you see is sample data saved in this browser. Add the keys below in Vercel (see SETUP.md) and the CRM switches to real, saved, secure data on its own."}
            </p>
          </div>
          <div className="text-right">
            <div className="display text-[44px] leading-none">{live ? ready : 0}<span className="text-white/40">/{CONNECTIONS.length}</span></div>
            <div className="mt-1 text-[12px] text-white/55">connections on</div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {CONNECTIONS.map((c) => {
          const on = live && !!checks[c.key];
          return (
            <div key={c.key} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="display text-lg">{c.title}</h3>
                <span className={`pill shrink-0 ${on ? "bg-[color:var(--color-sage-soft)] text-[#17675c]" : "bg-[color:var(--color-paper-soft)] text-[color:var(--color-ink-mute)]"}`}>{on ? "● Connected" : "○ Not connected"}</span>
              </div>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[color:var(--color-ink-soft)]">{c.body}</p>
              {!on && <p className="mt-3 font-mono text-[11px] text-[color:var(--color-ink-mute)]">{c.env}</p>}
            </div>
          );
        })}
      </div>

      {live && <Team />}

      <h2 className="display mb-4 mt-10 text-2xl">How your data is protected</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {SECURITY.map(([t, d]) => (
          <div key={t} className="flex gap-3 rounded-2xl border border-[color:var(--color-line)] bg-white/60 p-4">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-sage-soft)] text-[12px] text-[#17675c]">✓</span>
            <div>
              <div className="text-[14px] font-medium">{t}</div>
              <p className="mt-0.5 text-[13px] leading-relaxed text-[color:var(--color-ink-soft)]">{d}</p>
            </div>
          </div>
        ))}
      </div>

      {live && <Audit />}
    </>
  );
}

function Team() {
  const [members, setMembers] = useState<Member[]>([]);
  const [me, setMe] = useState<{ email: string; role: string } | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const load = () => fetch("/api/crm/team").then((r) => r.json()).then((j) => { setMembers(j.members ?? []); setMe(j.me ?? null); });
  useEffect(() => { load(); }, []);
  const owner = me?.role === "owner";

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/crm/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, name, role: "staff" }) });
    const j = await r.json();
    setMsg(r.ok ? `${email} can now sign in at /login with an email link.` : j.error);
    if (r.ok) { setEmail(""); setName(""); load(); }
  };
  const remove = async (e: string) => {
    if (!confirm(`Remove ${e} from the team? They'll lose CRM access.`)) return;
    await fetch(`/api/crm/team?email=${encodeURIComponent(e)}`, { method: "DELETE" });
    load();
  };

  return (
    <>
      <h2 className="display mb-4 mt-10 text-2xl">Team</h2>
      <div className="card p-5">
        <div className="grid gap-2">
          {members.map((m) => (
            <div key={m.email} className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-[color:var(--color-paper-soft)]">
              <div>
                <div className="text-[14px] font-medium">{m.name || m.email}</div>
                <div className="text-[12px] text-[color:var(--color-ink-mute)]">{m.email} · {m.role === "owner" ? "Owner" : "Team"}</div>
              </div>
              {owner && m.email !== me?.email && <button onClick={() => remove(m.email)} className="text-[12px] text-[color:var(--color-terracotta-deep)]">Remove</button>}
            </div>
          ))}
        </div>
        {owner && (
          <form onSubmit={add} className="mt-4 flex flex-wrap gap-2 border-t border-[color:var(--color-line)] pt-4">
            <input className="input flex-1" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <input className="input flex-[1.4]" type="email" required placeholder="teammate@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="btn btn-ink">Add teammate</button>
          </form>
        )}
        {msg && <p className="mt-2 text-[13px] text-[color:var(--color-ink-soft)]">{msg}</p>}
      </div>
    </>
  );
}

function Audit() {
  const [entries, setEntries] = useState<Entry[]>([]);
  useEffect(() => { fetch("/api/crm/audit").then((r) => r.json()).then((j) => setEntries(j.entries ?? [])); }, []);
  return (
    <>
      <h2 className="display mb-4 mt-10 text-2xl">Audit trail</h2>
      <div className="card divide-y divide-[color:var(--color-line)] p-2">
        {entries.length === 0 && <p className="p-4 text-[14px] text-[color:var(--color-ink-mute)]">Nothing logged yet.</p>}
        {entries.slice(0, 60).map((e) => (
          <div key={e.id} className="flex items-center justify-between gap-4 px-3 py-2.5 text-[13px]">
            <span><span className="font-medium">{e.actor}</span> {ACTION_LABEL[e.action] ?? e.action}{typeof e.detail?.file === "string" ? ` · ${e.detail.file}` : ""}</span>
            <span className="shrink-0 text-[12px] text-[color:var(--color-ink-mute)]">{timeAgo(e.at)}</span>
          </div>
        ))}
      </div>
    </>
  );
}
