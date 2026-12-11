import type { Metadata } from "next";
import Link from "next/link";
import { LESSONS, TOPICS } from "@/lib/education";
import { Logo } from "@/components/Logo";
import { MotionBackground } from "@/components/MotionBackground";

export const metadata: Metadata = {
  title: "Credit Academy · free credit lessons · 7even Steps Credit Repair",
  description: "Short, plain-English lessons on credit scores, your dispute rights, collections, utilization, buying a home and protecting your identity.",
};

/** Public education library: helps people for free, and brings search traffic to the check-up. */
export default function LearnIndex() {
  return (
    <main className="relative min-h-screen overflow-x-hidden">
      <MotionBackground calm />
      <div className="relative mx-auto max-w-5xl px-5 pb-20 pt-8">
        <div className="flex items-center justify-between">
          <a href="/" className="text-[color:var(--color-ink)]"><Logo size={28} /></a>
          <a href="/check" className="btn btn-ink py-2.5 text-[14px]">Free credit check-up →</a>
        </div>
        <div className="mt-12 max-w-2xl">
          <div className="label">Credit Academy · free</div>
          <h1 className="display mt-3 text-[clamp(2.4rem,6vw,4rem)] leading-[1.02] tracking-[-0.025em]">Learn how credit really works</h1>
          <p className="mt-4 text-[17px] text-[color:var(--color-ink-soft)]">
            {LESSONS.length} short lessons, a few minutes each, on your score, your rights and the habits that keep it climbing.
          </p>
        </div>

        {TOPICS.map((t) => {
          const list = LESSONS.filter((l) => l.topic === t.key);
          if (!list.length) return null;
          return (
            <section key={t.key} className="mt-12">
              <h2 className="display text-2xl">{t.title}</h2>
              <p className="mt-1 text-[14px] text-[color:var(--color-ink-mute)]">{t.blurb}</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((l) => (
                  <Link key={l.slug} href={`/learn/${l.slug}`} className="card-elev group flex flex-col p-6 transition hover:-translate-y-0.5">
                    <div className="label">{l.mins} min read</div>
                    <h3 className="display mt-2 text-[19px] leading-snug">{l.title}</h3>
                    <p className="mt-2 flex-1 text-[14px] leading-relaxed text-[color:var(--color-ink-soft)]">{l.summary}</p>
                    <span className="mt-4 text-[13px] text-[color:var(--color-terracotta-deep)] transition group-hover:translate-x-0.5">Read lesson →</span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}

        <p className="mt-16 text-center text-[12px] text-[color:var(--color-ink-mute)]">
          General education, not legal advice. Results vary and no specific outcome is guaranteed.
        </p>
      </div>
    </main>
  );
}
