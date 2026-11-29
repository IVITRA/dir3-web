import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { GuardClient } from "@/components/guard/guard-client";
import { pick } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title: pick(lang, "Protection d'écran", "حماية الشاشة"),
    description: pick(
      lang,
      "Partagez une fenêtre ou analysez une capture d'écran : lecture OCR locale, vérification contextuelle via Gemini et alerte rouge immédiate.",
      "شارك نافذة أو افحص لقطة شاشة: فحص محلي للنص، ثم تحقق من السياق عبر Gemini، وتنبيه أحمر فوري عند الاشتباه في احتيال.",
    ),
  };
}

export default async function GuardPage({
  searchParams,
}: {
  searchParams: Promise<{ shared?: string | string[] }>;
}) {
  const lang = await getServerLang();
  const params = await searchParams;
  const shared = Array.isArray(params.shared)
    ? params.shared[0]
    : typeof params.shared === "string"
      ? params.shared
      : "";

  return (
    <>
      <PageHeader
        eyebrow={pick(lang, "Bêta · Exécution dans le navigateur", "ميزة تجريبية · تعمل في المتصفح")}
        title={pick(lang, "Bouclier veille avec vous", "دِرع يشاهد معك")}
        description={pick(
          lang,
          "Sur ordinateur, partagez une fenêtre ; sur mobile, importez ou partagez une capture d'écran. Le texte est lu localement avant vérification contextuelle par Gemini.",
          "على الحاسوب شارك نافذة، وعلى الجوال ارفع أو شارك لقطة شاشة. نقرأ النص محليًا أولًا، ثم نرسل اللقطات المشتبه بها فقط إلى Gemini.",
        )}
      >
        <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
          <span className="rounded-full bg-brand-50 px-3 py-1.5 text-brand-700 ring-1 ring-inset ring-brand-100">
            {pick(lang, "Analyse locale d'abord", "فحص محلي أولًا")}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
            {pick(lang, "Captures non stockées", "لا تُحفظ اللقطات")}
          </span>
          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-amber-800 ring-1 ring-inset ring-amber-100">
            {pick(lang, "Aide indicative · vérifiez toujours", "قد تخطئ · راجع دائمًا")}
          </span>
        </div>
      </PageHeader>
      <GuardClient initialShared={shared} />
    </>
  );
}
