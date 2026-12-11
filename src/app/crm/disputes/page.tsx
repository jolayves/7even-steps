"use client";

import Link from "next/link";
import { BUREAUS, BUREAU_KEYS, type BureauKey } from "@/lib/brand";
import { clock, fmtShort, useStore, type Client, type DisputeItem } from "@/lib/store";
import { PageHead } from "@/components/PageHead";
import { ClockRing, HelpTip } from "@/components/crm";

type Line = { c: Client; i: DisputeItem; b: BureauKey; k: ReturnType<typeof clock> };

const LANES: { key: string; title: string; hint: string; color: string; test: (l: Line) => boolean; cta?: (l: Line) => { href: string; label: string } }[] = [
  {
    key: "late", title: "Past 30 days", color: "#c2394d",
    hint: "The bureau hasn't responded in time. Send a follow-up letter asking them to delete anything they couldn't verify.",
    test: (l) => !!l.k && l.k.left < 0,
    cta: (l) => ({ href: `/crm/letters?client=${l.c.id}&bureau=${l.b}&tpl=r3`, label: "Follow up" }),
  },
  {
    key: "soon", title: "Due within 5 days", color: "#c9a24c",
    hint: "Results should land any day. Check the client's monitoring report and update each status.",
    test: (l) => !!l.k && l.k.left >= 0 && l.k.left <= 5,
    cta: (l) => ({ href: `/crm/clients/${l.c.id}`, label: "Log result" }),
  },
  {
    key: "wait", title: "Waiting on bureau", color: "#2b59c3",
    hint: "Letters are out and the clock is running. Nothing to do yet.",
    test: (l) => !!l.k && l.k.left > 5,
  },
  {
    key: "verified", title: "Ready for next round", color: "#4c3f99",
    hint: "The bureau says it verified the item. Next step: ask HOW they verified it (method of verification).",
    test: (l) => l.i.status[l.b] === "verified",
    cta: (l) => ({ href: `/crm/letters?client=${l.c.id}&bureau=${l.b}&tpl=r2`, label: `Round ${l.i.round + 1}` }),
  },
  {
    key: "new", title: "Not sent yet", color: "#4b5a78",
    hint: "Negative items that haven't been disputed with this bureau yet.",
    test: (l) => l.i.status[l.b] === "negative" && !l.i.sent?.[l.b],
    cta: (l) => ({ href: `/crm/letters?client=${l.c.id}&bureau=${l.b}&tpl=r1`, label: "Round 1" }),
  },
];

export default function DisputesPage() {
  const clients = useStore((s) => s.clients.filter((c) => c.stage !== "graduated"));
  const all = useStore((s) => s.clients);
  const lines: Line[] = clients.flatMap((c) => c.items.flatMap((i) => BUREAU_KEYS.map((b) => ({ c, i, b, k: clock(i, b) }))));

  const totalLines = all.reduce((n, c) => n + c.items.length * 3, 0);
  const resolved = all.reduce((n, c) => n + c.items.reduce((m, i) => m + BUREAU_KEYS.filter((b) => ["deleted", "updated", "verified"].includes(i.status[b])).length, 0), 0);
  const deleted = all.reduce((n, c) => n + c.items.reduce((m, i) => m + BUREAU_KEYS.filter((b) => i.status[b] === "deleted").length, 0), 0);
  const rate = resolved ? Math.round((deleted / resolved) * 100) : 0;

  return (
    <>
      <PageHead
        eyebrow="Every dispute, every bureau"
        title={<span className="flex items-center">Dispute Tracker<HelpTip>Each card is one item at one bureau. Cards move between lanes on their own as the 30-day clock runs and you log results.</HelpTip></span>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          ["In flight", lines.filter((l) => l.k).length, "Waiting on a bureau"],
          ["Past due", lines.filter((l) => l.k && l.k.left < 0).length, "Need a follow-up"],
          ["Deletion rate", `${rate}%`, "Of bureau results so far"],
          ["Line items", totalLines, "Items × 3 bureaus"],
        ].map(([l, v, s]) => (
          <div key={l as string} className="card-elev p-5">
            <div className="label">{l}</div>
            <div className="display tabular mt-2 text-[32px] leading-none">{v}</div>
            <div className="mt-2 text-[12px] text-[color:var(--color-ink-mute)]">{s}</div>
          </div>
        ))}
      </div>

      <div className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-4 lg:-mx-10 lg:px-10">
        {LANES.map((lane) => {
          const items = lines.filter(lane.test).sort((a, b) => (a.k?.left ?? 99) - (b.k?.left ?? 99));
          return (
            <div key={lane.key} className="glass w-[300px] shrink-0 snap-start rounded-[24px] p-3">
              <div className="flex items-center justify-between px-2 pb-1 pt-1">
                <span className="flex items-center gap-2 text-[13.5px] font-medium">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: lane.color }} />
                  {lane.title}
                </span>
                <span className="rounded-full bg-white px-2 text-[12px] text-[color:var(--color-ink-mute)]">{items.length}</span>
              </div>
              <p className="px-2 pb-3 text-[11.5px] leading-relaxed text-[color:var(--color-ink-mute)]">{lane.hint}</p>
              <div className="grid gap-2">
                {items.length === 0 && <div className="rounded-2xl border border-dashed border-[color:var(--color-line-strong)] p-5 text-center text-[12px] text-[color:var(--color-ink-mute)]">Empty</div>}
                {items.map((l) => {
                  const cta = lane.cta?.(l);
                  return (
                    <div key={`${l.i.id}-${l.b}`} className="rounded-2xl border border-[color:var(--color-line)] bg-white p-3.5 shadow-[var(--shadow-warm-sm)]">
                      <div className="flex items-start gap-3">
                        {l.k && <ClockRing left={l.k.left} elapsed={l.k.elapsed} size={42} />}
                        <div className="min-w-0 flex-1">
                          <Link href={`/crm/clients/${l.c.id}`} className="text-[14px] font-medium hover:underline">{l.i.creditor}</Link>
                          <div className="text-[12px] text-[color:var(--color-ink-mute)]">{l.c.name} · {BUREAUS[l.b].name}</div>
                          <div className="mt-1 text-[11.5px] text-[color:var(--color-ink-soft)]">
                            Round {l.i.round} · {l.i.type}
                            {l.k && <> · due {fmtShort(l.k.due)}</>}
                          </div>
                        </div>
                      </div>
                      {cta && <Link href={cta.href} className="btn btn-ghost mt-3 w-full py-1.5 text-[12px]">{cta.label} →</Link>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
