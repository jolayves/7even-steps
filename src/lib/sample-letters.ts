/* Letters the demo clients "already sent", rebuilt from their item mailing dates. Real clients start empty. */

import { BUREAUS, BUREAU_KEYS, type BureauKey } from "./brand";
import { composeLetter } from "./writer";
import type { Client, SavedLetter } from "./store";

const DAY = 86_400_000;

export function sampleLetters(c: Client): SavedLetter[] {
  if (c.id !== "c1" && c.id !== "c2") return [];
  const groups = new Map<string, { b: BureauKey; sent: string; items: Client["items"] }>();
  for (const i of c.items)
    for (const b of BUREAU_KEYS) {
      const sent = i.sent?.[b];
      if (!sent) continue;
      const k = `${b}:${sent}`;
      const g = groups.get(k) ?? { b, sent, items: [] };
      g.items.push(i);
      groups.set(k, g);
    }
  return [...groups.values()]
    .map(({ b, sent, items }): SavedLetter => {
      const round = Math.max(...items.map((i) => i.round));
      const mov = round >= 2;
      const old = Date.now() - new Date(sent + "T12:00:00").getTime() > 20 * DAY;
      return {
        id: `s-${c.id}-${b}-${sent}`,
        date: sent,
        title: mov ? "Round 2 · Method of verification" : "Round 1 · Dispute inaccurate items",
        re: mov ? "Request for method of verification" : "Dispute of inaccurate information",
        to: [...BUREAUS[b].address],
        recipient: BUREAUS[b].name,
        bureau: b,
        round,
        body: composeLetter({ template: mov ? "mov" : "inaccurate", tone: "Professional", notes: "", recipient: BUREAUS[b].name, client: c, items }),
        items: items.map((i) => ({ id: i.id, creditor: i.creditor, account: i.account, type: i.type })),
        source: "template",
        mailed: sent,
        shared: true,
        clientMailed: old ? { at: `${sent}T18:00:00` } : undefined,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const lettersOf = (c: Client) => c.letters ?? sampleLetters(c);
