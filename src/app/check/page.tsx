import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { MotionBackground } from "@/components/MotionBackground";
import { CreditCheckup } from "@/components/CreditCheckup";

export const metadata: Metadata = {
  title: "Free credit check-up · 7even Steps Credit Repair",
  description: "Answer 5 quick questions about your credit and get a personal plan for what to dispute, what to fix and what to build. Free, no card, no hard pull.",
  openGraph: { title: "Free credit check-up", description: "5 questions. A personal plan for your credit. Free, no hard pull." },
};

/** Landing page for ads and people searching for credit help: a short quiz that becomes a lead. */
export default function CheckPage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden">
      <MotionBackground calm />
      <div className="relative mx-auto flex max-w-2xl flex-col px-5 pb-16 pt-8">
        <a href="/" className="text-[color:var(--color-ink)]"><Logo size={28} /></a>
        <div className="mt-10">
          <div className="label">Free · 2 minutes · no hard pull</div>
          <h1 className="display mt-3 text-[clamp(2.2rem,6vw,3.6rem)] leading-[1.02] tracking-[-0.025em]">Your free credit check-up</h1>
          <p className="mt-4 max-w-lg text-[16px] text-[color:var(--color-ink-soft)]">
            Answer five quick questions and get a personal plan: what can be disputed, what to fix first, and how long it usually takes.
          </p>
        </div>
        <div className="card-elev shadow-fluid mt-8 p-6 sm:p-8">
          <CreditCheckup />
        </div>
        <p className="mt-6 text-center text-[11.5px] leading-relaxed text-[color:var(--color-ink-mute)]">
          This check-up doesn&apos;t look at your credit report and won&apos;t affect your score. Results vary and no specific outcome is guaranteed.
          You have the right to dispute inaccurate information with the credit bureaus yourself, for free.
        </p>
      </div>
    </main>
  );
}
