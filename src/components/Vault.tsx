"use client";

import { useEffect, useState } from "react";
import { DOCS, absorbClients, clientAction, fmtDate, money, newId, remindInvoice, toggleInvoice, updateClient, type Client } from "@/lib/store";
import { MAX_FEE, canBill, canRemind, lastFinishedPeriod, monthlyFee, periodLabel } from "@/lib/billing";
import { FILE_ACCEPT, openFile, uploadFile, useSync } from "@/lib/live";
import { Section } from "@/components/ui";

type F = { id: string; doc_key: string; file_name: string; size: number; created_at: string; uploaded_by?: string };
const kb = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
const log = (c: Client, kind: "doc" | "payment", text: string): Client => ({ ...c, activity: [{ id: newId(), at: new Date().toISOString(), kind, text }, ...(c.activity ?? [])] });

export const useLive = () => {
  const { status } = useSync();
  return status !== "demo" && status !== "checking";
};

/** Portal invite: emails the client a one-tap sign-in link (live) — in demo, explains what it would do. */
export function InviteButton({ c }: { c: Client }) {
  const live = useLive();
  const [state, setState] = useState<"" | "sending" | "sent" | string>("");
  const send = async () => {
    if (!live) return setState("Demo: in live mode this emails a secure sign-in link to " + c.email);
    setState("sending");
    const r = await fetch("/api/crm/invite", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId: c.id }) });
    const j = await r.json();
    setState(r.ok ? "sent" : j.error ?? "Couldn't send");
  };
  return (
    <span className="relative">
      <button onClick={send} className="btn btn-ghost" disabled={state === "sending"}>
        {state === "sent" ? "✓ Invite sent" : state === "sending" ? "Sending…" : "✉ Portal invite"}
      </button>
      {state && state !== "sent" && state !== "sending" && (
        <span className="absolute right-0 top-full z-10 mt-2 w-64 rounded-xl bg-[color:var(--color-ink)] px-3 py-2 text-[12px] text-white shadow-fluid-strong">{state}</span>
      )}
    </span>
  );
}

/* ─────────────── Documents: checklist + private vault ─────────────── */

export function Vault({ c }: { c: Client }) {
  const live = useLive();
  const [files, setFiles] = useState<F[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!live) return;
    fetch(`/api/crm/files?clientId=${c.id}`).then((r) => r.json()).then((j) => setFiles(j.files ?? []));
  }, [live, c.id]);

  const upload = async (key: string, file?: File) => {
    if (!file) return;
    setErr("");
    if (!live) {
      clientAction(c.id, (x) => log({ ...x, docs: { ...x.docs, [key]: true } }, "doc", `${file.name} received (demo: not stored)`));
      return;
    }
    setBusy(key);
    try {
      const f = await uploadFile("crm", file, key, c.id);
      setFiles((l) => [f, ...l]);
      clientAction(c.id, (x) => log({ ...x, docs: { ...x.docs, [key]: true } }, "doc", `${f.file_name} uploaded to the vault`));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    }
    setBusy(null);
  };

  const remove = async (f: F) => {
    if (!confirm(`Permanently delete ${f.file_name}? This can't be undone.`)) return;
    const r = await fetch(`/api/crm/files/${f.id}`, { method: "DELETE" });
    const j = await r.json();
    if (!r.ok) return setErr(j.error);
    setFiles((l) => l.filter((x) => x.id !== f.id));
  };

  return (
    <div className="grid gap-6">
      <Section
        title="Documents"
        action={
          live ? (
            <a href={`/api/crm/export?clientId=${c.id}`} className="text-[13px] text-[color:var(--color-terracotta-deep)]">Export full file ↓</a>
          ) : undefined
        }
      >
        <div className="grid gap-2">
          {DOCS.map((d) => {
            const mine = files.filter((f) => f.doc_key === d.key);
            const got = !!c.docs[d.key];
            return (
              <div key={d.key} className="rounded-2xl border border-[color:var(--color-line)] bg-white/50 px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[13px] ${got ? "bg-[color:var(--color-sage-soft)] text-[#17675c]" : "bg-[color:var(--color-terracotta-soft)] text-[color:var(--color-terracotta-deep)]"}`}>{got ? "✓" : "!"}</span>
                  <span className="flex-1 text-[14px]">{d.label}</span>
                  <label className="cursor-pointer text-[12px] text-[color:var(--color-ink-mute)]">
                    <input type="checkbox" className="mr-1.5 h-3.5 w-3.5 align-[-2px] accent-[#2b59c3]" checked={got}
                      onChange={(e) => clientAction(c.id, (x) => log({ ...x, docs: { ...x.docs, [d.key]: e.target.checked } }, "doc", `${d.label.split(" (")[0]} ${e.target.checked ? "received" : "marked missing"}`))} />
                    Received
                  </label>
                  {d.key !== "report" && (
                    <label className={`btn btn-ghost cursor-pointer py-1.5 text-[12px] ${busy === d.key ? "opacity-60" : ""}`}>
                      {busy === d.key ? "Uploading…" : "Upload"}
                      <input type="file" accept={FILE_ACCEPT} className="hidden" onChange={(e) => upload(d.key, e.target.files?.[0])} />
                    </label>
                  )}
                </div>
                {mine.length > 0 && (
                  <div className="mt-2 grid gap-1 pl-10">
                    {mine.map((f) => (
                      <div key={f.id} className="flex items-center gap-3 text-[13px]">
                        <button onClick={() => openFile("crm", f.id)} className="truncate text-left text-[color:var(--color-terracotta-deep)] underline-offset-4 hover:underline">🔒 {f.file_name}</button>
                        <span className="text-[11px] text-[color:var(--color-ink-mute)]">{kb(f.size)} · {fmtDate(f.created_at.slice(0, 10))}{f.uploaded_by === c.email ? " · from client" : ""}</span>
                        <button onClick={() => remove(f)} className="ml-auto text-[11px] text-[color:var(--color-ink-mute)] hover:text-[color:var(--color-terracotta-deep)]">Delete</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {files.some((f) => f.doc_key === "other") && (
          <div className="mt-4">
            <div className="label mb-2">Other files from the client</div>
            {files.filter((f) => f.doc_key === "other").map((f) => (
              <button key={f.id} onClick={() => openFile("crm", f.id)} className="block text-[13px] text-[color:var(--color-terracotta-deep)]">🔒 {f.file_name} · {kb(f.size)}</button>
            ))}
          </div>
        )}
        {err && <p className="mt-3 text-[13px] text-[color:var(--color-terracotta-deep)]">{err}</p>}
        <p className="mt-4 text-[12px] text-[color:var(--color-ink-mute)]">
          {live
            ? "Files are kept in a private, encrypted vault. Each opens through a link that expires in 60 seconds, and every view is logged in Settings → Audit trail."
            : "Demo: uploads are marked received but not stored. Once the database is connected (Settings & Security), files go to a private, encrypted vault."}
        </p>
      </Section>
    </div>
  );
}

/* ─────────────── Billing: lawful, after-the-work invoicing ─────────────── */

export const recentPeriods = () => {
  const out: string[] = [];
  const d = new Date();
  for (let i = 1; i <= 6; i++) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 15);
    out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
};

export function BillingPanel({ c }: { c: Client }) {
  const { status, info } = useSync();
  const live = status !== "demo" && status !== "checking";
  const stripeOn = live && !!info?.payments;
  const [period, setPeriod] = useState(lastFinishedPeriod());
  const fee = monthlyFee(c);
  const [amount, setAmount] = useState(fee);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const guard = canBill(c, period);
  const paid = c.invoices.filter((i) => i.status === "paid").reduce((n, i) => n + i.amount, 0);
  const due = c.invoices.filter((i) => i.status === "due").reduce((n, i) => n + i.amount, 0);

  const bill = async () => {
    setMsg("");
    if (!guard.ok) return;
    if (!stripeOn) {
      clientAction(c.id, (x) => log({ ...x, invoices: [...x.invoices, { id: newId(), label: `Credit repair services · ${periodLabel(period)}`, amount, date: new Date().toISOString().slice(0, 10), status: "due", period }] }, "payment", `${periodLabel(period)} billed · ${money(amount)}`));
      setMsg(live ? "Invoice recorded. Connect Stripe to send pay links and charge saved cards." : "Demo invoice added. With Stripe connected, the client gets a secure pay link by email.");
      return;
    }
    setBusy(true);
    const r = await fetch("/api/crm/billing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId: c.id, period, amount }) });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(j.error ?? "Couldn't bill");
    absorbClients([j.client]);
    setMsg(j.autopay ? "Charged to the card on file. You'll see it marked paid in a moment." : `Stripe emailed ${c.name.split(" ")[0]} a secure pay link.`);
  };

  return (
    <Section title="Billing">
      <div className="mb-5 grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-[color:var(--color-sage-soft)]/60 p-4"><div className="label">Collected</div><div className="display tabular mt-1 text-2xl">{money(paid)}</div></div>
        <div className="rounded-2xl bg-[color:var(--color-mustard-soft)]/60 p-4"><div className="label">Outstanding</div><div className="display tabular mt-1 text-2xl">{money(due)}</div></div>
        <div className="rounded-2xl bg-[color:var(--color-paper)] p-4"><div className="label">3-mo minimum</div><div className="display mt-1 text-2xl">{c.invoices.length >= 3 ? "Met ✓" : `${c.invoices.length}/3`}</div></div>
      </div>

      <div className="rounded-2xl border border-[color:var(--color-line)] bg-white/60 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-[12px] text-[color:var(--color-ink-mute)]">Bill for a finished month
            <select className="input w-auto py-2" value={period} onChange={(e) => setPeriod(e.target.value)}>
              {recentPeriods().map((p) => <option key={p} value={p}>{periodLabel(p)}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-[12px] text-[color:var(--color-ink-mute)]">Amount
            <input className="input w-24 py-2" type="number" min={1} max={5000} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          </label>
          {amount !== fee && amount >= 1 && amount <= MAX_FEE && (
            <button onClick={() => updateClient(c.id, { fee: Math.round(amount) })} className="btn btn-ghost py-2.5 text-[13px]" title="Use this amount every month for this client">
              Make {money(amount)} their monthly fee
            </button>
          )}
          <button onClick={bill} disabled={!guard.ok || busy} className="btn btn-ink py-2.5 disabled:cursor-not-allowed disabled:opacity-40">
            {busy ? "Billing…" : stripeOn ? "Send invoice via Stripe" : "Record invoice"}
          </button>
        </div>
        {guard.ok ? (
          <p className="mt-3 text-[12.5px] text-[#17675c]">✓ OK to bill: the month is over, the cancellation window passed, the agreement is signed and work went out.</p>
        ) : (
          <ul className="mt-3 grid gap-1 text-[12.5px] text-[color:var(--color-terracotta-deep)]">
            {guard.reasons.map((r) => <li key={r}>• {r}</li>)}
          </ul>
        )}
        {msg && <p className="mt-2 text-[13px] text-[color:var(--color-ink-soft)]">{msg}</p>}
      </div>

      <div className="mt-4 grid gap-1">
        {c.invoices.length === 0 && <p className="py-6 text-center text-[14px] text-[color:var(--color-ink-mute)]">No invoices yet.</p>}
        {[...c.invoices].reverse().map((inv) => (
          <div key={inv.id} className="row-hover flex items-center gap-4 rounded-xl px-3 py-3 text-[14px]">
            <span className="flex-1">
              {inv.label}
              {inv.stripe && <span className="ml-2 rounded-full bg-[#635bff]/10 px-2 py-0.5 text-[10.5px] text-[#635bff]">Stripe</span>}
              {inv.status === "due" && inv.failedAt && <span className="ml-2 rounded-full bg-[rgba(194,57,77,0.12)] px-2 py-0.5 text-[10.5px] text-[#c2394d]">Card declined</span>}
            </span>
            {inv.status === "due" && (
              <button
                onClick={() => remindInvoice(c.id, inv.id)}
                disabled={!canRemind(inv)}
                title={canRemind(inv) ? "Send a friendly reminder to their portal" : `Reminded ${fmtDate(inv.remindedAt!)}; you can remind again after 3 days`}
                className="text-[12px] text-[color:var(--color-terracotta-deep)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {inv.remindedAt ? "Remind again" : "Remind"}
              </button>
            )}
            {inv.url && <a href={inv.url} target="_blank" rel="noopener noreferrer" className="text-[12px] text-[color:var(--color-terracotta-deep)]">Invoice ↗</a>}
            <span className="text-[12px] text-[color:var(--color-ink-mute)]">{fmtDate(inv.date)}</span>
            <span className="tabular w-16 text-right">{money(inv.amount)}</span>
            <button
              onClick={() => !inv.stripe && toggleInvoice(c.id, inv.id)}
              title={inv.stripe ? "Updated automatically by Stripe" : "Click to toggle"}
              className={`pill w-16 justify-center ${inv.stripe ? "cursor-default" : ""}`}
              style={inv.status === "paid" ? { background: "rgba(47,158,143,0.18)", color: "#17675c" } : { background: "rgba(201,162,76,0.18)", color: "#80601a" }}
            >
              {inv.status === "paid" ? "Paid" : "Due"}
            </button>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[12px] text-[color:var(--color-ink-mute)]">
        The Credit Repair Organizations Act bans charging before the work is done, so months are billed only after they end.
        {stripeOn ? " Stripe invoices mark themselves paid." : " Cash or Zelle payments: click a status to mark it paid."}
      </p>
    </Section>
  );
}
