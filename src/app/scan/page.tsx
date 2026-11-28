import type { Metadata } from "next";
import { ScanLine, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ScanClient } from "@/components/scan/scan-client";

export const metadata: Metadata = {
  title: "افحص رابطًا",
  description:
    "الصق أي رابط أو امسح رمز QR لتعرف إن كان مشبوهًا، مع أسباب واضحة وخطوات عملية. بدون تسجيل.",
};

export default async function ScanPage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>;
}) {
  const params = await searchParams;
  const initialUrl = typeof params.url === "string" ? params.url.slice(0, 4096) : "";

  return (
    <>
      <PageHeader
        eyebrow="فحص سريع"
        title="لا تفتحه. افحصه أولًا."
        description="الصق الرابط كما وصل إليك — من رسالة، منشور، أو رمز QR. سنحلّله ونشرح لك النتيجة بلغة واضحة."
      >
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 font-semibold text-brand-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            نفحصه دون فتحه عندك
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 font-medium">
            <ScanLine className="h-3.5 w-3.5" />
            نتيجة في ثوانٍ
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 font-medium">
            بدون تسجيل
          </span>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <ScanClient initialUrl={initialUrl} />
      </div>
    </>
  );
}
