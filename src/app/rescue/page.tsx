import type { Metadata } from "next";
import { HeartHandshake, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { RescueWizard } from "@/components/rescue/rescue-wizard";

export const metadata: Metadata = {
  title: "أنقذني",
  description:
    "خطة عملية خطوة بخطوة إذا أدخلت بياناتك أو ضغطت رابطًا مشبوهًا. بدون لوم، وبدون تسجيل.",
};

export default function RescuePage() {
  return (
    <>
      <PageHeader
        eyebrow="أنقذني"
        title="حدث ما حدث. الآن نصلحه."
        description="أجب عن سؤالين فقط، وسنبني لك خطة مرتبة حسب الأولوية: ماذا تغلق أولًا، ماذا تغيّر، ومن تتصل. كل شيء يبقى على جهازك."
      >
        <div className="flex flex-wrap gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 font-semibold text-brand-700">
            <HeartHandshake className="h-3.5 w-3.5" />
            بدون لوم
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 font-medium">
            <ShieldCheck className="h-3.5 w-3.5" />
            يبقى على جهازك
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 font-medium">
            خطوات قابلة للنسخ
          </span>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <RescueWizard />
      </div>
    </>
  );
}
