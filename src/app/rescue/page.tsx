import type { Metadata } from "next";
import { HeartHandshake, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { RescueWizard } from "@/components/rescue/rescue-wizard";
import { pick } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title: pick(lang, "Secours", "أنقذني"),
    description: pick(
      lang,
      "Plan d'action étape par étape si vous avez saisi vos données ou ouvert un lien suspect. Sans jugement et sans inscription.",
      "خطة عملية خطوة بخطوة إذا أدخلت بياناتك أو ضغطت رابطًا مشبوهًا. بدون لوم، وبدون تسجيل.",
    ),
  };
}

export default async function RescuePage() {
  const lang = await getServerLang();

  return (
    <>
      <PageHeader
        eyebrow={pick(lang, "Secours", "أنقذني")}
        title={pick(
          lang,
          "Ce qui est fait est fait. Agissons maintenant.",
          "حدث ما حدث. الآن نصلحه.",
        )}
        description={pick(
          lang,
          "Répondez à deux questions pour obtenir un plan trié par priorité : quoi bloquer d'abord, quoi modifier et qui contacter. Tout reste sur votre appareil.",
          "أجب عن سؤالين فقط، وسنبني لك خطة مرتبة حسب الأولوية: ماذا تغلق أولًا، ماذا تغيّر، وبمن تتصل. كل شيء يبقى على جهازك.",
        )}
      >
        <div className="flex flex-wrap gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 font-semibold text-brand-700">
            <HeartHandshake className="h-3.5 w-3.5" />
            {pick(lang, "Sans jugement", "بدون لوم")}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 font-medium">
            <ShieldCheck className="h-3.5 w-3.5" />
            {pick(lang, "Reste sur votre appareil", "يبقى على جهازك")}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 font-medium">
            {pick(lang, "Plan copiable", "خطوات قابلة للنسخ")}
          </span>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <RescueWizard />
      </div>
    </>
  );
}
