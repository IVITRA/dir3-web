import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  HeartHandshake,
  ScanLine,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "عن دِرع",
  description:
    "دِرع مبادرة عربية لتعليم الأمن السيبراني للشباب والأسر: افحص، افهم، احمِ. تعرّف على فلسفتنا وحدودنا.",
};

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="عن دِرع"
        title="درع صغير… قبل الضغطة."
        description="دِرع منتج تعليمي عربي يساعد الشباب والأسر على اتخاذ قرار آمن قبل فتح رابط أو مشاركة رمز. ليس تطبيقًا أمنيًا معقدًا، ولا جهة رسمية."
      />

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-ink">لماذا وُجد دِرع؟</h2>
          <div className="mt-3 space-y-3 text-sm leading-8 text-slate-600">
            <p>
              معظم المحتوى الأمني العربي إما تقني جدًا، أو مخيف، أو موجّه
              للشركات. الشباب يتعرضون يوميًا لرسائل توصيل وهمية، عروض ألعاب،
              وروابط انتحال — لكن النصيحة التي تصلهم غالبًا «لا تضغط» بلا شرح.
            </p>
            <p>
              دِرع يعالج الفجوة بين المعرفة والتصرف: يعطي نتيجة سريعة، يشرح
              السبب، ثم يربط الحالة بدرس قصير أو خطة إنقاذ. الهدف ليس أن يخاف
              المستخدم، بل أن يفهم.
            </p>
          </div>
        </section>

        <section className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: ScanLine,
              title: "افحص",
              text: "أداة سريعة للروابط ورموز QR، مع أسباب واضحة ومستوى ثقة.",
            },
            {
              icon: BookOpen,
              title: "افهم",
              text: "دروس قصيرة بمثال واختبار، بلغة عربية بسيطة ومناسبة لـ 13+.",
            },
            {
              icon: HeartHandshake,
              title: "احمِ",
              text: "مسار إنقاذ هادئ وخطوات مرتبة إذا حدث ما لا يُحمد عقباه.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <item.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 text-sm font-bold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-6 text-slate-600">{item.text}</p>
            </div>
          ))}
        </section>

        <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-ink">كيف يعمل الفحص؟</h2>
          <ol className="mt-3 space-y-3 text-sm leading-7 text-slate-600">
            <li>
              <strong className="font-bold text-ink">1. تحليل بنية الرابط:</strong>{" "}
              النطاق الحقيقي، النطاقات المدسوسة داخل الرابط، خلط الأبجديات
              وPunycode، الرموز المشفرة، والمنافذ غير المعتادة.
            </li>
            <li>
              <strong className="font-bold text-ink">2. فحص حي للموقع:</strong>{" "}
              سجلات DNS، عمر النطاق من RDAP أو الأرشيف، شهادة TLS، الاستضافة،
              والتحويلات — ثم نفتح الصفحة من خادمنا لتحليل النماذج والمحتوى
              ومقارنة ما يراه الزائر بما يراه زاحف Googlebot (كشف التمويه).
            </li>
            <li>
              <strong className="font-bold text-ink">3. مصادر التهديد:</strong>{" "}
              استشارة مصادر عامة (Google Safe Browsing Transparency وAlienVault
              OTX، وURLhaus اختياريًا) دون الاعتماد على قوائم محفوظة مسبقًا.
            </li>
            <li>
              <strong className="font-bold text-ink">4. النتيجة والشرح:</strong>{" "}
              درجة من 100، وحكم، وأسباب مرتبة، وخطوات عملية، ودرس مرتبط.
            </li>
          </ol>
        </section>

        <section className="mt-4 rounded-3xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <ShieldCheck className="h-4.5 w-4.5 text-brand-700" />
            ما لا نفعله
          </h2>
          <ul className="mt-3 grid gap-2 text-xs leading-6 text-slate-600 sm:grid-cols-2">
            <li>• لا نضمن أن أي رابط آمن 100%.</li>
            <li>• لا نفتح الرابط في متصفحك؛ نفحصه من خادمنا في بيئة معزولة.</li>
            <li>• لا نحفظ الرابط كاملًا في قاعدة بيانات.</li>
            <li>• لا نطلب بيانات دخول أو بطاقات.</li>
            <li>• لا نبيع بيانات أو نعرض إعلانات للقاصرين.</li>
            <li>• لسنا جهة حكومية ولا نغني عنها.</li>
          </ul>
        </section>

        <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <Users className="h-5 w-5 text-brand-700" />
            لمن صُمم دِرع؟
          </h2>
          <p className="mt-2 text-sm leading-8 text-slate-600">
            للشباب من 13 عامًا فأعلى، وللأسر والمعلمين الذين يريدون أداة عربية
            واضحة. المحتوى تعليمي عام، ولا يجمع بيانات عن القاصرين. ننصح الأهل
            بمراجعة الدروس مع أبنائهم في المرحلة الأولى.
          </p>
        </section>

        <section id="feedback" className="mt-4 scroll-mt-24 rounded-3xl border border-brand-200 bg-brand-50 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-ink">ملاحظة أو تصحيح؟</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            هذه نسخة أولية (MVP) نطوّرها باستمرار. إذا وجدت خطأ في نطاق رسمي،
            أو رابطًا صنّفه دِرع بشكل خاطئ، أو لديك اقتراح لدرس جديد — نرحب
            بملاحظتك.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="mailto:hello@dir3.app?subject=%D9%85%D9%84%D8%A7%D8%AD%D8%B8%D8%A9%20%D8%B9%D9%84%D9%89%20%D8%AF%D8%B1%D8%B9"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700"
            >
              أرسل ملاحظة
            </a>
            <Link
              href="/privacy"
              className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-4 py-2.5 text-xs font-bold text-brand-800 transition hover:bg-brand-100"
            >
              كيف نحمي بياناتك
            </Link>
          </div>
          <p className="mt-3 text-[11px] leading-6 text-slate-500">
            بريد تجريبي للنسخة الأولية؛ سيُستبدل بقناة رسمية عند الإطلاق.
          </p>
        </section>

        <Link
          href="/scan"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
        >
          ابدأ بفحص رابط
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>
    </>
  );
}
