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
      "Partagez une fenêtre avec Bouclier : lecture locale du texte, vérification contextuelle via Gemini sur suspicion et alerte rouge immédiate.",
      "شارك شاشتك مع دِرع: فحص محلي للنص، ثم تحقق من السياق عبر Gemini، وتنبيه أحمر فوري عند الاشتباه في احتيال.",
    ),
  };
}

export default async function GuardPage() {
  const lang = await getServerLang();

  return (
    <>
      <PageHeader
        eyebrow={pick(lang, "Bêta · Exécution dans le navigateur", "ميزة تجريبية · تعمل في المتصفح")}
        title={pick(lang, "Bouclier veille avec vous", "دِرع يشاهد معك")}
        description={pick(
          lang,
          "Partagez une fenêtre ou un écran. Le texte est lu localement lors des changements, et seules les captures suspectes sont vérifiées par Gemini pour déclencher une alerte visuelle et sonore.",
          "شارك نافذة أو شاشة كاملة. نلتقط لقطة عند التغيّر، نقرأ النص محليًا، ثم نرسل اللقطات المشتبه بها فقط إلى Gemini. عند الخطر: شاشة حمراء، صورة اللقطة، والجملة التي أثارت التنبيه.",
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
      <GuardClient />
    </>
  );
}
