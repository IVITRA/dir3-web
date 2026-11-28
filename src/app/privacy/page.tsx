import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Database,
  EyeOff,
  Lock,
  Monitor,
  Server,
  ShieldCheck,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "الخصوصية",
  description:
    "كيف يتعامل دِرع مع بياناتك: ماذا نرسل، ماذا نحفظ، وما لا نفعله. خصوصية افتراضية للشباب والأسر.",
};

const sections = [
  {
    icon: EyeOff,
    title: "لا نطلب هويتك",
    body: "الفحص يعمل بدون حساب أو تسجيل. لا نطلب اسمك أو بريدك أو رقم هاتفك لاستخدام الموقع.",
  },
  {
    icon: Server,
    title: "الرابط يُفحص حيًا",
    body: "عند الضغط على «افحص»، يفتح خادم دِرع الرابط في بيئة معزولة لقراءة الصفحة والشهادة والتحويلات، ويُرسل اسم النطاق إلى مصادر عامة (DNS وRDAP وWayback وCertSpotter وGoogle وOTX وRIPEstat). لا يُفتح الرابط في متصفحك ولا تُرسل بياناتك الشخصية.",
  },
  {
    icon: Database,
    title: "لا نحفظ الرابط كاملًا",
    body: "لا نخزّن الرابط في قاعدة بيانات. نُعيد لك بصمة SHA-256 للرابط، وسجلّ الفحوصات يُحفظ في متصفحك فقط (localStorage) ويحتوي النطاق والنتيجة والوقت. يمكنك مسحه من صفحة الفحص.",
  },
  {
    icon: Lock,
    title: "لا أسرار في المتصفح",
    body: "أي مفاتيح لمصادر التهديد أو Gemini تبقى في بيئة الخادم (Vercel أو Cloudflare Workers secrets). لا نضع مفاتيح أو بيانات حساسة في كود الواجهة.",
  },
  {
    icon: Monitor,
    title: "حماية الشاشة اختيارية",
    body: "لا تبدأ مشاركة الشاشة إلا بموافقتك. تُقرأ اللقطات محليًا في متصفحك، ولا تُرسل إلا اللقطات المشتبه بها إلى Gemini (Google) لتحليل السياق. لا نحفظ اللقطات على خادم دِرع، وسجل الجلسة يبقى في ذاكرة المتصفح حتى الإيقاف.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="الخصوصية"
        title="خصوصيتك ليست مقابل الخدمة."
        description="دِرع موجّه للشباب والأسر، لذلك بنينا الحد الأدنى من جمع البيانات من البداية — لا كإعداد اختياري."
      />

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="space-y-4">
          {sections.map((section) => (
            <section
              key={section.title}
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <section.icon className="h-4.5 w-4.5" />
                </span>
                {section.title}
              </h2>
              <p className="mt-3 text-sm leading-8 text-slate-600">{section.body}</p>
            </section>
          ))}
        </div>

        <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-bold text-ink">ما الذي قد يُسجّل تلقائيًا؟</h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-7 text-slate-600">
            <li className="flex gap-2">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />
              مزوّد الاستضافة (Vercel) ومزوّد خدمة الفحص (Cloudflare) قد
              يحتفظان بسجلات تقنية قصيرة تشمل عنوان IP ووقت الطلب لأغراض الأمان
              والتشغيل، وفق سياساتهما.
            </li>
            <li className="flex gap-2">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />
              عند تفعيل «حماية الشاشة»، تُرسل اللقطات المشتبه بها فقط إلى Gemini
              (Google) لتحليل السياق. تخضع معالجة Google لسياساتها، ولا نحتفظ
              نحن باللقطات.
            </li>
            <li className="flex gap-2">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />
              لا نستخدم ملفات تعريف ارتباط إعلانية أو أدوات تتبع تسويقي في هذه
              النسخة.
            </li>
            <li className="flex gap-2">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />
              لا نبيع بيانات أو نشاركها مع معلنين.
            </li>
          </ul>
        </section>

        <section className="mt-4 rounded-3xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-amber-900">
            <ShieldCheck className="h-4.5 w-4.5" />
            حدود مهمة
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-7 text-amber-900/90">
            <li>• لا تفحص روابط تحتوي رموز دخول أو بيانات شخصية أو مالية.</li>
            <li>
              • لا تشارك شاشة تعرض كلمات مرور أو رموز تحقق أو بيانات مالية. أوقف
              المشاركة فورًا عند ظهورها.
            </li>
            <li>
              • الفحص استرشادي ولا يضمن الأمان بنسبة 100%. قد تكون بعض الروابط
              الخبيثة غير معروفة بعد لدى المصادر.
            </li>
            <li>
              • إذا أدخلت بياناتك في رابط مشبوه، ابدأ بمسار{" "}
              <Link href="/rescue" className="font-bold underline underline-offset-4">
                أنقذني
              </Link>{" "}
              وتواصل مع الجهة الرسمية.
            </li>
          </ul>
        </section>

        <p className="mt-6 text-xs leading-6 text-slate-500">
          هذه الصفحة تصف النسخة الحالية من الموقع (MVP). أي تغيير جوهري في جمع
          البيانات سيُوثّق هنا قبل تطبيقه.
        </p>

        <Link
          href="/about"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
        >
          عن دِرع
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>
    </>
  );
}
