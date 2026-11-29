import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  LifeBuoy,
  Lock,
  Monitor,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { QuickScan } from "@/components/home/quick-scan";
import { pick } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";
import { getLessons } from "@/lib/lessons";

const lessonAccent = {
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  coral: "bg-orange-50 text-orange-700 ring-orange-100",
  sand: "bg-amber-50 text-amber-800 ring-amber-100",
} as const;

export default async function HomePage() {
  const lang = await getServerLang();
  const lessons = getLessons(lang);

  const steps = [
    {
      icon: ScanLine,
      title: pick(lang, "Collez le lien", "الصق الرابط"),
      text: pick(
        lang,
        "Un lien reçu par SMS, messagerie ou QR code. Ne l'ouvrez pas : Bouclier l'examine depuis son serveur.",
        "رابط من رسالة أو منشور أو رمز QR. لا تفتحه — دِرع يفحصه بدلًا عنك.",
      ),
    },
    {
      icon: Sparkles,
      title: pick(lang, "Comprenez les indices", "افهم السبب"),
      text: pick(
        lang,
        "Pas de verdict opaque : chaque signal détecté est expliqué simplement avec son niveau de confiance.",
        "لا نعطيك حكمًا مبهمًا، بل نشرح كل إشارة بلغة واضحة مع مستوى الثقة.",
      ),
    },
    {
      icon: ShieldCheck,
      title: pick(lang, "Agissez avec méthode", "اتصرف بثقة"),
      text: pick(
        lang,
        "Suivez les recommandations immédiates, la leçon associée ou le plan Secours si vous avez déjà cliqué.",
        "خطوات فورية، درس مرتبط بالحالة، ومسار «أنقذني» إذا أدخلت بياناتك بالفعل.",
      ),
    },
  ];

  const features = [
    {
      icon: ScanLine,
      href: "/scan",
      title: pick(lang, "Analyse de liens en direct", "فحص الروابط حيًا"),
      text: pick(
        lang,
        "Inspection du domaine, des certificats TLS, des formulaires, des redirections et du cloaking dans un rapport clair.",
        "فحص حي للنطاق والشهادة والنماذج والتحويلات وتمويه الزوار في نتيجة واحدة مفهومة.",
      ),
    },
    {
      icon: Monitor,
      href: "/guard",
      title: pick(lang, "Protection d'écran en direct", "حماية الشاشة المباشرة"),
      text: pick(
        lang,
        "Partagez une fenêtre : lecture locale du texte puis vérification contextuelle sur alerte, avec bandeau rouge instantané.",
        "شارك نافذة أو شاشة: قراءة محلية للنص أولًا ثم تحقق من السياق عبر Gemini مع تنبيه فوري عند الخطر.",
      ),
    },
    {
      icon: QrCode,
      href: "/scan",
      title: pick(lang, "Lecture de QR code sécurisée", "مسح QR بأمان"),
      text: pick(
        lang,
        "Scannez un QR code depuis la caméra sans ouvrir sa destination automatiquement.",
        "امسح رمز QR من الكاميرا دون فتحه تلقائيًا. نعرض النتيجة والأسباب قبل أن تقرر.",
      ),
    },
    {
      icon: BookOpen,
      href: "/learn",
      title: pick(lang, "Leçons pratiques courtes", "دروس قصيرة عملية"),
      text: pick(
        lang,
        "Apprenez à lire un domaine, protéger vos codes OTP et sécuriser vos comptes étape par étape.",
        "مهارات قصيرة قابلة للتطبيق فورًا: اقرأ النطاق، احمِ رمز التحقق، وحصّن حسابك.",
      ),
    },
    {
      icon: LifeBuoy,
      href: "/rescue",
      title: pick(lang, "Assistant Secours", "مسار أنقذني"),
      text: pick(
        lang,
        "Un plan d'action calme et ordonné si vous avez saisi un mot de passe, un code ou une carte.",
        "خطة هادئة خطوة بخطوة إذا أدخلت بياناتك أو ضغطت رابطًا مشبوهًا. بدون لوم أو ذعر.",
      ),
    },
    {
      icon: BellRing,
      href: "/alerts",
      title: pick(lang, "Modèles d'arnaques courants", "أنماط الاحتيال الشائعة"),
      text: pick(
        lang,
        "Colis bloqués, fausses offres d'emploi, usurpation bancaire ou pièges sur jeux en ligne.",
        "سيناريوهات واقعية متكررة: رسائل توصيل، وظائف وهمية، انتحال بنوك، وعروض ألعاب.",
      ),
    },
  ];

  const livePillars = [
    pick(lang, "Analyse directe sans liste noire préétablie", "فحص حي دون قوائم جاهزة مسبقًا"),
    pick(lang, "Aucun compte ni inscription requis", "يعمل فورًا بدون تسجيل حساب"),
    pick(lang, "Historique local dans votre navigateur", "سجل الفحوصات يبقى على جهازك فقط"),
    pick(lang, "Bilingue Français (LTR) & العربية (RTL)", "ثنائي اللغة: الفرنسية (LTR) والعربية (RTL)"),
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-80" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-32 -start-24 h-80 w-80 rounded-full bg-brand-200/45 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-40 -end-24 h-96 w-96 rounded-full bg-orange-200/30 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:py-20">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 ring-1 ring-inset ring-brand-200/70">
                <ShieldCheck className="h-3.5 w-3.5" />
                {pick(lang, "Français · العربية", "الفرنسية · العربية")}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                <GraduationCap className="h-3.5 w-3.5" />
                {pick(lang, "Jeunes 13+ & familles", "للشباب +13 والأسر")}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                <Lock className="h-3.5 w-3.5" />
                {pick(lang, "Sans publicité", "بلا إعلانات")}
              </span>
            </div>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-[3.35rem]">
              {pick(lang, "Avant de cliquer…", "قبل ما تضغط…")}
              <br />
              <span className="bg-gradient-to-r from-brand-700 to-brand-500 bg-clip-text text-transparent">
                {pick(lang, "Vérifiez avec Bouclier.", "افحص مع دِرع.")}
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-8 text-slate-600 sm:text-lg sm:leading-9">
              {pick(
                lang,
                "Analysez tout lien suspect, comprenez pourquoi il présente un risque en termes clairs et apprenez à protéger vos comptes.",
                "افحص أي رابط أو رسالة مشبوهة، افهم لماذا تحمل خطرًا بلغة واضحة، وتعلّم كيف تحمي حساباتك.",
              )}
            </p>

            <div className="mt-6 max-w-xl">
              <QuickScan />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {pick(lang, "Sans inscription", "بدون تسجيل")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {pick(lang, "Analyse isolée côté serveur", "فحص حي معزول عن جهازك")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {pick(lang, "Preuves transparentes", "نتيجة مع أسباب واضحة")}
              </span>
            </div>
          </div>

          {/* Live verification card — factual architecture overview, no fake scores */}
          <div className="relative mx-auto w-full max-w-md lg:mx-0">
            <div
              className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-brand-200/50 via-white to-orange-200/40 blur-xl"
              aria-hidden="true"
            />
            <div className="relative rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 ring-1 ring-inset ring-brand-100">
                  <ScanLine className="h-3.5 w-3.5" />
                  {pick(lang, "Inspection en direct", "فحص حي من الخادم")}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  {pick(lang, "Sans liste figée", "بلا قوائم جاهزة")}
                </span>
              </div>

              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-3 py-3.5 text-center">
                <p className="text-[11px] font-semibold text-slate-500">
                  {pick(lang, "Lien examiné", "الرابط الذي تفحصه")}
                </p>
                <p dir="ltr" className="mt-1 font-mono text-sm text-slate-400">
                  https://…
                </p>
              </div>

              <p className="mt-4 text-sm font-bold text-ink">
                {pick(
                  lang,
                  "Chaque analyse interroge la cible en direct.",
                  "كل نتيجة تُبنى من استجابة الموقع الفعلية.",
                )}
              </p>
              <ul className="mt-3 space-y-2.5">
                {[
                  pick(
                    lang,
                    "DNS, registre RDAP et ancienneté du domaine",
                    "DNS وسجل النطاق وعمره من مصادر حية",
                  ),
                  pick(
                    lang,
                    "Certificat TLS, redirections et en-têtes de sécurité",
                    "شهادة TLS والتحويلات وترويسات الحماية",
                  ),
                  pick(
                    lang,
                    "Contenu HTML, formulaires sensibles et cloaking",
                    "المحتوى والنماذج الحساسة وتمويه الزوار",
                  ),
                  pick(
                    lang,
                    "Sources publiques de renseignement sur les menaces",
                    "مصادر تهديد عامة عند توفرها",
                  ),
                ].map((item) => (
                  <li key={item} className="flex gap-2.5 text-xs leading-6 text-slate-600">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-4 rounded-2xl border border-brand-100 bg-brand-50/70 p-3.5">
                <p className="text-[11px] font-bold text-brand-800">
                  {pick(lang, "Transparence complète", "شفافية كاملة")}
                </p>
                <p className="mt-1 text-[11px] leading-6 text-brand-900/80">
                  {pick(
                    lang,
                    "Bouclier explique les signaux techniques et le niveau de confiance observé, sans jamais promettre une sécurité absolue.",
                    "يعرض دِرع الأدلة الحية ومستوى الثقة بوضوح، دون ادعاء أن أي رابط آمن بالكامل.",
                  )}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[10px] font-medium text-slate-400">
                  DNS · RDAP · TLS · HTML · Threat Intel
                </span>
                <Link
                  href="/scan"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 hover:underline"
                >
                  {pick(lang, "Lancer une analyse", "افحص رابطك")}
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Honest Principle Strip (replaced fake stats strip) */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto grid max-w-6xl gap-3 px-4 py-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {livePillars.map((pillar) => (
            <div
              key={pillar}
              className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-700"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" />
              <span>{pillar}</span>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
            {pick(lang, "Fonctionnement", "كيف يعمل")}
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {pick(lang, "Trois étapes simples.", "ثلاث خطوات واضحة.")}
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            {pick(
              lang,
              "Une interface pensée pour vérifier avant de cliquer — parce que la meilleure protection est la pause réflexe.",
              "صمّمنا التجربة لتتحقق قبل الضغط — لأن أفضل حماية هي التمهّل وقراءة الأدلة.",
            )}
          </p>
        </div>

        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="relative rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-brand-200 hover:shadow-md"
            >
              <span className="absolute end-5 top-5 text-4xl font-extrabold text-slate-100">
                {index + 1}
              </span>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
                <step.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-bold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Features */}
      <section className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
                {pick(lang, "Boîte à outils Bouclier", "ماذا تجد في دِرع")}
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                {pick(
                  lang,
                  "Des outils simples. Un vrai impact.",
                  "أدوات عملية. أثر حقيقي.",
                )}
              </h2>
            </div>
            <Link
              href="/scan"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
            >
              {pick(lang, "Essayer l'analyseur", "جرّب الفحص الآن")}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Link
                key={feature.title}
                href={feature.href}
                className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:bg-white hover:shadow-md"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-700 ring-1 ring-inset ring-slate-200 transition group-hover:bg-brand-50 group-hover:ring-brand-200">
                  <feature.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-sm font-bold text-ink group-hover:text-brand-800">
                  {feature.title}
                </h3>
                <p className="mt-2 text-xs leading-6 text-slate-600">{feature.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Lessons preview */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
              {pick(lang, "Apprendre", "تعلّم")}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {pick(
                lang,
                "Un réflexe à la fois.",
                "مهارة واحدة. كل مرة.",
              )}
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              {pick(
                lang,
                "Pas de longs discours : une notion claire, un exemple concret et un mini-quiz de validation.",
                "لا محاضرات طويلة. درس قصير، مثال واقعي، وسؤال واحد يتأكد أنك فهمت.",
              )}
            </p>
          </div>
          <Link
            href="/learn"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
          >
            {pick(lang, "Toutes les leçons", "كل الدروس")}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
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
                {pick(lang, "Ouvrir la leçon", "ابدأ الدرس")}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Rescue */}
      <section className="border-y border-slate-200 bg-gradient-to-br from-brand-800 via-brand-800 to-brand-950 text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-200">
              {pick(lang, "Secours", "أنقذني")}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {pick(
                lang,
                "Lien ouvert ? Données saisies ?",
                "ضغطت الرابط؟ أدخلت بياناتك؟",
              )}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-brand-50/85 sm:text-base sm:leading-8">
              {pick(
                lang,
                "Aucun reproche, aucune panique. Répondez à deux questions pour obtenir un plan d'action priorisé selon votre situation.",
                "لا لوم، لا ذعر. أجب عن سؤالين، وسنعطيك خطة مرتبة حسب حالتك: ماذا تغلق، ماذا تغيّر، وبمن تتصل.",
              )}
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/rescue"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-brand-800 shadow-sm transition hover:bg-brand-50"
              >
                <LifeBuoy className="h-4 w-4" />
                {pick(lang, "Démarrer le plan Secours", "ابدأ مسار الإنقاذ")}
              </Link>
              <Link
                href="/learn/otp"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {pick(lang, "Que faire pour un code OTP ?", "كيف أتصرف مع OTP؟")}
              </Link>
            </div>
          </div>

          <ul className="grid gap-3">
            {[
              pick(
                lang,
                "Code de vérification (OTP) saisi sur une page douteuse",
                "أدخلت رمز التحقق في صفحة مشبوهة",
              ),
              pick(
                lang,
                "Mot de passe entré sur un site d'usurpation",
                "أدخلت كلمة المرور في رابط انتحال",
              ),
              pick(
                lang,
                "Paiement effectué via un faux lien de livraison ou d'achat",
                "دفعت عبر رابط شراء أو توصيل وهمي",
              ),
              pick(
                lang,
                "Fichier ou application téléchargé depuis une source inconnue",
                "حمّلت ملفًا أو تطبيقًا من مصدر مجهول",
              ),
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
              {pick(lang, "Confidentialité d'abord", "الخصوصية أولًا")}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              {pick(
                lang,
                "Ni compte requis, ni liens stockés.",
                "لا نحتاج اسمك. ولا نحفظ رابطك.",
              )}
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              {pick(
                lang,
                "L'analyse fonctionne sans inscription. Votre historique reste uniquement dans votre navigateur et aucune base de données ne conserve vos URL complètes.",
                "الفحص يعمل بدون حساب. سجلّ الفحوصات يبقى على جهازك فقط، ولا نخزّن روابطك في قاعدة بيانات.",
              )}
            </p>
            <Link
              href="/privacy"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
            >
              {pick(lang, "Lire la politique de confidentialité", "اقرأ سياسة الخصوصية")}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              [
                pick(lang, "Sans compte", "بلا حساب"),
                pick(lang, "Ni e-mail, ni numéro, ni mot de passe.", "لا بريد، لا رقم، لا كلمة مرور."),
              ],
              [
                pick(lang, "Sans pistage publicitaire", "بلا تتبع إعلاني"),
                pick(lang, "Aucun traceur publicitaire ou revente de données.", "لا نستخدم أدوات تتبع إعلاني أو بيع بيانات."),
              ],
              [
                pick(lang, "Historique local", "سجل محلي"),
                pick(lang, "Effaçable à tout moment depuis votre appareil.", "امسحه متى شئت من صفحة الفحص."),
              ],
              [
                pick(lang, "Transparence", "شفافية"),
                pick(lang, "Sources interrogées et limites clairement affichées.", "نذكر مصادر الفحص وحدود النتيجة بوضوح."),
              ],
            ].map(([title, text]) => (
              <li
                key={title}
                className="rounded-2xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-100"
              >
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
          <div className="bg-dots absolute inset-0 opacity-50" aria-hidden="true" />
          <div className="relative">
            <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {pick(
                lang,
                "Le lien que vous n'ouvrez pas reste votre meilleure défense.",
                "الرابط الذي ما فتحته… هو أفضل حماية.",
              )}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600">
              {pick(
                lang,
                "Lancez une analyse maintenant. Sans inscription ni engagement.",
                "ابدأ بفحص واحد الآن. لا تسجيل، ولا انتظار، ولا حكم عليك.",
              )}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/scan"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700"
              >
                <ScanLine className="h-4 w-4" />
                {pick(lang, "Analyser un lien", "افحص رابطًا")}
              </Link>
              <Link
                href="/learn"
                className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-5 py-3 text-sm font-bold text-brand-800 transition hover:bg-brand-50"
              >
                <BookOpen className="h-4 w-4" />
                {pick(lang, "Explorer les leçons", "ابدأ التعلّم")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
