"use client";

import { useState } from "react";
import type { Lesson } from "@/lib/education";

/** One check-your-understanding question at the end of a lesson. */
export function LessonQuiz({ quiz, onCorrect }: { quiz: Lesson["quiz"]; onCorrect?: () => void }) {
  const [pick, setPick] = useState<number | null>(null);
  const right = pick === quiz.answer;
  return (
    <div className="card-elev mt-8 p-6">
      <div className="label">Quick check</div>
      <p className="mt-2 text-[16px] font-medium">{quiz.q}</p>
      <div className="mt-4 grid gap-2">
        {quiz.options.map((o, i) => {
          const chosen = pick === i;
          const style = pick == null ? "border-[color:var(--color-line-strong)] bg-white/70 hover:border-[color:var(--color-ink)]" : i === quiz.answer ? "border-[#2f9e8f] bg-[rgba(47,158,143,0.12)]" : chosen ? "border-[#c2394d] bg-[rgba(194,57,77,0.08)]" : "border-[color:var(--color-line)] opacity-60";
          return (
            <button
              key={o}
              type="button"
              disabled={pick != null && right}
              onClick={() => { setPick(i); if (i === quiz.answer) onCorrect?.(); }}
              className={`rounded-2xl border px-4 py-3 text-left text-[15px] transition ${style}`}
            >
              {o}
            </button>
          );
        })}
      </div>
      {pick != null && (
        <p className={`mt-3 text-[14px] ${right ? "text-[#17675c]" : "text-[#c2394d]"}`}>
          {right ? "✓ Right. " : "Not quite. Try again. "}
          {right && quiz.why}
        </p>
      )}
    </div>
  );
}
