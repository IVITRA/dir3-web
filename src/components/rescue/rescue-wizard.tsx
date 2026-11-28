"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  LifeBuoy,
  Phone,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

type Incident = "otp" | "password" | "payment" | "download" | "link" | "unsure";
type Account = "bank" | "social" | "email" | "shopping" | "other";

interface RescueStep {
  title: string;
  detail: string;
  when: "now" | "today" | "soon";
}

const STORAGE_KEY = "dir3_rescue_v1";

const incidents: { id: Incident; label: string; hint: string }[] = [
  { id: "otp", label: "أدخلت رمز التحقق (OTP)", hint: "في صفحة أو لمتصل أو في محادثة" },
  { id: "password", label: "أدخلت كلمة المرور", hint: "في رابط أو صفحة تبدو رسمية" },
  { id: "payment", label: "دفعت أو أدخلت بيانات البطاقة", hint: "شراء، شحن، أو رسوم توصيل" },
  { id: "download", label: "حمّلت ملفًا أو تطبيقًا", hint: "من رابط أو مصدر غير معروف" },
  { id: "link", label: "ضغطت رابطًا فقط", hint: "ولم أدخل أي بيانات" },
  { id: "unsure", label: "لست متأكدًا مما حدث", hint: "أريد فحصًا شاملًا" },
];

const accounts: { id: Account; label: string }[] = [
  { id: "bank", label: "حساب بنكي أو بطاقة" },
  { id: "social", label: "حساب تواصل اجتماعي" },
  { id: "email", label: "بريد إلكتروني" },
  { id: "shopping", label: "متجر أو محفظة رقمية" },
  { id: "other", label: "حساب آخر" },
];

const whenLabels: Record<RescueStep["when"], string> = {
  now: "الآن — خلال دقائق",
  today: "اليوم",
  soon: "خلال 48 ساعة",
};

function buildSteps(incident: Incident, account: Account): RescueStep[] {
  const steps: RescueStep[] = [];

  if (incident === "otp") {
    steps.push(
      {
        title: "غيّر كلمة المرور من جهاز تثق به",
        detail:
          "افتح التطبيق الرسمي أو اكتب عنوان الموقع بنفسك — لا تستخدم أي رابط وصلك. اختر كلمة مرور جديدة لم تستخدمها من قبل.",
        when: "now",
      },
      {
        title: "أخرج كل الجلسات والأجهزة الأخرى",
        detail:
          "من إعدادات الأمان، اختر «تسجيل الخروج من كل الأجهزة». هذا يقطع وصول أي شخص دخل بحسابك.",
        when: "now",
      },
      {
        title: "فعّل التحقق بخطوتين بطريقة أقوى",
        detail:
          "استخدم تطبيق مصادقة أو مفتاح مرور بدل SMS إن أمكن. راجع رقم الهاتف والبريد الاحتياطي.",
        when: "now",
      },
    );
  }

  if (incident === "password") {
    steps.push(
      {
        title: "غيّر كلمة المرور فورًا",
        detail:
          "إذا كنت تستخدم نفس الكلمة في مواقع أخرى، غيّرها هناك أيضًا. ابدأ بالبريد الإلكتروني لأنه مفتاح استعادة بقية الحسابات.",
        when: "now",
      },
      {
        title: "راجع جلسات الدخول والنشاط",
        detail:
          "ابحث عن أجهزة أو مواقع لا تعرفها، وأخرجها. تحقق من قواعد إعادة التوجيه في البريد إن كان حسابك بريديًا.",
        when: "now",
      },
      {
        title: "فعّل التحقق بخطوتين",
        detail: "أضف طبقة ثانية لكل حساب مهم، وليس فقط الحساب الذي تأثر.",
        when: "today",
      },
    );
  }

  if (incident === "payment") {
    steps.push(
      {
        title: "أوقف البطاقة أو القفل عليها",
        detail:
          "من تطبيق البنك الرسمي، أوقف البطاقة مؤقتًا، ثم اتصل بالبنك على الرقم المطبوع على البطاقة. لا تستخدم رقمًا أرسله لك أحد.",
        when: "now",
      },
      {
        title: "راجع العمليات واطلب الاعتراض",
        detail:
          "سجّل وقت العملية والمبلغ واسم المتجر. اطلب من البنك فتح بلاغ عملية غير مصرّح بها.",
        when: "now",
      },
      {
        title: "غيّر كلمة مرور الحساب",
        detail:
          "إذا أدخلت بيانات الدخول مع البطاقة، غيّر كلمة المرور وفعّل التحقق بخطوتين.",
        when: "today",
      },
    );
  }

  if (incident === "download") {
    steps.push(
      {
        title: "أوقف استخدام الملف أو التطبيق",
        detail:
          "لا تفتحه مرة أخرى. إذا كان تطبيقًا مثبتًا، احذفه. إذا كان ملفًا، انقله إلى سلة المحذوفات ثم أفرغها.",
        when: "now",
      },
      {
        title: "افحص الجهاز وحدّثه",
        detail:
          "شغّل فحصًا أمنيًا من الحل المدمج في جهازك، وثبّت تحديثات النظام والتطبيقات.",
        when: "now",
      },
      {
        title: "راقب الحسابات من جهاز آخر",
        detail:
          "غيّر كلمات المرور من جهاز موثوق، وراجع الجلسات. راقب أي عمليات غريبة خلال الأيام القادمة.",
        when: "today",
      },
    );
  }

  if (incident === "link") {
    steps.push(
      {
        title: "أغلق الصفحة ولا تتفاعل",
        detail:
          "لا تدخل أي بيانات، لا تضغط أزرارًا، ولا تحمّل ملفات. إذا طُلب منك تسجيل دخول، فأنت لم تدخل بعد — وهذا أفضل موقف.",
        when: "now",
      },
      {
        title: "افحص الرابط إن كان لا يزال لديك",
        detail:
          "الصقه في دِرع بدون فتحه. ستحصل على أسباب واضحة تساعدك على فهم ما حدث.",
        when: "now",
      },
      {
        title: "احذف الرسالة وأبلغ عنها",
        detail:
          "أبلغ عن الرابط في التطبيق الذي وصلك منه، واحذف الرسالة لتجنب الضغط عليه لاحقًا.",
        when: "today",
      },
    );
  }

  if (incident === "unsure" || steps.length === 0) {
    steps.push(
      {
        title: "ابدأ بتأمين البريد الإلكتروني",
        detail:
          "البريد هو مفتاح استعادة معظم الحسابات. غيّر كلمة مروره، فعّل التحقق بخطوتين، وأخرج الجلسات غير المعروفة.",
        when: "now",
      },
      {
        title: "راجع الحسابات المهمة واحدًا واحدًا",
        detail:
          "ابدأ بالبنك، ثم البريد، ثم حسابات التواصل. غيّر كلمات المرور، وفعّل التحقق بخطوتين، وراجع الأجهزة.",
        when: "today",
      },
      {
        title: "راقب أي نشاط غير معتاد",
        detail:
          "راجع سجل العمليات في البنك والحسابات. أي عملية لا تعرفها تستحق اتصالًا بالجهة الرسمية.",
        when: "soon",
      },
    );
  }

  if (account === "bank" && incident !== "payment") {
    steps.unshift({
      title: "اتصل بالبنك على رقمه الرسمي",
      detail:
        "استخدم الرقم المطبوع على بطاقتك أو الموجود في الموقع الرسمي. اطلب تجميد البطاقة ومراجعة العمليات، واطلب رقم بلاغ.",
      when: "now",
    });
  }

  if (account === "social") {
    steps.push({
      title: "تحقق من الحساب من داخل التطبيق",
      detail:
        "افتح إعدادات الأمان في التطبيق الرسمي، وأخرج الأجهزة غير المعروفة، وراجع البريد ورقم الهاتف المرتبطين.",
      when: "today",
    });
  }

  if (account === "email") {
    steps.push({
      title: "راجع إعدادات البريد",
      detail:
        "تحقق من قواعد إعادة التوجيه، والتوقيعات، وعناوين الاستعادة. المهاجم قد يضيف قاعدة تخفي رسائله.",
      when: "now",
    });
  }

  steps.push({
    title: "أبلغ الجهة الرسمية واحتفظ بالأدلة",
    detail:
      "خذ لقطات شاشة للرسالة والرابط والعمليات. أبلغ الجهة عبر قناتها الرسمية، أو عبر منصة «كلنا أمن» للجرائم الإلكترونية في السعودية.",
    when: "today",
  });

  steps.push({
    title: "تعلّم الدرس المناسب",
    detail:
      "درس قصير يساعدك على منع التكرار: اقرأ النطاق، أو لا تشارك رمز التحقق، أو حصّن حسابك.",
    when: "soon",
  });

  return steps;
}

export function RescueWizard() {
  const [incident, setIncident] = useState<Incident | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [step, setStep] = useState(0);
  const [checked, setChecked] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        incident?: Incident;
        account?: Account;
        step?: number;
        checked?: string[];
      };
      if (parsed.incident) setIncident(parsed.incident);
      if (parsed.account) setAccount(parsed.account);
      if (typeof parsed.step === "number") setStep(parsed.step);
      if (Array.isArray(parsed.checked)) setChecked(parsed.checked.filter((item) => typeof item === "string"));
    } catch {
      // تجاهل سجلًا تالفًا
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ incident, account, step, checked }),
      );
    } catch {
      // التخزين المحلي قد يكون معطّلًا
    }
  }, [incident, account, step, checked]);

  const plan = useMemo(
    () => (incident && account ? buildSteps(incident, account) : []),
    [incident, account],
  );

  const grouped = useMemo(() => {
    return {
      now: plan.filter((item) => item.when === "now"),
      today: plan.filter((item) => item.when === "today"),
      soon: plan.filter((item) => item.when === "soon"),
    };
  }, [plan]);

  const progress = plan.length > 0 ? Math.round((checked.length / plan.length) * 100) : 0;

  const reset = () => {
    setIncident(null);
    setAccount(null);
    setStep(0);
    setChecked([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // تجاهل
    }
  };

  const copyPlan = async () => {
    const text = plan
      .map(
        (item, index) =>
          `${index + 1}. [${whenLabels[item.when]}] ${item.title}\n${item.detail}`,
      )
      .join("\n\n");

    try {
      await navigator.clipboard.writeText(`خطة دِرع للإنقاذ\n\n${text}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // تجاهل
    }
  };

  if (!incident) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <p className="text-xs font-bold tracking-[0.16em] text-brand-700">السؤال 1 من 2</p>
        <h2 className="mt-2 text-xl font-bold text-ink sm:text-2xl">ما الذي حدث؟</h2>
        <p className="mt-1 text-sm leading-7 text-slate-600">
          اختر الأقرب لحالتك. لا نحتاج اسمك أو أي بيانات شخصية.
        </p>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {incidents.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setIncident(item.id);
                setStep(1);
              }}
              className="group rounded-2xl border border-slate-200 bg-white p-4 text-start transition hover:border-brand-300 hover:bg-brand-50/50"
            >
              <p className="text-sm font-bold text-ink group-hover:text-brand-800">{item.label}</p>
              <p className="mt-1 text-[11px] leading-6 text-slate-500">{item.hint}</p>
            </button>
          ))}
        </div>

        <p className="mt-5 flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-[11px] leading-6 text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          هذه الخطوات إرشادية وليست بديلًا عن الجهة الرسمية. في حال وجود خسارة
          مالية، تواصل مع بنكك فورًا.
        </p>
      </section>
    );
  }

  if (!account) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <p className="text-xs font-bold tracking-[0.16em] text-brand-700">السؤال 2 من 2</p>
        <h2 className="mt-2 text-xl font-bold text-ink sm:text-2xl">أي حساب كان معنيًا؟</h2>
        <p className="mt-1 text-sm leading-7 text-slate-600">
          نستخدم هذا لتخصيص الخطوات، ولا نخزّنه على خادمنا.
        </p>

        <div className="mt-5 grid gap-2.5">
          {accounts.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setAccount(item.id);
                setStep(2);
              }}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-start text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-800"
            >
              {item.label}
              <ArrowLeft className="h-4 w-4 text-slate-400" />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setIncident(null);
            setStep(0);
          }}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-700"
        >
          <ArrowRight className="h-3.5 w-3.5" />
          رجوع
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700">
              <LifeBuoy className="h-3.5 w-3.5" />
              خطتك جاهزة
            </p>
            <h2 className="mt-2 text-xl font-bold text-ink sm:text-2xl">
              ابدأ بالخطوات العاجلة، ثم اكمل بهدوء.
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-7 text-slate-600">
              أنت في مرحلة احتواء. نفّذ الخطوات بالترتيب، وعلّم كل خطوة عند
              إنجازها. لا حاجة للذعر — معظم الأضرار يمكن تقليلها إذا تحركت الآن.
            </p>
          </div>
          <div className="mx-auto text-center sm:mx-0">
            <div className="relative h-16 w-16">
              <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
                <circle cx="32" cy="32" r="27" fill="none" stroke="#e2e8f0" strokeWidth="6" />
                <circle
                  cx="32"
                  cy="32"
                  r="27"
                  fill="none"
                  stroke="#0f766e"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 27}
                  strokeDashoffset={2 * Math.PI * 27 * (1 - progress / 100)}
                />
              </svg>
              <span className="absolute inset-0 grid place-items-center text-xs font-bold text-brand-700">
                {progress}%
              </span>
            </div>
            <p className="mt-1 text-[10px] text-slate-500">
              {checked.length} من {plan.length}
            </p>
          </div>
        </div>
      </section>

      {(["now", "today", "soon"] as const).map((group) => {
        const items = grouped[group];
        if (items.length === 0) return null;

        return (
          <section key={group} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
              <Clock className="h-4 w-4 text-brand-600" />
              {whenLabels[group]}
            </h3>

            <ul className="mt-4 space-y-3">
              {items.map((item) => {
                const key = `${group}-${item.title}`;
                const isChecked = checked.includes(key);

                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() =>
                        setChecked((prev) =>
                          prev.includes(key)
                            ? prev.filter((entry) => entry !== key)
                            : [...prev, key],
                        )
                      }
                      className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-start transition ${
                        isChecked
                          ? "border-emerald-200 bg-emerald-50/60"
                          : "border-slate-200 bg-slate-50/60 hover:border-brand-200 hover:bg-white"
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${
                          isChecked
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-slate-300 bg-white text-transparent"
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span
                          className={`block text-sm font-bold ${
                            isChecked ? "text-emerald-900" : "text-ink"
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="mt-1 block text-xs leading-6 text-slate-600">
                          {item.detail}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void copyPlan()}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700"
        >
          <Copy className="h-4 w-4" />
          {copied ? "تم النسخ" : "انسخ الخطة"}
        </button>
        <Link
          href="/learn"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
        >
          <ClipboardCheck className="h-4 w-4" />
          تعلّم المهارة المرتبطة
        </Link>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          ابدأ من جديد
        </button>
      </div>

      <section className="rounded-3xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-bold text-amber-900">
          <AlertTriangle className="h-4 w-4" />
          متى تتصل بالجهة الرسمية فورًا؟
        </h3>
        <ul className="mt-3 space-y-2 text-xs leading-6 text-amber-900/90">
          <li>• إذا حدثت عملية مالية لا تعرفها، أو تلقيت اتصالًا يطلب رمزًا.</li>
          <li>• إذا سيطر شخص على حسابك وغيّر بياناته.</li>
          <li>• إذا طُلب منك دفع فدية أو تهديد بنشر بياناتك.</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href="tel:1919"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-amber-900 ring-1 ring-inset ring-amber-200 transition hover:bg-amber-100"
          >
            <Phone className="h-3.5 w-3.5" />
            الأمن السيبراني في السعودية: 1919
          </a>
          <Link
            href="/domains"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-amber-900 ring-1 ring-inset ring-amber-200 transition hover:bg-amber-100"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            تحقق من النطاق الرسمي
          </Link>
        </div>
        <p className="mt-3 text-[11px] leading-6 text-amber-900/70">
          الأرقام والجهات قد تتغير؛ تحقق من الموقع الرسمي. دِرع مبادرة تعليمية
          مستقلة وليست جهة حكومية.
        </p>
      </section>
    </div>
  );
}
