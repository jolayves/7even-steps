"use client";

import { useSyncExternalStore } from "react";
import { BUREAUS, BUREAU_KEYS, type BureauKey } from "./brand";
import { lettersOf } from "./sample-letters";

/* ═══════════════════════════ Types ═══════════════════════════ */

export type Stage = "lead" | "onboarding" | "active" | "graduated";
export type ItemStatus = "negative" | "in_dispute" | "deleted" | "updated" | "verified";
export type ItemType =
  | "Late payment"
  | "Collection"
  | "Charge-off"
  | "Hard inquiry"
  | "Public record"
  | "Repossession"
  | "Personal info";

export type DisputeItem = {
  id: string;
  creditor: string;
  account: string; // masked, e.g. ••4821
  type: ItemType;
  balance: number;
  reason: string;
  round: number;
  status: Record<BureauKey, ItemStatus>;
  /** ISO date each bureau's dispute was last mailed: drives the 30-day clock. */
  sent?: Partial<Record<BureauKey, string>>;
};

export type Message = { id: string; from: "client" | "team"; body: string; at: string };
export type Invoice = {
  id: string; label: string; amount: number; date: string; status: "paid" | "due";
  /** Set when billed through Stripe: the invoice id, its hosted pay page and the service month it covers. */
  stripe?: string; url?: string; period?: string; paidAt?: string;
  /** Last time a card charge failed (cleared once paid) and last time the team sent a reminder. */
  failedAt?: string; remindedAt?: string;
};

export type ActivityKind = "mailed" | "result" | "score" | "message" | "doc" | "payment" | "stage" | "item" | "agency" | "auto";
export type Activity = { id: string; at: string; kind: ActivityKind; text: string };

export type AgencyKey = "lexis" | "innovis" | "corelogic" | "chex" | "sage" | "ews" | "clarity";
export type AgencyStatus = "todo" | "requested" | "done";

export type Client = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  stage: Stage;
  joined: string;
  plan: string;
  /** Email of the credit specialist who owns this client (Settings → Team). Unset = unassigned. */
  assignee?: string;
  /** Monthly fee in dollars, billed after each month's work. Falls back to the price in `plan`. */
  fee?: number;
  goal: string;
  scores: Record<BureauKey, number>;
  history: { label: string; EQ: number; EX: number; TU: number }[];
  items: DisputeItem[];
  docs: Record<string, boolean>;
  messages: Message[];
  invoices: Invoice[];
  notes: string;
  activity: Activity[];
  agencies: Partial<Record<AgencyKey, AgencyStatus>>;
  habits?: Record<string, boolean>; // client's own checklist in the portal
  /** CROA paperwork Toni confirms by hand (key → ISO date confirmed). */
  compliance?: Record<string, string>;
  /** Open accounts from the credit report, for utilization + age analysis. */
  accounts?: Tradeline[];
  /** Every letter prepared for this client, newest first. */
  letters?: SavedLetter[];
};

/** A letter as it was printed, kept in the client's file (and shown in their portal when shared). */
export type SavedLetter = {
  id: string;
  date: string; // ISO date prepared
  title: string; // e.g. "Round 1 · Dispute inaccurate items"
  re: string;
  to: string[]; // recipient address lines
  recipient: string; // "Equifax", "Midland Credit Mgmt"…
  bureau?: BureauKey;
  round?: number;
  body: string; // plain text from the salutation to the closing line
  items: { id: string; creditor: string; account: string; type: string }[];
  source: "template" | "ai" | "writer";
  mailed?: string; // ISO date marked mailed
  shared: boolean; // visible in the client portal
  /** Client confirmed they signed and mailed it from the portal. */
  clientMailed?: { at: string; tracking?: string };
};

export type Tradeline = {
  id: string;
  creditor: string;
  kind: "Revolving" | "Installment" | "Mortgage" | "Auto";
  limit: number; // credit limit or original loan amount
  balance: number;
  opened: string; // ISO yyyy-mm
  status: "Open" | "Closed";
};

/** Certified-mail details for one mailing (client · bureau · date). */
export type MailMeta = { tracking?: string; delivered?: string; returned?: boolean };

export type LeadSource = "website" | "credit-check" | "facebook" | "instagram" | "meta" | "referral" | "manual";
export type LeadStatus = "new" | "contacted" | "booked" | "converted" | "lost";

export type Lead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  goal: string;
  range: string;
  monitoring?: string;
  createdAt: string;
  status: LeadStatus;
  /** Where the lead came from. Older leads have none and count as "website". */
  source?: LeadSource;
  /** Ad attribution: UTM tags, click ids, and Meta ad/form/campaign names. */
  attribution?: Partial<Record<"utm_source" | "utm_medium" | "utm_campaign" | "utm_content" | "fbclid" | "gclid" | "campaign" | "ad" | "form" | "page", string>>;
  /** Meta lead id, so a webhook delivered twice is stored once. */
  externalId?: string;
  /** What's hurting their credit, from the credit check-up or an ad form. */
  issues?: string[];
  timeline?: string;
  /** Any other questions the form asked, as asked. */
  answers?: Record<string, string>;
  /** Express consent to be contacted by phone/text, with the exact wording shown and when. */
  consent?: { at: string; text: string };
  lastContactAt?: string;
  assignee?: string;
  notes?: string;
};

export type Task = { id: string; title: string; clientId?: string; due: string; done: boolean; auto?: boolean; /** Teammate email. */ assignee?: string };

export type Automations = {
  notifyOnDelete: boolean;
  followUpOnMail: boolean;
  thankOnPayment: boolean;
  welcomeOnConvert: boolean;
};

export type State = {
  clients: Client[];
  leads: Lead[];
  tasks: Task[];
  portalClientId: string | null;
  automations: Automations;
  /** Action Center items hidden until a date (ISO). */
  snoozed?: Record<string, string>;
  /** Academy lessons completed + whether the tour has run. */
  learned?: Record<string, boolean>;
  tourDone?: boolean;
  /** Keyed by mailKey(clientId, bureau, sentDate). */
  mail?: Record<string, MailMeta>;
};

/* ═══════════════════════════ Reference data ═══════════════════════════ */

export const DOCS = [
  { key: "id", label: "Photo ID" },
  { key: "address", label: "1 bill for proof of address" },
  { key: "report", label: "Credit monitoring set up & shared (keep it active)" },
  { key: "agreement", label: "Signed service agreement" },
];

export const STAGES: { key: Stage; label: string }[] = [
  { key: "lead", label: "Lead" },
  { key: "onboarding", label: "Onboarding" },
  { key: "active", label: "Active disputes" },
  { key: "graduated", label: "Graduated" },
];

/** Secondary (specialty) consumer reporting agencies, which lenders check quietly. */
export const AGENCIES: { key: AgencyKey; name: string; what: string }[] = [
  { key: "lexis", name: "LexisNexis Risk Solutions", what: "Public records, insurance & identity data" },
  { key: "innovis", name: "Innovis", what: "The “fourth bureau”. Some lenders pull it for pre-screens" },
  { key: "corelogic", name: "CoreLogic Credco / Teletrack", what: "Alternative & subprime lending data" },
  { key: "chex", name: "ChexSystems", what: "Bank account history, used when opening accounts" },
  { key: "sage", name: "SageStream", what: "Alternative credit data used by some lenders" },
  { key: "ews", name: "Early Warning Services", what: "Bank & deposit account risk data" },
  { key: "clarity", name: "Clarity Services", what: "Short-term and online lending history" },
];

export const AUTOMATION_META: { key: keyof Automations; title: string; body: string }[] = [
  { key: "notifyOnDelete", title: "Celebrate deletions", body: "When an item is marked Deleted, message the client in their portal automatically." },
  { key: "followUpOnMail", title: "30-day follow-up", body: "When letters are marked mailed, create a task to check results the day the bureau's response is due." },
  { key: "thankOnPayment", title: "Payment thank-you", body: "When an invoice is marked Paid, send the client a thank-you note." },
  { key: "welcomeOnConvert", title: "Welcome new clients", body: "When a lead becomes a client, send a welcome message with the document checklist." },
];

/** Bureaus get 30 days to investigate (45 in some cases): we track 30. */
export const RESPONSE_DAYS = 30;

/* ═══════════════════════════ Date helpers ═══════════════════════════ */

const DAY = 86_400_000;
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const daysAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) =>
  new Date(new Date(iso + "T12:00:00").getTime() + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b + "T12:00:00").getTime() - new Date(a + "T12:00:00").getTime()) / DAY);

/** Response clock for one bureau line of an item. */
export function clock(item: DisputeItem, b: BureauKey) {
  const sent = item.sent?.[b];
  if (!sent || item.status[b] !== "in_dispute") return null;
  const due = addDays(sent, RESPONSE_DAYS);
  const left = daysBetween(todayISO(), due);
  const elapsed = Math.min(1, Math.max(0, daysBetween(sent, todayISO()) / RESPONSE_DAYS));
  return { sent, due, left, elapsed };
}

/* ═══════════════════════════ Seed (demo) ═══════════════════════════ */

const uid = () => Math.random().toString(36).slice(2, 10);
const s = (EQ: ItemStatus, EX: ItemStatus, TU: ItemStatus) => ({ EQ, EX, TU });
const at = (days: number, hour = 10) => new Date(Date.now() - days * DAY).toISOString().slice(0, 11) + `${String(hour).padStart(2, "0")}:00:00`;

const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const hist = (start: [number, number, number], gains: number[]) => {
  let [a, b, c] = start;
  return months.map((label, i) => {
    if (i > 0) {
      a += gains[i - 1];
      b += gains[i - 1] + (i % 2 ? 3 : -2);
      c += gains[i - 1] + (i % 3 ? -1 : 4);
    }
    return { label, EQ: a, EX: b, TU: c };
  });
};
const act = (days: number, kind: ActivityKind, text: string): Activity => ({ id: uid(), at: at(days, 9 + (days % 8)), kind, text });

function seed(): State {
  const marcusHist = hist([548, 552, 541], [14, 22, 9, 31, 18]);
  const last = marcusHist[marcusHist.length - 1];
  return {
    portalClientId: null,
    automations: { notifyOnDelete: true, followUpOnMail: true, thankOnPayment: true, welcomeOnConvert: true },
    clients: [
      {
        id: "c1",
        assignee: "jasmine@example.com",
        name: "Marcus Reed",
        email: "marcus@example.com",
        phone: "(555) 014-2290",
        address: "41 Elm St, White Plains, NY 10601",
        stage: "active",
        joined: "2026-07-08",
        plan: "Founding · $99/mo",
        goal: "Qualify for a mortgage by summer",
        scores: { EQ: last.EQ, EX: last.EX, TU: last.TU },
        history: marcusHist,
        items: [
          { id: uid(), creditor: "Midland Credit Mgmt", account: "••4821", type: "Collection", balance: 1240, reason: "Not mine / no validation provided", round: 2, status: s("deleted", "deleted", "in_dispute"), sent: { TU: daysAgo(34) } },
          { id: uid(), creditor: "Capital One", account: "••0193", type: "Late payment", balance: 0, reason: "Inaccurate payment history", round: 2, status: s("updated", "in_dispute", "in_dispute"), sent: { EX: daysAgo(26), TU: daysAgo(26) } },
          { id: uid(), creditor: "Portfolio Recovery", account: "••7712", type: "Charge-off", balance: 2860, reason: "Balance reported incorrectly", round: 1, status: s("in_dispute", "in_dispute", "negative"), sent: { EQ: daysAgo(12), EX: daysAgo(12) } },
          { id: uid(), creditor: "Santander Consumer", account: "••3305", type: "Repossession", balance: 6400, reason: "Request method of verification", round: 1, status: s("verified", "in_dispute", "negative"), sent: { EX: daysAgo(12) } },
          { id: uid(), creditor: "Credit One Bank", account: "inquiry", type: "Hard inquiry", balance: 0, reason: "Unauthorized inquiry", round: 1, status: s("deleted", "deleted", "deleted") },
        ],
        docs: { id: true, address: true, report: true, agreement: true },
        messages: [
          { id: uid(), from: "team", body: "Welcome aboard, Marcus! Round 1 letters went out today to all three bureaus.", at: "2026-07-14T14:10:00" },
          { id: uid(), from: "client", body: "Thank you Toni! How long until I hear back?", at: "2026-07-14T16:42:00" },
          { id: uid(), from: "team", body: "The bureaus typically take 30 to 45 days to investigate each round. I'll update your dashboard the moment results land.", at: "2026-07-15T09:05:00" },
          { id: uid(), from: "team", body: "Great news: Midland was deleted from Equifax and Experian! Round 2 is underway for TransUnion.", at: at(20) },
          { id: uid(), from: "client", body: "That's amazing!! Do I need to send you anything for the next round?", at: at(1, 19) },
        ],
        invoices: [
          { id: uid(), label: "Monthly service · Jul", amount: 99, date: "2026-08-08", status: "paid", period: "2026-07" },
          { id: uid(), label: "Monthly service · Aug", amount: 99, date: "2026-09-08", status: "paid", period: "2026-08" },
          { id: uid(), label: "Monthly service · Sep", amount: 99, date: "2026-10-08", status: "paid", period: "2026-09" },
          { id: uid(), label: "Monthly service · Oct", amount: 99, date: "2026-11-08", status: "paid", period: "2026-10" },
          { id: uid(), label: "Monthly service · Nov", amount: 99, date: "2026-12-08", status: "due", period: "2026-11" },
        ],
        notes: "Motivated. Pre-approval target June. Refer to AJ for mortgage once mid-scores ≥ 640.",
        agencies: { lexis: "done", innovis: "done", corelogic: "requested", chex: "todo", sage: "requested" },
        activity: [
          act(1, "message", "Marcus sent a message"),
          act(12, "mailed", "Round 1 letters mailed to Equifax & Experian (2 items)"),
          act(14, "result", "Santander Consumer verified by Equifax: queue round 2"),
          act(20, "result", "Midland Credit Mgmt deleted from Equifax & Experian"),
          act(20, "auto", "Automation: celebration message sent to Marcus"),
          act(26, "mailed", "Round 2 letters mailed to Experian & TransUnion (1 item)"),
          act(34, "mailed", "Round 2 letter mailed to TransUnion (Midland)"),
          act(40, "agency", "LexisNexis opt-out confirmed"),
          act(60, "score", "Scores logged: avg 612"),
          act(150, "stage", "Moved to Active disputes"),
        ],
      },
      {
        id: "c2",
        assignee: "andre@example.com",
        name: "Alicia Moreno",
        email: "alicia@example.com",
        phone: "(555) 018-7733",
        address: "9 Park Ave, Yonkers, NY 10701",
        stage: "active",
        joined: "2026-09-02",
        plan: "Founding · $99/mo",
        goal: "Lower car insurance + auto refi",
        scores: { EQ: 604, EX: 611, TU: 598 },
        history: hist([571, 580, 566], [6, 9, 12, 6, 0]),
        items: [
          { id: uid(), creditor: "LVNV Funding", account: "••5520", type: "Collection", balance: 890, reason: "Debt validation requested", round: 1, status: s("in_dispute", "in_dispute", "in_dispute"), sent: { EQ: daysAgo(27), EX: daysAgo(27), TU: daysAgo(27) } },
          { id: uid(), creditor: "Discover", account: "••6610", type: "Late payment", balance: 0, reason: "Goodwill adjustment", round: 1, status: s("in_dispute", "negative", "in_dispute"), sent: { EQ: daysAgo(27), TU: daysAgo(27) } },
        ],
        docs: { id: true, address: false, report: true, agreement: true },
        messages: [{ id: uid(), from: "team", body: "Hi Alicia, please upload one bill for proof of address when you can.", at: at(9) }],
        invoices: [
          { id: uid(), label: "Monthly service · Sep", amount: 99, date: "2026-10-02", status: "paid", period: "2026-09" },
          { id: uid(), label: "Monthly service · Oct", amount: 99, date: "2026-11-02", status: "paid", period: "2026-10" },
          { id: uid(), label: "Monthly service · Nov", amount: 99, date: "2026-12-02", status: "due", period: "2026-11" },
        ],
        notes: "",
        agencies: { lexis: "requested" },
        activity: [
          act(9, "message", "Requested proof-of-address bill"),
          act(27, "mailed", "Round 1 letters mailed to all 3 bureaus (2 items)"),
          act(95, "stage", "Joined: founding client"),
        ],
      },
      {
        id: "c3",
        name: "Derrick Owens",
        email: "derrick@example.com",
        phone: "(555) 012-4401",
        address: "220 Main St, New Rochelle, NY 10801",
        stage: "onboarding",
        joined: daysAgo(5),
        plan: "Founding · $99/mo",
        goal: "Rent an apartment in Manhattan",
        scores: { EQ: 512, EX: 520, TU: 507 },
        history: months.map((label) => ({ label, EQ: 512, EX: 520, TU: 507 })),
        items: [
          { id: uid(), creditor: "Jefferson Capital", account: "••2207", type: "Collection", balance: 640, reason: "Not mine", round: 1, status: s("negative", "negative", "negative") },
          { id: uid(), creditor: "Synchrony Bank", account: "••8812", type: "Charge-off", balance: 1980, reason: "Inaccurate balance and dates", round: 1, status: s("negative", "negative", "negative") },
        ],
        docs: { id: true, address: false, report: false, agreement: true },
        messages: [],
        invoices: [],
        notes: "Needs credit audit call scheduled.",
        agencies: {},
        activity: [act(3, "item", "2 negative items added from credit review"), act(5, "stage", "Converted from website lead")],
      },
      {
        id: "c4",
        assignee: "jasmine@example.com",
        name: "Priya Shah",
        email: "priya@example.com",
        phone: "(555) 019-0087",
        address: "12 Lake Rd, Scarsdale, NY 10583",
        stage: "graduated",
        joined: "2026-02-15",
        plan: "Founding · $99/mo",
        goal: "Buy first home",
        scores: { EQ: 712, EX: 705, TU: 718 },
        history: hist([668, 661, 670], [8, 10, 6, 12, 8]),
        items: [
          { id: uid(), creditor: "Convergent", account: "••1188", type: "Collection", balance: 312, reason: "Paid: request deletion", round: 3, status: s("deleted", "deleted", "deleted") },
          { id: uid(), creditor: "Comenity Bank", account: "••4410", type: "Late payment", balance: 0, reason: "Goodwill adjustment", round: 2, status: s("deleted", "updated", "deleted") },
        ],
        docs: { id: true, address: true, report: true, agreement: true },
        messages: [],
        invoices: [],
        notes: "Closed on her condo in November 🎉",
        agencies: { lexis: "done", innovis: "done", corelogic: "done", chex: "done", sage: "done", ews: "done", clarity: "done" },
        activity: [act(30, "stage", "Graduated 🎓"), act(45, "result", "Convergent deleted from all 3 bureaus")],
      },
    ],
    leads: [
      { id: uid(), name: "Jasmine Carter", email: "jasmine@example.com", phone: "(555) 011-3002", goal: "Buy a home", range: "550–619", monitoring: "IdentityIQ", createdAt: at(0, 8), status: "new" },
      { id: uid(), name: "Kevin Brooks", email: "kevin@example.com", phone: "(555) 017-6114", goal: "Car loan", range: "Under 550", createdAt: at(2), status: "contacted", lastContactAt: at(2, 11) },
      { id: uid(), name: "Tanya Ruiz", email: "tanya@example.com", phone: "(555) 019-2231", goal: "Buy a home", range: "620–679", createdAt: new Date(Date.now() - 12 * 6e4).toISOString(), status: "new", source: "facebook", timeline: "In the next 3 months", issues: ["Collections", "Late payments"], consent: { at: new Date(Date.now() - 12 * 6e4).toISOString(), text: "Sample consent" }, attribution: { campaign: "Homebuyer Credit Fix · Dec", ad: "Keys video 15s", form: "Free credit plan" }, externalId: "meta:demo1" },
      { id: uid(), name: "Brandon Hale", email: "brandon@example.com", phone: "(555) 013-7788", goal: "Car loan", range: "Under 550", createdAt: at(1, 19), status: "new", source: "credit-check", timeline: "3–6 months", issues: ["Charge-offs", "Too many inquiries"], attribution: { utm_source: "google", utm_campaign: "credit-repair-ny" } },
      { id: uid(), name: "Nia Thompson", email: "nia@example.com", phone: "(555) 016-4410", goal: "Rent an apartment", range: "550–619", createdAt: at(4), status: "booked", lastContactAt: at(4, 15), source: "instagram", timeline: "In the next 3 months", issues: ["Errors on my report"], attribution: { campaign: "Renters · Reels" } },
      { id: uid(), name: "Omar Said", email: "omar@example.com", phone: "", goal: "Just a fresh start", range: "Not sure", createdAt: at(18), status: "lost", lastContactAt: at(17), source: "website" },
    ],
    tasks: [
      { id: uid(), title: "Schedule credit audit call", clientId: "c3", due: daysAgo(1), done: false },
      { id: uid(), title: "Call new lead Jasmine Carter", due: todayISO(), done: false },
      { id: uid(), title: "Check Experian & TransUnion results", clientId: "c1", due: addDays(daysAgo(26), RESPONSE_DAYS), done: false, auto: true },
    ],
  };
}

/* ═══════════════════════════ Store (localStorage) ═══════════════════════════ */

const KEY = "7even-crm-v3";
const SERVER_STATE = seed();
let state: State = SERVER_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = JSON.parse(raw);
    else state = seed(); // fresh relative dates on first visit
  } catch {
    /* corrupt: fall back to seed */
  }
}

/** "local" = demo data in this browser. "remote" = live data from the server (nothing written to localStorage). */
let mode: "local" | "remote" = "local";
const changeHooks = new Set<(prev: State, next: State) => void>();

function emit() {
  if (mode === "local") {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }
  listeners.forEach((l) => l());
}

export function setState(fn: (s: State) => State) {
  load();
  const prev = state;
  state = fn(state);
  emit();
  if (prev !== state) changeHooks.forEach((h) => h(prev, state));
}

/** Swap in live data from the server. Doesn't trigger a save back. */
export function hydrate(next: State) {
  loaded = true;
  mode = "remote";
  state = next;
  emit();
}

/** Merge server copies of some clients in (after a save or a refresh) without triggering a save. */
export function absorbClients(clients: Client[]) {
  if (!clients.length) return;
  const m = new Map(clients.map((c) => [c.id, c]));
  state = { ...state, clients: [...state.clients.map((c) => m.get(c.id) ?? c), ...clients.filter((c) => !state.clients.some((x) => x.id === c.id))] };
  emit();
}

export const getState = () => (load(), state);
export const storeMode = () => mode;

/** Called after every local change, with the state before and after. Returns an unsubscribe. */
export function onChange(h: (prev: State, next: State) => void) {
  changeHooks.add(h);
  return () => changeHooks.delete(h);
}

/** An empty workspace for a brand-new live account. */
export function emptyState(): State {
  const s = seed();
  return { ...s, clients: [], leads: [], tasks: [], portalClientId: null, snoozed: {}, mail: {} };
}

export function resetDemo() {
  if (mode === "remote") return;
  state = seed();
  emit();
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  queueMicrotask(l);
  return () => listeners.delete(l);
}

function getSnapshot() {
  load();
  return state;
}

/** Subscribe to the whole store; `select` runs in render so it may return fresh objects. */
export function useStore<T>(select: (s: State) => T): T {
  const st = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_STATE);
  return select(st);
}

/* ═══════════════════════════ Actions ═══════════════════════════ */

export const newId = uid;
const nowISO = () => new Date().toISOString();
const first = (name: string) => name.split(" ")[0];
const bureauList = (bs: BureauKey[]) =>
  bs.length === 3 ? "all 3 bureaus" : bs.map((b) => BUREAUS[b].name).join(" & ");

function log(c: Client, kind: ActivityKind, text: string): Client {
  return { ...c, activity: [{ id: uid(), at: nowISO(), kind, text }, ...(c.activity ?? [])] };
}
function teamMsg(c: Client, body: string): Client {
  return { ...c, messages: [...c.messages, { id: uid(), from: "team", body, at: nowISO() }] };
}

export function updateClient(id: string, patch: Partial<Client> | ((c: Client) => Partial<Client>)) {
  setState((st) => ({
    ...st,
    clients: st.clients.map((c) => (c.id === id ? { ...c, ...(typeof patch === "function" ? patch(c) : patch) } : c)),
  }));
}

/** Apply a client transform and log it, in one write. */
export function clientAction(id: string, fn: (c: Client, st: State) => Client) {
  setState((st) => ({ ...st, clients: st.clients.map((c) => (c.id === id ? fn(c, st) : c)) }));
}

export function logActivity(id: string, kind: ActivityKind, text: string) {
  clientAction(id, (c) => log(c, kind, text));
}

export function setItemStatus(clientId: string, itemId: string, b: BureauKey, status: ItemStatus) {
  setState((st) => ({
    ...st,
    clients: st.clients.map((c) => {
      if (c.id !== clientId) return c;
      const item = c.items.find((i) => i.id === itemId);
      if (!item || item.status[b] === status) return c;
      let next: Client = { ...c, items: c.items.map((i) => (i.id === itemId ? { ...i, status: { ...i.status, [b]: status } } : i)) };
      next = log(next, "result", `${item.creditor}: ${STATUS_META[status].label.toLowerCase()} at ${BUREAUS[b].name}`);
      if (status === "deleted" && st.automations.notifyOnDelete) {
        next = teamMsg(next, `Great news, ${first(c.name)}! ${item.creditor} was deleted from your ${BUREAUS[b].name} report. 🎉`);
        next = log(next, "auto", `Automation: celebration message sent to ${first(c.name)}`);
      }
      return next;
    }),
  }));
}

/** Add letters to a client's file (newest first) and log it. */
export function saveLetters(clientId: string, letters: SavedLetter[], logText?: string) {
  clientAction(clientId, (c) => {
    const next = { ...c, letters: [...letters, ...lettersOf(c)] };
    return logText ? log(next, "item", logText) : next;
  });
}

export function updateLetter(clientId: string, letterId: string, patch: Partial<SavedLetter>) {
  clientAction(clientId, (c) => ({ ...c, letters: lettersOf(c).map((l) => (l.id === letterId ? { ...l, ...patch } : l)) }));
}

export function deleteLetter(clientId: string, letterId: string) {
  clientAction(clientId, (c) => ({ ...c, letters: lettersOf(c).filter((l) => l.id !== letterId) }));
}

export function markMailed(clientId: string, bureaus: BureauKey[], itemIds: string[], round: number, letter: string) {
  const today = todayISO();
  setState((st) => {
    const c = st.clients.find((x) => x.id === clientId);
    if (!c) return st;
    let next: Client = {
      ...c,
      stage: c.stage === "onboarding" ? "active" : c.stage,
      items: c.items.map((i) => {
        if (!itemIds.includes(i.id)) return i;
        const status = { ...i.status };
        const sent = { ...(i.sent ?? {}) };
        for (const b of bureaus) {
          if (status[b] === "deleted") continue;
          status[b] = "in_dispute";
          sent[b] = today;
        }
        return { ...i, status, sent, round: Math.max(i.round, round) };
      }),
    };
    next = log(next, "mailed", `${letter} mailed to ${bureauList(bureaus)} (${itemIds.length} item${itemIds.length === 1 ? "" : "s"})`);
    const tasks = [...st.tasks];
    if (st.automations.followUpOnMail) {
      tasks.push({ id: uid(), title: `Check ${bureauList(bureaus)} results`, clientId, due: addDays(today, RESPONSE_DAYS), done: false, auto: true });
      next = log(next, "auto", `Automation: follow-up task set for ${fmtDate(addDays(today, RESPONSE_DAYS))}`);
    }
    return { ...st, tasks, clients: st.clients.map((x) => (x.id === clientId ? next : x)) };
  });
}

export function toggleInvoice(clientId: string, invId: string) {
  setState((st) => ({
    ...st,
    clients: st.clients.map((c) => {
      if (c.id !== clientId) return c;
      const inv = c.invoices.find((i) => i.id === invId);
      if (!inv) return c;
      const paid = inv.status !== "paid";
      let next: Client = { ...c, invoices: c.invoices.map((i) => (i.id === invId ? { ...i, status: paid ? "paid" : "due" } : i)) };
      if (paid) {
        next = log(next, "payment", `${inv.label} paid · ${money(inv.amount)}`);
        if (st.automations.thankOnPayment) {
          next = teamMsg(next, `Thank you, ${first(c.name)}, your payment for ${inv.label.replace("Monthly service · ", "")} is received. 🙏`);
          next = log(next, "auto", "Automation: payment thank-you sent");
        }
      }
      return next;
    }),
  }));
}

/** Posts a friendly payment reminder to the client's portal messages (and logs it). */
export function remindInvoice(clientId: string, invId: string) {
  setState((st) => ({
    ...st,
    clients: st.clients.map((c) => {
      if (c.id !== clientId) return c;
      const inv = c.invoices.find((i) => i.id === invId);
      if (!inv || inv.status === "paid") return c;
      const now = new Date().toISOString();
      const how = inv.url ? " You can pay securely from the Billing section of your portal." : " Reply here if you'd like to pay by Zelle or another way.";
      let next: Client = { ...c, invoices: c.invoices.map((i) => (i.id === invId ? { ...i, remindedAt: now } : i)) };
      next = teamMsg(next, `Hi ${first(c.name)}, a quick reminder that ${inv.label} (${money(inv.amount)}) is still open.${how} Thank you!`);
      return log(next, "payment", `Payment reminder sent for ${inv.label}`);
    }),
  }));
}

/** Hands a client to a specialist (or unassigns with ""), logged on their timeline. */
export function assignClient(clientId: string, email: string, name?: string) {
  setState((st) => ({
    ...st,
    clients: st.clients.map((c) =>
      c.id !== clientId || (c.assignee ?? "") === email ? c : log({ ...c, assignee: email || undefined }, "stage", email ? `Assigned to ${name || email}` : "Unassigned"),
    ),
  }));
}

export function snooze(actionId: string) {
  setState((st) => ({ ...st, snoozed: { ...(st.snoozed ?? {}), [actionId]: addDays(todayISO(), 1) } }));
}

export function addLead(l: Omit<Lead, "id" | "createdAt" | "status">) {
  setState((st) => ({ ...st, leads: [{ source: "website", ...l, id: uid(), createdAt: nowISO(), status: "new" }, ...st.leads] }));
}

export function updateLead(id: string, patch: Partial<Lead>) {
  setState((st) => ({ ...st, leads: st.leads.map((l) => (l.id === id ? { ...l, ...patch, ...(patch.status && patch.status !== l.status && patch.status !== "new" ? { lastContactAt: l.lastContactAt ?? nowISO() } : {}) } : l)) }));
}

/** Pulls in leads that arrived on the server (website, check-up, Meta ads) without triggering a save. */
export function absorbLeads(leads: Lead[] | undefined) {
  if (!leads?.length) return;
  const known = new Set(state.leads.map((l) => l.id));
  const fresh = leads.filter((l) => !known.has(l.id));
  if (!fresh.length) return;
  state = { ...state, leads: [...fresh, ...state.leads].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
  emit();
}

export function convertLead(leadId: string): string {
  const id = uid();
  setState((st) => {
    const lead = st.leads.find((l) => l.id === leadId);
    if (!lead) return st;
    const base = 560;
    let client: Client = {
      id,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      address: "",
      stage: "onboarding",
      joined: todayISO(),
      plan: "Founding · $99/mo",
      goal: lead.goal,
      scores: { EQ: base, EX: base, TU: base },
      history: months.map((label) => ({ label, EQ: base, EX: base, TU: base })),
      items: [],
      docs: {},
      messages: [],
      invoices: [],
      assignee: lead.assignee,
      notes: [
        `Converted from ${lead.source && lead.source !== "website" ? `${lead.source} ` : "website "}lead. Self-reported range: ${lead.range}.${lead.monitoring ? ` Monitoring: ${lead.monitoring}.` : ""}`,
        lead.issues?.length ? `Said is hurting their credit: ${lead.issues.join(", ")}.` : "",
        lead.timeline ? `Timeline: ${lead.timeline}.` : "",
        lead.attribution?.campaign || lead.attribution?.utm_campaign ? `Campaign: ${lead.attribution.campaign ?? lead.attribution.utm_campaign}.` : "",
        lead.notes ?? "",
      ].filter(Boolean).join(" "),
      activity: [],
      agencies: {},
    };
    client = log(client, "stage", `Converted from ${lead.source && lead.source !== "website" ? lead.source : "website"} lead`);
    if (st.automations.welcomeOnConvert) {
      client = teamMsg(
        client,
        `Welcome to 7even Steps, ${first(lead.name)}! To get started I'll need a photo ID, 1 bill for proof of address, and your credit monitoring login. You can upload them in the Documents tab.`
      );
      client = log(client, "auto", "Automation: welcome message sent");
    }
    return { ...st, clients: [client, ...st.clients], leads: st.leads.map((l) => (l.id === leadId ? { ...l, status: "converted" } : l)) };
  });
  return id;
}

/* ═══════════════════════════ Action Center ═══════════════════════════ */

export type ActionItem = {
  id: string;
  priority: 1 | 2 | 3; // 1 urgent · 2 today · 3 soon
  kind: "overdue" | "due" | "next-round" | "ready" | "message" | "docs" | "invoice" | "lead" | "task";
  title: string;
  detail: string;
  href: string;
  cta: string;
  clientId?: string;
};

/** Everything Toni should do next, derived live from the data. */
export function deriveActions(st: State): ActionItem[] {
  const out: ActionItem[] = [];
  for (const c of st.clients) {
    if (c.stage === "graduated") continue;

    // Response clocks, grouped per bureau.
    for (const b of BUREAU_KEYS) {
      const clocks = c.items.map((i) => ({ i, k: clock(i, b) })).filter((x) => x.k);
      const overdue = clocks.filter((x) => x.k!.left < 0);
      const soon = clocks.filter((x) => x.k!.left >= 0 && x.k!.left <= 5);
      if (overdue.length)
        out.push({
          id: `od-${c.id}-${b}`, priority: 1, kind: "overdue", clientId: c.id,
          title: `${BUREAUS[b].name} is ${-overdue[0].k!.left} day${overdue[0].k!.left === -1 ? "" : "s"} past the 30-day window`,
          detail: `${overdue.map((x) => x.i.creditor).join(", ")}. Send a follow-up and request deletion of anything unverified.`,
          href: `/crm/letters?client=${c.id}&bureau=${b}&tpl=r3`, cta: "Send follow-up",
        });
      const verified = c.items.filter((i) => i.status[b] === "verified");
      if (verified.length)
        out.push({
          id: `nr-${c.id}-${b}`, priority: 2, kind: "next-round", clientId: c.id,
          title: `Round ${Math.max(...verified.map((i) => i.round)) + 1} ready for ${BUREAUS[b].name}`,
          detail: `${verified.map((i) => i.creditor).join(", ")} came back verified. Request the method of verification.`,
          href: `/crm/letters?client=${c.id}&bureau=${b}&tpl=r2`, cta: "Prepare round",
        });
    }
    const soonAll = BUREAU_KEYS.flatMap((b) => c.items.map((i) => ({ i, b, k: clock(i, b) })).filter((x) => x.k && x.k.left >= 0 && x.k.left <= 5));
    if (soonAll.length) {
      const bs = [...new Set(soonAll.map((x) => x.b))];
      const min = Math.min(...soonAll.map((x) => x.k!.left));
      out.push({
        id: `due-${c.id}`, priority: 2, kind: "due", clientId: c.id,
        title: `${bs.length === 1 ? BUREAUS[bs[0]].name : `${bs.length} bureaus`} due ${min === 0 ? "today" : `in ${min} day${min === 1 ? "" : "s"}`}`,
        detail: `${[...new Set(soonAll.map((x) => x.i.creditor))].join(", ")}. Check the monitoring report and log results.`,
        href: `/crm/clients/${c.id}`, cta: "Log results",
      });
    }
    const fresh = c.items.filter((i) => BUREAU_KEYS.some((b) => i.status[b] === "negative" && !i.sent?.[b]));
    if (fresh.length)
      out.push({
        id: `rd-${c.id}`, priority: c.stage === "onboarding" ? 2 : 3, kind: "ready", clientId: c.id,
        title: `${fresh.length} item${fresh.length === 1 ? "" : "s"} ready to dispute`,
        detail: `${fresh.map((i) => i.creditor).join(", ")} haven't been sent yet.`,
        href: `/crm/letters?client=${c.id}&tpl=r1`, cta: "Start round 1",
      });

    const lastMsg = c.messages[c.messages.length - 1];
    if (lastMsg?.from === "client")
      out.push({
        id: `msg-${c.id}`, priority: 1, kind: "message", clientId: c.id,
        title: "Waiting on your reply",
        detail: `“${lastMsg.body.length > 80 ? lastMsg.body.slice(0, 80) + "…" : lastMsg.body}”`,
        href: `/crm/clients/${c.id}?tab=messages`, cta: "Reply",
      });
    const missing = DOCS.filter((d) => !c.docs[d.key]);
    if (missing.length)
      out.push({
        id: `doc-${c.id}`, priority: 3, kind: "docs", clientId: c.id,
        title: `${missing.length} document${missing.length === 1 ? "" : "s"} missing`,
        detail: `${missing.map((d) => d.label.split(" (")[0]).join(", ")}`,
        href: `/crm/clients/${c.id}?tab=documents`, cta: "Review",
      });
    const due = c.invoices.filter((i) => i.status === "due");
    if (due.length)
      out.push({
        id: `inv-${c.id}`, priority: 3, kind: "invoice", clientId: c.id,
        title: `${money(due.reduce((n, i) => n + i.amount, 0))} payment due`,
        detail: `${due.map((i) => i.label.replace("Monthly service · ", "")).join(", ")}`,
        href: `/crm/clients/${c.id}?tab=billing`, cta: "Open billing",
      });
  }
  for (const l of st.leads.filter((l) => l.status === "new"))
    out.push({ id: `lead-${l.id}`, priority: 2, kind: "lead", title: `New lead: ${l.name}`, detail: `${l.goal} · ${l.range}${l.monitoring ? ` · ${l.monitoring}` : ""}`, href: "/crm/leads", cta: "Contact" });
  const today = todayISO();
  for (const t of st.tasks.filter((t) => !t.done && t.due <= today && !t.auto))
    out.push({ id: `task-${t.id}`, priority: t.due < today ? 1 : 2, kind: "task", clientId: t.clientId, title: t.title, detail: t.due < today ? `Overdue since ${fmtDate(t.due)}` : "Due today", href: "/crm/tasks", cta: "Open" });

  const today2 = todayISO();
  return out.filter((a) => !(st.snoozed?.[a.id] && st.snoozed[a.id] > today2)).sort((a, b) => a.priority - b.priority);
}

/* ═══════════════════════════ Derived helpers ═══════════════════════════ */

export const avgScore = (c: Pick<Client, "scores">) => Math.round((c.scores.EQ + c.scores.EX + c.scores.TU) / 3);

export const scoreGain = (c: Client) => {
  const f = c.history[0];
  if (!f) return 0;
  return avgScore(c) - Math.round((f.EQ + f.EX + f.TU) / 3);
};

export const deletedCount = (c: Client) =>
  c.items.reduce((n, i) => n + Object.values(i.status).filter((x) => x === "deleted").length, 0);

export { scoreBand } from "./score";

export const STATUS_META: Record<ItemStatus, { label: string; bg: string; fg: string }> = {
  negative:   { label: "Negative",   bg: "rgba(208,72,88,0.10)",  fg: "#b13245" },
  in_dispute: { label: "In dispute", bg: "rgba(201, 162, 76,0.18)",  fg: "#80601a" },
  deleted:    { label: "Deleted",    bg: "rgba(47, 158, 143,0.18)", fg: "#17675c" },
  updated:    { label: "Updated",    bg: "rgba(124, 107, 196,0.16)", fg: "#4c3f99" },
  verified:   { label: "Verified",   bg: "rgba(15, 31, 61,0.08)",    fg: "#4b5a78" },
};

export const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export const fmtDate = (iso: string) =>
  new Date(iso.length === 10 ? iso + "T12:00:00" : iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export const fmtShort = (iso: string) =>
  new Date(iso.length === 10 ? iso + "T12:00:00" : iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export const timeAgo = (iso: string) => {
  const d = Math.round((Date.now() - new Date(iso).getTime()) / DAY);
  if (d <= 0) return "Today";
  if (d === 1) return "Yesterday";
  if (d < 30) return `${d} days ago`;
  return fmtDate(iso);
};
