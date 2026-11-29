import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BellRing, CheckCircle2, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { getScamAlerts } from "@/lib/alerts";
import { pick } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title: pick(lang, "Alertes", "التحذيرات"),
    description: pick(
      lang,
      "Scénarios d'arnaques courants : faux colis, offres d'emploi suspectes, usurpation bancaire et vol de codes OTP.",
      "أنماط احتيال شائعة: رسائل التوصيل، الوظائف الوهمية، انتحال البنوك، وسرقة رموز التحقق.",
    ),
  };
}

export default async function AlertsPage() {
  const lang = await getServerLang();
  const scamAlerts = getScamAlerts(lang);

  return (
    <>
      <PageHeader
        eyebrow={pick(lang, "Alertes", "تحذيرات")}
        title={pick(
          lang,
          "Reconnaître le piège avant d'y tomber.",
          "اعرف النمط قبل أن تصادفه.",
        )}
        description={pick(
          lang,
          "Des scénarios récurrents documentés pour repérer les signaux d'alerte, adopter le bon réflexe et accéder à la leçon correspondante.",
          "أنماط احتيال متكررة نوثّقها بوضوح. كل تحذير يشرح العلامات، والتصرف الصحيح، والدرس المرتبط.",
        )}
      >
        <div className="flex flex-wrap gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 font-semibold text-brand-700">
            <BellRing className="h-3.5 w-3.5" />
            {pick(
              lang,
              `${scamAlerts.length} scénarios documentés`,
              `${scamAlerts.length} أنماط موثقة`,
            )}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 font-medium">
            {pick(lang, "Mise à jour éditoriale", "محدّثة يدويًا")}
          </span>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-4">
          {scamAlerts.map((alert) => (
            <article
              key={alert.id}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 sm:p-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${
                    alert.severityLevel === "high"
                      ? "bg-red-50 text-red-700 ring-red-200"
                      : "bg-amber-50 text-amber-800 ring-amber-200"
                  }`}
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {pick(lang, `Risque ${alert.severity}`, `خطر ${alert.severity}`)}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  {alert.channel}
                </span>
              </div>

              <h2 className="mt-3 text-lg font-bold text-ink sm:text-xl">{alert.title}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-600">{alert.summary}</p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-100">
                  <h3 className="text-xs font-bold text-slate-700">
                    {pick(lang, "Signaux d'alerte", "علامات تحذيرية")}
                  </h3>
                  <ul className="mt-2 space-y-1.5">
                    {alert.signs.map((sign) => (
                      <li key={sign} className="flex gap-2 text-[11px] leading-6 text-slate-600">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                        {sign}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl bg-brand-50 p-4 ring-1 ring-inset ring-brand-100">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold text-brand-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {pick(lang, "Bon réflexe", "التصرف الصحيح")}
                  </h3>
                  <p className="mt-2 text-[11px] leading-6 text-brand-900/85">{alert.action}</p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4">
                <Link
                  href={`/learn/${alert.lessonSlug}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
                >
                  {pick(lang, "Leçon associée", "الدرس المرتبط")}
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
                <Link
                  href="/scan"
                  className="text-xs font-semibold text-slate-500 hover:text-brand-700"
                >
                  {pick(lang, "Analyser un lien similaire", "افحص رابطًا مشابهًا")}
                </Link>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-6">
          <p className="text-sm font-bold text-ink">
            {pick(
              lang,
              "Vous venez de recevoir un message suspect ?",
              "وصلتك رسالة مشبوهة الآن؟",
            )}
          </p>
          <p className="mt-1 text-xs leading-6 text-slate-600">
            {pick(
              lang,
              "Ne répondez pas et ne cliquez pas. Analysez d'abord le lien, ou ouvrez Secours si vous avez saisi des informations.",
              "لا ترد ولا تضغط. افحص الرابط أولًا، أو ابدأ مسار الإنقاذ إذا أدخلت بياناتك.",
            )}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link
              href="/scan"
              className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700"
            >
              {pick(lang, "Analyser le lien", "افحص الرابط")}
            </Link>
            <Link
              href="/rescue"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              {pick(lang, "Secours", "أنقذني")}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
