import type { Metadata } from "next";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { DomainDirectory } from "@/components/domains/domain-directory";

export const metadata: Metadata = {
  title: "النطاقات الرسمية",
  description:
    "دليل استرشادي للنطاقات الرسمية للبنوك والجهات الحكومية وشركات الاتصالات والتوصيل في السعودية. تحقق قبل إدخال بياناتك.",
};

export default function DomainsPage() {
  return (
    <>
      <PageHeader
        eyebrow="دليل النطاقات"
        title="تأكد من النطاق… قبل بياناتك."
        description="انتحال النطاقات هو أسهل طريقة لسرقة حسابك. ابحث عن الجهة هنا، أو انسخ نطاقها الرسمي وافتحه بنفسك."
      >
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 font-semibold text-brand-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            قائمة استرشادية
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 font-medium text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5" />
            تحقق دائمًا من الموقع الرسمي
          </span>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900">
          <p className="font-bold">اقرأ هذا قبل الاعتماد على القائمة</p>
          <p className="mt-1">
            هذه قائمة تعليمية وليست سجلًا رسميًا شاملًا. قد تتغير النطاقات أو
            تُضاف نطاقات جديدة. عند الشك، افتح الموقع الرسمي للجهة عبر محرك
            بحث موثوق أو تطبيقها الرسمي، ولا تعتمد على رابط وصلك.
          </p>
        </div>

        <DomainDirectory />

        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-sm font-bold text-ink">كيف تستخدم النطاق بأمان؟</h2>
          <ol className="mt-3 space-y-2.5 text-xs leading-6 text-slate-600">
            <li>1. انسخ النطاق الرسمي من هنا، ثم افتحه بنفسك في المتصفح.</li>
            <li>2. لا تصل إلى النطاق عبر رابط وصلك في رسالة أو منشور.</li>
            <li>3. تحقق من القفل (HTTPS) ومن اسم النطاق في شريط العنوان.</li>
            <li>4. لا تدخل رمز تحقق (OTP) في أي صفحة وصلت إليها من رابط.</li>
          </ol>
        </div>
      </div>
    </>
  );
}
