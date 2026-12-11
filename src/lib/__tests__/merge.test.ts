import { describe, expect, it } from "vitest";
import { mergeTeamWrite } from "../server/merge";
import type { Client } from "../store";

const base = (over: Partial<Client> = {}): Client => ({
  id: "c", name: "A B", email: "a@b.co", phone: "", address: "", stage: "active", joined: "2026-10-01", plan: "", goal: "",
  scores: { EQ: 0, EX: 0, TU: 0 }, history: [], items: [], docs: {}, messages: [], invoices: [], notes: "", activity: [], agencies: {},
  ...over,
});

describe("mergeTeamWrite (billing fields)", () => {
  it("keeps an invoice Stripe marked paid even if the team's copy says due, and clears the decline flag", () => {
    const existing = base({ invoices: [{ id: "i", label: "Nov", amount: 99, date: "2026-12-01", status: "paid", stripe: "in_1", paidAt: "2026-12-02T00:00:00Z" }] });
    const incoming = base({ invoices: [{ id: "i", label: "Nov", amount: 99, date: "2026-12-01", status: "due", stripe: "in_1", failedAt: "2026-12-01T05:00:00Z" }] });
    const out = mergeTeamWrite(incoming, existing).invoices[0];
    expect(out.status).toBe("paid");
    expect(out.paidAt).toBe("2026-12-02T00:00:00Z");
    expect(out.failedAt).toBeUndefined();
  });

  it("keeps a decline flag the webhook set when the team's copy doesn't know about it", () => {
    const existing = base({ invoices: [{ id: "i", label: "Nov", amount: 99, date: "2026-12-01", status: "due", stripe: "in_1", failedAt: "2026-12-03T00:00:00Z" }] });
    const incoming = base({ invoices: [{ id: "i", label: "Nov", amount: 99, date: "2026-12-01", status: "due", stripe: "in_1", remindedAt: "2026-12-04T00:00:00Z" }] });
    const out = mergeTeamWrite(incoming, existing).invoices[0];
    expect(out.failedAt).toBe("2026-12-03T00:00:00Z");
    expect(out.remindedAt).toBe("2026-12-04T00:00:00Z");
  });
});
