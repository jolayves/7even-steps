/* The team of credit specialists: who owns which client, and how loaded each person is.
   Pure functions shared by the CRM pages and tests. No "use client" on purpose. */
import type { Client, Task } from "./store";

export type Member = { email: string; name: string; role: "owner" | "staff" };

export const ROLE_LABEL: Record<Member["role"], string> = { owner: "Owner", staff: "Credit specialist" };

/** Sample roster for demo mode. In live mode the roster comes from Settings → Team. */
export const DEMO_TEAM: Member[] = [
  { email: "info@ttlbseven.com", name: "Toni Bates", role: "owner" },
  { email: "jasmine@example.com", name: "Jasmine Cole", role: "staff" },
  { email: "andre@example.com", name: "Andre Lewis", role: "staff" },
];

const DAY = 864e5;
const same = (a?: string, b?: string) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
const isWorking = (c: Client) => c.stage === "onboarding" || c.stage === "active";

export const displayName = (m: Pick<Member, "name" | "email">) => m.name.trim() || m.email.split("@")[0];

/** The roster member a client is assigned to, or null when unassigned (or assigned to someone who left). */
export function ownerOf(c: Pick<Client, "assignee">, team: Member[]): Member | null {
  return team.find((m) => same(m.email, c.assignee)) ?? null;
}

export type Workload = {
  member: Member;
  clients: number;
  working: number;
  openItems: number;
  /** Bureau disputes past the 30-day response window. */
  overdue: number;
  openTasks: number;
  deletions: number;
  outstanding: number;
};

function overdueLines(c: Client, today: string) {
  let n = 0;
  for (const i of c.items)
    for (const [b, sent] of Object.entries(i.sent ?? {}))
      if (sent && i.status[b as keyof typeof i.status] === "in_dispute" && (new Date(today).getTime() - new Date(sent).getTime()) / DAY > 30) n++;
  return n;
}

export function workload(member: Member, clients: Client[], tasks: Task[], today = new Date().toISOString().slice(0, 10)): Workload {
  const mine = clients.filter((c) => same(c.assignee, member.email));
  const lines = mine.flatMap((c) => c.items.flatMap((i) => Object.values(i.status)));
  const mineIds = new Set(mine.map((c) => c.id));
  return {
    member,
    clients: mine.length,
    working: mine.filter(isWorking).length,
    openItems: lines.filter((s) => s === "negative" || s === "in_dispute").length,
    overdue: mine.reduce((n, c) => n + overdueLines(c, today), 0),
    openTasks: tasks.filter((t) => !t.done && (same(t.assignee, member.email) || (!t.assignee && t.clientId && mineIds.has(t.clientId)))).length,
    deletions: lines.filter((s) => s === "deleted").length,
    outstanding: mine.flatMap((c) => c.invoices).filter((i) => i.status === "due").reduce((n, i) => n + i.amount, 0),
  };
}

/** Clients still being worked who have no (current) specialist. */
export function unassigned(clients: Client[], team: Member[]): Client[] {
  return clients.filter((c) => c.stage !== "graduated" && !ownerOf(c, team));
}

/**
 * Who should take the next client: the person with the fewest clients being worked.
 * Specialists are preferred over the owner, so the owner keeps time for sales and review.
 * Ties go to whoever comes first on the roster.
 */
export function suggestAssignee(team: Member[], clients: Client[]): Member | null {
  const pool = team.some((m) => m.role === "staff") ? team.filter((m) => m.role === "staff") : team;
  if (!pool.length) return null;
  const load = (m: Member) => clients.filter((c) => isWorking(c) && same(c.assignee, m.email)).length;
  return pool.reduce((best, m) => (load(m) < load(best) ? m : best), pool[0]);
}

/** Spreads every unassigned client across the team, one at a time to whoever is least loaded. Returns clientId → email. */
export function autoAssign(clients: Client[], team: Member[]): Record<string, string> {
  const out: Record<string, string> = {};
  let working = [...clients];
  for (const c of unassigned(clients, team)) {
    const m = suggestAssignee(team, working);
    if (!m) break;
    out[c.id] = m.email;
    working = working.map((x) => (x.id === c.id ? { ...x, assignee: m.email, stage: isWorking(x) ? x.stage : "onboarding" } : x));
  }
  return out;
}

/** Filter for the Clients list: everyone, mine, unassigned, or one person's email. */
export function filterByOwner(clients: Client[], filter: string, me: string | undefined, team: Member[]): Client[] {
  if (filter === "all") return clients;
  if (filter === "unassigned") return clients.filter((c) => !ownerOf(c, team));
  const email = filter === "mine" ? me : filter;
  return clients.filter((c) => same(c.assignee, email));
}
