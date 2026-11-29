import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Clock, Lightbulb, ScanLine, ShieldCheck } from "lucide-react";
import { BackLink } from "@/components/page-header";
import { LessonQuiz } from "@/components/learn/lesson-quiz";
import { pick } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";
import { getLesson, getLessons } from "@/lib/lessons";

export function generateStaticParams() {
  return getLessons("fr").map((lesson) => ({ slug: lesson.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const lang = await getServerLang();
  const lesson = getLesson(slug, lang);

  if (!lesson) {
    return { title: pick(lang, "Leçon introuvable", "الدرس غير موجود") };
  }

  return {
    title: lesson.title,
    description: lesson.summary,
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const lang = await getServerLang();
  const lessons = getLessons(lang);
  const lesson = getLesson(slug, lang);

  if (!lesson) {
    notFound();
  }

  const currentIndex = lessons.findIndex((item) => item.slug === lesson.slug);
  const nextLesson = lessons[(currentIndex + 1) % lessons.length];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <BackLink href="/learn" label={pick(lang, "Toutes les leçons", "كل الدروس")} />

      <header className="mt-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-brand-50 px-2.5 py-1 font-bold text-brand-700">
            {lesson.level}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {lesson.duration}
          </span>
          <span className="text-slate-300">·</span>
          <span>
            {pick(
              lang,
              `Leçon ${currentIndex + 1} sur ${lessons.length}`,
              `درس ${currentIndex + 1} من ${lessons.length}`,
            )}
          </span>
        </div>

        <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
          {lesson.title}
        </h1>
        <p className="mt-3 text-sm leading-8 text-slate-600 sm:text-base">{lesson.summary}</p>
      </header>

      <article className="mt-8 space-y-5">
        {lesson.sections.map((section, index) => (
          <section
            key={section.heading}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-50 text-xs font-bold text-brand-700">
                {index + 1}
              </span>
              <h2 className="mt-0.5 text-lg font-bold leading-8 text-ink">{section.heading}</h2>
            </div>

            <div className="mt-3 space-y-3 ps-11">
              {section.body.map((paragraph) => (
                <p key={paragraph} className="text-sm leading-8 text-slate-600">
                  {paragraph}
                </p>
              ))}

              {section.tips && section.tips.length > 0 && (
                <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-inset ring-amber-100">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <Lightbulb className="h-4 w-4" />
                    {pick(lang, "À retenir", "خذها معك")}
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {section.tips.map((tip) => (
                      <li key={tip} className="flex gap-2 text-xs leading-6 text-amber-900/90">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber-600" />
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        ))}
      </article>

      <div className="mt-6">
        <LessonQuiz
          question={lesson.quiz.question}
          url={lesson.quiz.url}
          options={lesson.quiz.options}
          correctIndex={lesson.quiz.correctIndex}
          explanation={lesson.quiz.explanation}
        />
      </div>

      <div className="mt-6 grid gap-4 rounded-3xl border border-brand-200 bg-brand-50 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <ShieldCheck className="h-5 w-5 text-brand-700" />
            {pick(
              lang,
              "Mettez-le en pratique sur un vrai lien",
              "طبّقها الآن على رابط حقيقي",
            )}
          </h2>
          <p className="mt-1.5 text-xs leading-6 text-slate-600">
            {pick(
              lang,
              "Analysez un lien reçu récemment sans l'ouvrir : collez-le d'abord dans Bouclier.",
              "افحص رابطًا وصلك مؤخرًا. لا تفتحه — الصقه في دِرع أولًا.",
            )}
          </p>
        </div>
        <Link
          href="/scan"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
        >
          <ScanLine className="h-4 w-4" />
          {pick(lang, "Analyser un lien", "افحص رابطًا")}
        </Link>
      </div>

      <nav className="mt-8 flex items-center justify-between gap-3 border-t border-slate-200 pt-5">
        <BackLink href="/learn" label={pick(lang, "Toutes les leçons", "كل الدروس")} />
        <Link
          href={`/learn/${nextLesson.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
        >
          {pick(lang, `Leçon suivante : ${nextLesson.title}`, `الدرس التالي: ${nextLesson.title}`)}
          <ArrowRight className="h-4 w-4 rtl:rotate-180" />
        </Link>
      </nav>
    </div>
  );
}
