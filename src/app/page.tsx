import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Globe,
  GraduationCap,
  LifeBuoy,
  Lock,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { QuickScan } from "@/components/home/quick-scan";
import { lessons } from "@/lib/lessons";

const steps = [
  {
    icon: ScanLine,
    title: "الصق الرابط",
    text: "رابط من رسالة، منشور، أو رمز QR. لا تفتحه — دِرع يفحصه بدلًا عنك.",
  },
  {
    icon: Sparkles,
    title: "افهم السبب",
    text: "لا نعطيك «آمن» أو «خطر» فقط. نشرح كل إشارة بلغة واضحة، ونبيّن مستوى الثقة.",
  },
  {
    icon: ShieldCheck,
    title: "اتصرف بثقة",
    text: "خطوات فورية، درس مرتبط بالحالة، ومسار «أنقذني» إذا أدخلت بياناتك بالفعل.",
  },
];

const features = [
  {
    icon: ScanLine,
    title: "فحص الروابط والرسائل",
    text: "فحص حي للنطاق والصفحة والشهادة والنماذج، مع كشف النطاقات المدسوسة والتمويه ومصادر التهديد — في نتيجة واحدة مفهومة.",
  },
  {
    icon: QrCode,
    title: "مسح QR بأمان",
    text: "امسح رمز QR من الكاميرا دون فتحه. نعرض النتيجة والسبب قبل أن تقرر.",
  },
  {
    icon: BookOpen,
    title: "دروس 3 دقائق",
    text: "مهارات قصيرة قابلة للتطبيق فورًا: اقرأ النطاق، لا تشارك OTP، وحصّن حسابك.",
  },
  {
    icon: LifeBuoy,
    title: "أنقذني",
    text: "مسار هادئ خطوة بخطوة إذا أدخلت بياناتك أو ضغطت رابطًا مشبوهًا. بدون لوم، بدون ذعر.",
  },
  {
    icon: Globe,
    title: "دليل النطاقات الرسمية",
    text: "تحقق من النطاق الرسمي للبنك أو الجهة قبل أن تدخل بياناتك. قابل للبحث والنسخ.",
  },
  {
    icon: Users,
    title: "تحذيرات موجهة للشباب",
    text: "سيناريوهات واقعية من حياتك: ألعاب، حسابات تواصل، عروض وظائف، وتوصيل طلبات.",
  },
];

const lessonAccent = {
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  coral: "bg-orange-50 text-orange-700 ring-orange-100",
  sand: "bg-amber-50 text-amber-800 ring-amber-100",
} as const;

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="absolute inset-0 bg-dots opacity-60" aria-hidden="true" />
        <div
          className="absolute -top-32 -start-24 h-80 w-80 rounded-full bg-brand-200/40 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-40 -end-24 h-96 w-96 rounded-full bg-orange-200/30 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 ring-1 ring-inset ring-brand-100">
                <ShieldCheck className="h-3.5 w-3.5" />
                عربي أولًا
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                <GraduationCap className="h-3.5 w-3.5" />
                للشباب 13+
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                <Lock className="h-3.5 w-3.5" />
                بلا إعلانات
              </span>
            </div>

            <h1 className="mt-5 text-4xl font-bold leading-[1.15] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
              قبل ما تضغط…
              <br />
              <span className="text-brand-700">دِرع.</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-8 text-slate-600 sm:text-lg sm:leading-9">
              افحص أي رابط أو رسالة مشبوهة، افهم <strong className="font-semibold text-ink">لماذا</strong> هي
              خطرة بلغة واضحة، وتعلّم كيف تحمي نفسك — في أقل من 3 دقائق.
            </p>

            <div className="mt-6 max-w-xl">
              <QuickScan />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                بدون تسجيل
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                فحص حي دون فتحه عندك
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                نتيجة مع أسباب
              </span>
            </div>
          </div>

          {/* Verdict preview */}
          <div className="relative mx-auto w-full max-w-md lg:mx-0">
            <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-brand-200/50 via-white to-orange-200/40 blur-xl" aria-hidden="true" />
            <div className="relative rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1.5 text-xs font-bold text-red-800 ring-1 ring-inset ring-red-200">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  خطر مرتفع · 85/100
                </span>
                <span className="text-[10px] font-semibold tracking-widest text-slate-400">
                  نتيجة تجريبية
                </span>
              </div>

              <p
                dir="ltr"
                className="mt-4 truncate rounded-xl bg-slate-50 px-3 py-2.5 text-left font-mono text-[11px] text-slate-600 ring-1 ring-inset ring-slate-200"
              >
                stc.com.sa.verify-login.xyz/account
              </p>

              <p className="mt-4 text-sm font-bold text-ink">توقّف قبل فتح الرابط.</p>
              <ul className="mt-3 space-y-2.5">
                <li className="flex gap-2 text-xs leading-6 text-slate-600">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                  النطاق الحقيقي هو <span dir="ltr" className="font-mono">verify-login.xyz</span> وليس stc.com.sa.
                </li>
                <li className="flex gap-2 text-xs leading-6 text-slate-600">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                  اسم المضيف يحتوي نطاق stc.com.sa مدسوسًا قبل النطاق الحقيقي.
                </li>
                <li className="flex gap-2 text-xs leading-6 text-slate-600">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                  النطاق لا يُحل عبر DNS، والمسار يوحي بحساب أو تسجيل دخول.
                </li>
              </ul>

              <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50/70 p-3">
                <p className="text-[11px] font-bold text-brand-800">ماذا تفعل الآن؟</p>
                <p className="mt-1 text-[11px] leading-6 text-brand-900/80">
                  لا تدخل بياناتك. افتح تطبيق stc الرسمي بنفسك، أو اكتب النطاق يدويًا.
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[10px] text-slate-400">فحص حي · نطاق مدسوس · مصادر تهديد</span>
                <Link
                  href="/scan"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 hover:underline"
                >
                  افحص رابطك
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-6 sm:px-6 lg:grid-cols-4">
          {[
            ["3", "دروس قصيرة جاهزة"],
            ["40+", "نطاقًا رسميًا موثقًا"],
            ["0", "تسجيل مطلوب"],
            ["100%", "عربي وRTL"],
          ].map(([value, label]) => (
            <div key={label} className="text-center">
              <p className="text-2xl font-bold text-brand-700">{value}</p>
              <p className="mt-1 text-[11px] font-medium text-slate-500 sm:text-xs">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.18em] text-brand-700">كيف يعمل</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            ثلاث خطوات. أقل من دقيقة.
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            صمّمنا التجربة لتكون أسرع من فضولك — لأن أفضل حماية هي القرار الذي تتخذه قبل الضغط.
          </p>
        </div>

        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="relative rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <span className="absolute end-5 top-5 text-4xl font-bold text-slate-100">
                {index + 1}
              </span>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                <step.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-bold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Features */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-[0.18em] text-brand-700">ماذا تجد في دِرع</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                أدوات صغيرة. فرق كبير.
              </h2>
            </div>
            <Link
              href="/scan"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
            >
              جرّب الفحص الآن
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 transition hover:border-brand-200 hover:bg-white"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-700 ring-1 ring-inset ring-slate-200">
                  <feature.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-sm font-bold text-ink">{feature.title}</h3>
                <p className="mt-2 text-xs leading-6 text-slate-600">{feature.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Lessons preview */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.18em] text-brand-700">تعلّم</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              مهارة واحدة. كل مرة.
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              لا محاضرات. درس قصير، مثال واقعي، وسؤال واحد يتأكد أنك فهمت.
            </p>
          </div>
          <Link
            href="/learn"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
          >
            كل الدروس
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {lessons.map((lesson) => (
            <Link
              key={lesson.slug}
              href={`/learn/${lesson.slug}`}
              className="group flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${lessonAccent[lesson.accent]}`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {lesson.level}
                </span>
                <span className="text-[11px] text-slate-400">{lesson.duration}</span>
              </div>
              <h3 className="mt-4 text-base font-bold text-ink group-hover:text-brand-800">
                {lesson.title}
              </h3>
              <p className="mt-2 flex-1 text-xs leading-6 text-slate-600">{lesson.summary}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-700">
                ابدأ الدرس
                <ArrowLeft className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Rescue */}
      <section className="border-y border-slate-200 bg-gradient-to-br from-brand-800 to-brand-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-brand-200">أنقذني</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              ضغطت الرابط؟ أدخلت بياناتك؟
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-brand-50/80 sm:text-base sm:leading-8">
              لا لوم، لا ذعر. أجب عن سؤالين، وسنعطيك خطة مرتبة حسب حالتك: ماذا تغلق،
              ماذا تغيّر، ومن تتصل — بالترتيب.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/rescue"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-brand-800 transition hover:bg-brand-50"
              >
                <LifeBuoy className="h-4 w-4" />
                ابدأ مسار الإنقاذ
              </Link>
              <Link
                href="/learn/otp"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                كيف أتصرف مع OTP؟
              </Link>
            </div>
          </div>

          <ul className="grid gap-3">
            {[
              "أدخلت رمز التحقق في صفحة مشبوهة",
              "أدخلت كلمة المرور في رابط انتحال",
              "دفعت عبر رابط شراء وهمي",
              "حمّلت ملفًا أو تطبيقًا من مصدر مجهول",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-medium text-brand-50 sm:text-sm"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-200" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Privacy */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-100">
              <Lock className="h-3.5 w-3.5" />
              الخصوصية أولًا
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              لا نحتاج اسمك. ولا نحفظ رابطك.
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              الفحص يعمل بدون حساب. سجلّ الفحوصات يبقى على جهازك، ونحفظ النطاق
              والنتيجة فقط. أي مفتاح لمصادر التهديد يبقى في الخادم.
            </p>
            <Link
              href="/privacy"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
            >
              اقرأ سياسة الخصوصية
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              ["بلا حساب", "لا بريد، لا رقم، لا كلمة مرور."],
              ["بلا تتبع إعلاني", "لا نبيع انتباهك لجهات خارجية."],
              ["سجل محلي", "امسحه متى شئت من صفحة الفحص."],
              ["شفافية", "نذكر مصادر الفحص وحدود النتيجة."],
            ].map(([title, text]) => (
              <li key={title} className="rounded-2xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-100">
                <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  {title}
                </p>
                <p className="mt-1.5 text-[11px] leading-6 text-slate-500">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="relative overflow-hidden rounded-[2rem] border border-brand-200 bg-brand-50 px-6 py-10 text-center sm:px-10 sm:py-14">
          <div className="absolute inset-0 bg-dots opacity-50" aria-hidden="true" />
          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              الرابط اللي ما فتحته…
              <br className="sm:hidden" /> هو أفضل حماية.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
              ابدأ بفحص واحد الآن. لا تسجيل، لا انتظار، ولا حكم عليك.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/scan"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700"
              >
                <ScanLine className="h-4 w-4" />
                افحص رابطًا
              </Link>
              <Link
                href="/learn"
                className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-5 py-3 text-sm font-bold text-brand-800 transition hover:bg-brand-50"
              >
                <BookOpen className="h-4 w-4" />
                ابدأ التعلّم
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
