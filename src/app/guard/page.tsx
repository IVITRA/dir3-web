import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { GuardClient } from "@/components/guard/guard-client";

export const metadata: Metadata = {
  title: "حماية الشاشة",
  description:
    "شارك شاشتك مع دِرع: فحص محلي للنص، ثم تحقق من السياق عبر Gemini، وتنبيه أحمر فوري عند الاشتباه في احتيال.",
};

export default function GuardPage() {
  return (
    <>
      <PageHeader
        eyebrow="ميزة تجريبية · تعمل في المتصفح"
        title="دِرع يشاهد معك"
        description="شارك نافذة أو شاشة كاملة. نلتقط لقطة عند التغيّر، نقرأ النص محليًا، ثم نرسل اللقطات المشتبه بها فقط إلى Gemini. عند الخطر: شاشة حمراء، صورة اللقطة، والجملة التي أثارت التنبيه."
      >
        <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
          <span className="rounded-full bg-brand-50 px-3 py-1.5 text-brand-700 ring-1 ring-inset ring-brand-100">
            فحص محلي أولًا
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
            لا تُحفظ اللقطات
          </span>
          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-amber-800 ring-1 ring-inset ring-amber-100">
            قد تخطئ · راجع دائمًا
          </span>
        </div>
      </PageHeader>
      <GuardClient />
    </>
  );
}
