import { describe, expect, it } from "vitest";
import { LESSONS, TOPICS, lessonKey, lessonsDone, recommendLessons } from "../education";
import type { Client, DisputeItem } from "../store";

const item = (type: DisputeItem["type"]): DisputeItem => ({ id: type, creditor: "X", account: "", type, balance: 0, reason: "", round: 1, status: { EQ: "negative", EX: "negative", TU: "negative" } });

describe("lesson library", () => {
  it("has unique slugs, a known topic, and a valid quiz answer for every lesson", () => {
    expect(new Set(LESSONS.map((l) => l.slug)).size).toBe(LESSONS.length);
    for (const l of LESSONS) {
      expect(TOPICS.map((t) => t.key)).toContain(l.topic);
      expect(l.slug).toMatch(/^[a-z0-9-]+$/);
      expect(l.quiz.answer).toBeGreaterThanOrEqual(0);
      expect(l.quiz.answer).toBeLessThan(l.quiz.options.length);
      expect(l.sections.length).toBeGreaterThan(0);
      expect(lessonKey(l.slug).length).toBeLessThanOrEqual(60); // fits the portal's habit-key limit
    }
  });

  it("never promises results (CROA)", () => {
    const text = JSON.stringify(LESSONS).toLowerCase();
    expect(text).not.toMatch(/we guarantee|guaranteed (removal|deletion|increase)|will be removed/);
  });
});

describe("recommendLessons", () => {
  const base = { items: [] as DisputeItem[], goal: "", habits: {} as Client["habits"] };

  it("starts with the basics, then fits their items and goal", () => {
    const r = recommendLessons({ ...base, items: [item("Collection"), item("Late payment")], goal: "Buy a home" }, 6).map((l) => l.slug);
    expect(r.slice(0, 2)).toEqual(["how-credit-scores-work", "your-right-to-dispute"]);
    expect(r).toContain("collections-and-debt-validation");
    expect(r).toContain("late-payments-and-goodwill");
    expect(r).toContain("getting-mortgage-ready");
  });

  it("suggests utilization only when cards are 30%+ used", () => {
    const low = recommendLessons({ ...base, accounts: [{ id: "a", creditor: "C", kind: "Revolving", limit: 1000, balance: 100, opened: "2020-01", status: "Open" }] }, 20);
    const high = recommendLessons({ ...base, accounts: [{ id: "a", creditor: "C", kind: "Revolving", limit: 1000, balance: 500, opened: "2020-01", status: "Open" }] }, 20);
    expect(low.map((l) => l.slug)).not.toContain("credit-utilization");
    expect(high.map((l) => l.slug)).toContain("credit-utilization");
  });

  it("moves finished lessons to the end and counts them", () => {
    const habits = { [lessonKey("how-credit-scores-work")]: true };
    const r = recommendLessons({ ...base, habits }, 20);
    expect(r[0].slug).toBe("your-right-to-dispute");
    expect(r[r.length - 1].slug).toBe("how-credit-scores-work");
    expect(lessonsDone({ habits })).toBe(1);
  });
});
