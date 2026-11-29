"use client";

import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { pick } from "@/lib/i18n";

interface LessonQuizProps {
  question: string;
  url?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function LessonQuiz({ question, url, options, correctIndex, explanation }: LessonQuizProps) {
  const { lang } = useLanguage();
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const correct = selected === correctIndex;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
        {pick(lang, "Vérifiez vos acquis", "تحقق من فهمك")}
      </p>
      <h2 className="mt-2 text-lg font-bold leading-8 text-ink">{question}</h2>
      {url && (
        <p
          dir="ltr"
          className="mt-3 overflow-x-auto rounded-xl bg-slate-50 px-3 py-2.5 text-left font-mono text-xs text-slate-700 ring-1 ring-inset ring-slate-200"
        >
          {url}
        </p>
      )}

      <div className="mt-4 grid gap-2">
        {options.map((option, index) => {
          const isSelected = selected === index;
          const isCorrect = answered && index === correctIndex;
          const isWrong = answered && isSelected && !correct;

          return (
            <button
              key={option}
              type="button"
              disabled={answered}
              onClick={() => setSelected(index)}
              className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-start text-sm leading-6 transition ${
                isCorrect
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : isWrong
                    ? "border-red-300 bg-red-50 text-red-900"
                    : answered
                      ? "border-slate-200 bg-slate-50 text-slate-500"
                      : "border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:bg-brand-50/50"
              }`}
            >
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-current/30 text-[10px] font-bold">
                {isCorrect ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : isWrong ? (
                  <XCircle className="h-4 w-4" />
                ) : (
                  index + 1
                )}
              </span>
              <span dir="auto" className="min-w-0 break-words">
                {option}
              </span>
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          className={`mt-4 rounded-2xl p-4 text-sm leading-7 ${
            correct
              ? "bg-emerald-50 text-emerald-900 ring-1 ring-inset ring-emerald-100"
              : "bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-100"
          }`}
        >
          <p className="font-bold">
            {correct
              ? pick(lang, "Bonne réponse.", "إجابة صحيحة.")
              : pick(lang, "Ce n'est pas la bonne réponse.", "ليست الإجابة الصحيحة.")}
          </p>
          <p className="mt-1">{explanation}</p>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold underline-offset-4 hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {pick(lang, "Réessayer", "أعد المحاولة")}
          </button>
        </div>
      )}
    </section>
  );
}
