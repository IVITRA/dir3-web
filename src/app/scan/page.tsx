import type { Metadata } from "next";
import { ScanLine, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ScanClient } from "@/components/scan/scan-client";
import { pick } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";
import { extractSharedUrl } from "@/lib/scan/share";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title: pick(lang, "Analyser un lien", "افحص رابطًا"),
    description: pick(
      lang,
      "Collez un lien ou scannez un QR code pour détecter les signaux de risque avec des explications claires. Sans inscription.",
      "الصق أي رابط أو امسح رمز QR لتعرف إن كان مشبوهًا، مع أسباب واضحة وخطوات عملية. بدون تسجيل.",
    ),
  };
}

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return typeof value === "string" ? value : "";
}

export default async function ScanPage({
  searchParams,
}: {
  searchParams: Promise<{
    url?: string | string[];
    text?: string | string[];
    title?: string | string[];
    qr?: string | string[];
  }>;
}) {
  const lang = await getServerLang();
  const params = await searchParams;

  const sharedUrl = firstParam(params.url);
  const sharedText = firstParam(params.text);
  const sharedTitle = firstParam(params.title);
  const openQr = firstParam(params.qr) === "1";
  const initialUrl =
    extractSharedUrl({
      url: sharedUrl,
      text: sharedText,
      title: sharedTitle,
    }) ?? "";
  const shareMissed =
    !initialUrl && Boolean(sharedUrl || sharedText || sharedTitle);

  return (
    <>
      <PageHeader
        eyebrow={pick(lang, "Analyse rapide", "فحص سريع")}
        title={pick(lang, "Ne cliquez pas. Analysez d'abord.", "لا تفتحه. افحصه أولًا.")}
        description={pick(
          lang,
          "Collez le lien tel qu'il vous a été envoyé — depuis un message, un réseau social ou un QR code. Nous l'analysons à distance et expliquons chaque indice.",
          "الصق الرابط كما وصل إليك — من رسالة، منشور، أو رمز QR. سنحلّله ونشرح لك النتيجة بلغة واضحة.",
        )}
      >
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 font-semibold text-brand-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            {pick(lang, "Analysé sans ouverture locale", "نفحصه دون فتحه عندك")}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 font-medium">
            <ScanLine className="h-3.5 w-3.5" />
            {pick(lang, "Vérification en direct", "فحص حي مباشر")}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 font-medium">
            {pick(lang, "Sans inscription", "بدون تسجيل")}
          </span>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <ScanClient
          initialUrl={initialUrl}
          shareMissed={shareMissed}
          initialOpenQr={openQr}
        />
      </div>
    </>
  );
}
