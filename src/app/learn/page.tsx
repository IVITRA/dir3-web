import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  ScanLine,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { pick } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";
import { getLessons } from "@/lib/lessons";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title: pick(lang, "Leçons", "الدروس"),
    description: pick(
      lang,
      "Leçons courtes sur la lecture des noms de domaine, la protection des codes OTP et la sécurisation de vos comptes.",
      "دروس قصيرة عن أمان الروابط، رموز التحقق، وحماية الحسابات. مهارة واحدة في كل درس، مع اختبار سريع.",
    ),
  };
}

const accentStyles = {
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  coral: "bg-orange-50 text-orange-700 ring-orange-100",
  sand: "bg-amber-50 text-amber-800 ring-amber-100",
} as const;

export default async function LearnPage() {
  const lang = await getServerLang();
  const lessons = getLessons(lang);

  return (
    <>
      <PageHeader
        eyebrow={pick(lang, "Apprendre", "تعلّم")}
        title={pick(
          lang,
          "De petits réflexes qui évitent de grosses erreurs.",
          "مهارات صغيرة تحميك من أخطاء كبيرة.",
        )}
        description={pick(
          lang,
          "Une notion claire, un exemple concret et une question de validation. Commencez par la leçon de votre choix.",
          "فكرة واحدة، مثال من الواقع، وسؤال يتأكد أنك فهمت. ابدأ من أي درس.",
        )}
      >
        <div className="flex flex-wrap gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 font-semibold text-brand-700">
            <GraduationCap className="h-3.5 w-3.5" />
            {pick(
              lang,
              `${lessons.length} leçons disponibles`,
              `${lessons.length} دروس متاحة`,
            )}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 font-medium">
            {pick(lang, "Adapté dès 13 ans", "مناسب لـ 13+")}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 font-medium">
            {pick(lang, "Sans inscription", "بدون تسجيل")}
          </span>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-4 md:grid-cols-3">
          {lessons.map((lesson, index) => (
            <Link
              key={lesson.slug}
              href={`/learn/${lesson.slug}`}
              className="group flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${accentStyles[lesson.accent]}`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {lesson.level}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  {lesson.duration}
                </span>
              </div>

              <p className="mt-5 text-4xl font-extrabold text-slate-100">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h2 className="mt-1 text-lg font-bold text-ink group-hover:text-brand-800">
                {lesson.title}
              </h2>
              <p className="mt-2 flex-1 text-xs leading-6 text-slate-600">{lesson.summary}</p>

              <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-brand-700">
                {pick(lang, "Ouvrir la leçon", "ابدأ الدرس")}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-8 grid gap-4 rounded-3xl border border-brand-200 bg-brand-50 p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <ScanLine className="h-5 w-5 text-brand-700" />
              {pick(
                lang,
                "Prêt à pratiquer sur un vrai lien ?",
                "تعلّمت؟ جرّب على رابط حقيقي.",
              )}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-7 text-slate-600">
              {pick(
                lang,
                "Le meilleur moyen de retenir un réflexe est de l'appliquer tout de suite : analysez un lien reçu et observez les preuves.",
                "أفضل طريقة لتثبيت المهارة هي تطبيقها فورًا. افحص رابطًا وصلك، وقارن النتيجة بما تعلمته.",
              )}
            </p>
          </div>
          <Link
            href="/scan"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-700"
          >
            <ScanLine className="h-4 w-4" />
            {pick(lang, "Analyser un lien", "افحص رابطًا")}
          </Link>
        </div>

        <p className="mt-6 flex items-start gap-2 text-xs leading-6 text-slate-500">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          {pick(
            lang,
            "Contenu éducatif général : en cas d'incident financier ou de compromission avérée, contactez immédiatement votre établissement officiel.",
            "الدروس تعليمية عامة ولا تغني عن استشارة الجهة الرسمية عند وقوع حادث مالي أو اختراق فعلي.",
          )}
        </p>
      </div>
    </>
  );
}
