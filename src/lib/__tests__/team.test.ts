import { describe, expect, it } from "vitest";
import { autoAssign, filterByOwner, ownerOf, suggestAssignee, unassigned, workload, type Member } from "../team";
import type { Client, Task } from "../store";

const team: Member[] = [
  { email: "owner@x.co", name: "Toni", role: "owner" },
  { email: "jas@x.co", name: "Jas", role: "staff" },
  { email: "dre@x.co", name: "Dre", role: "staff" },
];

const c = (id: string, over: Partial<Client> = {}): Client => ({
  id, name: id, email: `${id}@c.co`, phone: "", address: "", stage: "active", joined: "2026-10-01", plan: "", goal: "",
  scores: { EQ: 0, EX: 0, TU: 0 }, history: [], items: [], docs: {}, messages: [], invoices: [], notes: "", activity: [], agencies: {},
  ...over,
});

describe("ownerOf / unassigned", () => {
  it("matches emails case-insensitively and treats departed teammates as unassigned", () => {
    expect(ownerOf({ assignee: "JAS@x.co" }, team)?.name).toBe("Jas");
    expect(ownerOf({ assignee: "gone@x.co" }, team)).toBeNull();
    const list = [c("a", { assignee: "jas@x.co" }), c("b", { assignee: "gone@x.co" }), c("d"), c("g", { stage: "graduated" })];
    expect(unassigned(list, team).map((x) => x.id)).toEqual(["b", "d"]);
  });
});

describe("suggestAssignee", () => {
  it("prefers the least-loaded specialist over the owner", () => {
    const list = [c("a", { assignee: "jas@x.co" }), c("b", { assignee: "jas@x.co" }), c("d", { assignee: "dre@x.co" })];
    expect(suggestAssignee(team, list)?.email).toBe("dre@x.co");
  });
  it("counts only clients being worked", () => {
    const list = [c("a", { assignee: "dre@x.co", stage: "graduated" }), c("b", { assignee: "jas@x.co" })];
    expect(suggestAssignee(team, list)?.email).toBe("dre@x.co");
  });
  it("falls back to the owner when there are no specialists, and null with no team", () => {
    expect(suggestAssignee([team[0]], [])?.email).toBe("owner@x.co");
    expect(suggestAssignee([], [])).toBeNull();
  });
});

describe("autoAssign", () => {
  it("spreads unassigned clients evenly", () => {
    const list = [c("a", { assignee: "jas@x.co" }), c("1"), c("2"), c("3")];
    const out = autoAssign(list, team);
    const counts = Object.values(out).reduce<Record<string, number>>((m, e) => ((m[e] = (m[e] ?? 0) + 1), m), {});
    expect(Object.keys(out).sort()).toEqual(["1", "2", "3"]);
    // Jas already had one, so Dre takes two and Jas one: 2 each.
    expect(counts).toEqual({ "dre@x.co": 2, "jas@x.co": 1 });
  });
});

describe("workload", () => {
  it("counts clients, open items, overdue clocks, tasks and money owed", () => {
    const mine = c("a", {
      assignee: "jas@x.co",
      items: [
        { id: "i", creditor: "X", account: "", type: "Collection", balance: 0, reason: "", round: 1, status: { EQ: "in_dispute", EX: "deleted", TU: "negative" }, sent: { EQ: "2026-10-01", EX: "2026-10-01" } },
      ],
      invoices: [{ id: "v", label: "Nov", amount: 99, date: "2026-12-01", status: "due" }],
    });
    const tasks: Task[] = [
      { id: "t1", title: "x", clientId: "a", due: "2026-12-11", done: false },
      { id: "t2", title: "y", assignee: "jas@x.co", due: "2026-12-11", done: false },
      { id: "t3", title: "z", assignee: "dre@x.co", clientId: "a", due: "2026-12-11", done: false },
      { id: "t4", title: "done", clientId: "a", due: "2026-12-11", done: true },
    ];
    const w = workload(team[1], [mine, c("b", { assignee: "dre@x.co" })], tasks, "2026-12-11");
    expect(w).toMatchObject({ clients: 1, working: 1, openItems: 2, overdue: 1, openTasks: 2, deletions: 1, outstanding: 99 });
  });
});

describe("filterByOwner", () => {
  const list = [c("a", { assignee: "jas@x.co" }), c("b", { assignee: "dre@x.co" }), c("d")];
  it("filters mine, unassigned and by person", () => {
    expect(filterByOwner(list, "all", "jas@x.co", team).length).toBe(3);
    expect(filterByOwner(list, "mine", "jas@x.co", team).map((x) => x.id)).toEqual(["a"]);
    expect(filterByOwner(list, "unassigned", undefined, team).map((x) => x.id)).toEqual(["d"]);
    expect(filterByOwner(list, "dre@x.co", undefined, team).map((x) => x.id)).toEqual(["b"]);
  });
});
