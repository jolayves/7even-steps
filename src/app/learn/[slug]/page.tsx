import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LESSONS, TOPICS, lessonBySlug } from "@/lib/education";
import { Logo } from "@/components/Logo";
import { MotionBackground } from "@/components/MotionBackground";
import { LessonQuiz } from "@/components/LessonQuiz";

export const dynamicParams = false;
export const generateStaticParams = () => LESSONS.map((l) => ({ slug: l.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const l = lessonBySlug((await params).slug);
  return l ? { title: `${l.title} · Credit Academy · 7even Steps`, description: l.summary } : {};
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const l = lessonBySlug((await params).slug);
  if (!l) notFound();
  const i = LESSONS.indexOf(l);
  const next = LESSONS[(i + 1) % LESSONS.length];
  const topic = TOPICS.find((t) => t.key === l.topic)!;

  return (
    <main className="relative min-h-screen overflow-x-hidden">
      <MotionBackground calm />
      <article className="relative mx-auto max-w-2xl px-5 pb-20 pt-8">
        <div className="flex items-center justify-between">
          <a href="/" className="text-[color:var(--color-ink)]"><Logo size={26} /></a>
          <Link href="/learn" className="text-[13px] text-[color:var(--color-ink-soft)] hover:text-[color:var(--color-ink)]">← All lessons</Link>
        </div>
        <div className="mt-10">
          <div className="label">{topic.title} · {l.mins} min read</div>
          <h1 className="display mt-3 text-[clamp(2rem,5vw,3rem)] leading-[1.05] tracking-[-0.02em]">{l.title}</h1>
          <p className="mt-3 text-[17px] text-[color:var(--color-ink-soft)]">{l.summary}</p>
        </div>

        {l.sections.map((s) => (
          <section key={s.h} className="mt-9">
            <h2 className="display text-[22px]">{s.h}</h2>
            {s.p.map((p, n) => <p key={n} className="mt-3 text-[16px] leading-[1.75] text-[color:var(--color-ink)]/90">{p}</p>)}
          </section>
        ))}

        <div className="mt-10 rounded-3xl bg-[color:var(--color-sage-soft)]/50 p-6">
          <div className="label">Key takeaways</div>
          <ul className="mt-3 grid gap-2 text-[15px]">
            {l.takeaways.map((t) => <li key={t} className="flex gap-2.5"><span className="text-[#17675c]">✓</span>{t}</li>)}
          </ul>
        </div>

        <LessonQuiz quiz={l.quiz} />

        <div className="mt-10 overflow-hidden rounded-[28px] bg-[color:var(--color-ink)] p-7 text-white shadow-fluid-strong">
          <h2 className="display text-[24px] leading-tight">Want a plan for your own credit?</h2>
          <p className="mt-2 text-[14.5px] text-white/70">Answer 5 quick questions and get a personal plan. Free, no card, no hard pull.</p>
          <a href="/check" className="btn btn-gold mt-5">Take the free check-up →</a>
        </div>

        <Link href={`/learn/${next.slug}`} className="card-elev mt-6 block p-5 transition hover:-translate-y-0.5">
          <div className="label">Next lesson</div>
          <div className="display mt-1 text-[18px]">{next.title} →</div>
        </Link>

        <p className="mt-10 text-center text-[12px] text-[color:var(--color-ink-mute)]">General education, not legal advice. Results vary and no specific outcome is guaranteed.</p>
      </article>
    </main>
  );
}
