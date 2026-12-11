import type { Client, State } from "@/lib/store";

/** Fields the CRM keeps outside the clients table. */
export function workspaceOf(st: State) {
  const { clients: _c, portalClientId: _p, ...rest } = st;
  return rest;
}

const byId = <T extends { id: string }>(a: T[] = [], b: T[] = []) => {
  const m = new Map<string, T>();
  for (const x of a) m.set(x.id, x);
  for (const x of b) m.set(x.id, { ...m.get(x.id), ...x });
  return [...m.values()];
};

/**
 * The team's copy of a client wins, except for what the client (or Stripe) changes from their side:
 * messages are unioned so nobody's message is lost, the client's own habits and "I mailed it" ticks
 * are kept, and an invoice Stripe marked paid stays paid.
 */
export function mergeTeamWrite(incoming: Client, existing: Client | null): Client {
  if (!existing) return incoming;
  const messages = byId(existing.messages, incoming.messages).sort((a, b) => a.at.localeCompare(b.at));
  const activity = byId(existing.activity, incoming.activity).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 400);
  const invoices = byId(existing.invoices, incoming.invoices).map((inv) => {
    const old = existing.invoices.find((i) => i.id === inv.id);
    return old?.status === "paid" && old.stripe ? { ...inv, status: "paid" as const, paidAt: old.paidAt, failedAt: undefined } : inv;
  });
  const letters = (incoming.letters ?? []).map((l) => {
    const old = existing.letters?.find((x) => x.id === l.id);
    return old?.clientMailed && !l.clientMailed ? { ...l, clientMailed: old.clientMailed } : l;
  });
  return { ...incoming, messages, activity, invoices, letters, habits: existing.habits ?? incoming.habits, docs: { ...incoming.docs, ...trueOnly(existing.docs) } };
}

const trueOnly = (d: Record<string, boolean> = {}) => Object.fromEntries(Object.entries(d).filter(([, v]) => v));

/**
 * What a signed-in client may change about their own file: send messages, tick their own habits,
 * mark letters they mailed themselves, and confirm monitoring is set up. Nothing else.
 */
export function applyClientWrite(existing: Client, patch: Partial<Client>): Client {
  let next = { ...existing };
  if (Array.isArray(patch.messages)) {
    const known = new Set(existing.messages.map((m) => m.id));
    const fresh = patch.messages
      .filter((m) => !known.has(m.id) && m.from === "client" && typeof m.body === "string" && m.body.trim())
      .slice(0, 5)
      .map((m) => ({ id: String(m.id).slice(0, 40), from: "client" as const, body: m.body.slice(0, 4000), at: new Date().toISOString() }));
    next.messages = [...existing.messages, ...fresh];
  }
  if (patch.habits && typeof patch.habits === "object") {
    next.habits = Object.fromEntries(Object.entries(patch.habits).slice(0, 50).map(([k, v]) => [k.slice(0, 60), !!v]));
  }
  if (Array.isArray(patch.letters) && existing.letters) {
    next.letters = existing.letters.map((l) => {
      const p = patch.letters!.find((x) => x.id === l.id);
      return p && l.shared ? { ...l, clientMailed: p.clientMailed } : l;
    });
  }
  if (patch.docs?.report && !existing.docs.report) next = { ...next, docs: { ...next.docs, report: true } };
  return next;
}
