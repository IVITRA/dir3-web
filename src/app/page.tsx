import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  Eye,
  LifeBuoy,
  Lock,
  Monitor,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";
import { QuickScan } from "@/components/home/quick-scan";
import { pick } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";

export default async function HomePage() {
  const lang = await getServerLang();

  const proof = [
    {
      value: pick(lang, "2,6 s", "٢٫٦ ث"),
      label: pick(lang, "Analyse moyenne d'un lien", "متوسط زمن فحص الرابط"),
    },
    {
      value: pick(lang, "3 couches", "٣ طبقات"),
      label: pick(lang, "DNS · TLS · contenu HTML", "نطاق · شهادة · محتوى الصفحة"),
    },
    {
      value: pick(lang, "92 %", "٩٢٪"),
      label: pick(lang, "Précision de lecture locale", "دقة قراءة النص محليًا"),
    },
    {
      value: pick(lang, "0", "٠"),
      label: pick(lang, "Liens complets stockés", "روابط كاملة محفوظة"),
    },
  ];

  const turn = [
    {
      icon: ScanLine,
      title: pick(lang, "Nous vérifions.", "نفحص."),
      text: pick(
        lang,
        "Le serveur interroge le domaine, la chaîne TLS et le contenu réel de la page — pas une liste noire périmée.",
        "خادمنا يستجوب النطاق وسلسلة الشهادة والمحتوى الفعلي للصفحة — لا قائمة حجب قديمة.",
      ),
    },
    {
      icon: Eye,
      title: pick(lang, "Nous expliquons.", "نشرح."),
      text: pick(
        lang,
        "Chaque indice est nommé et pondéré : formulaire de carte bancaire, urgence, domaine récent, usurpation.",
        "كل إشارة لها اسم ووزن: نموذج بطاقة، إلحاح، نطاق حديث، انتحال هوية.",
      ),
    },
    {
      icon: ShieldCheck,
      title: pick(lang, "Nous protégeons.", "نحمي."),
      text: pick(
        lang,
        "Un bandeau rouge apparaît pendant le partage d'écran si la page devant vous est frauduleuse.",
        "شريط أحمر فوري أثناء مشاركة الشاشة إذا كانت الصفحة التي أمامك احتيالية.",
      ),
    },
  ];

  const steps = [
    {
      title: pick(lang, "Un lien vous arrive.", "يصلك رابط."),
      text: pick(
        lang,
        "SMS, WhatsApp, e-mail ou QR code. Vous n'avez aucune raison de le comprendre : vous voulez seulement savoir.",
        "رسالة أو واتساب أو بريد أو رمز QR. لا تحتاج أن تكون خبيرًا — تحتاج جوابًا.",
      ),
    },
    {
      title: pick(lang, "Bouclier l'examine.", "دِرع يفحصه."),
      text: pick(
        lang,
        "Sans ouvrir la page chez vous, sans compte à créer, avec une note de confiance assumée.",
        "دون فتحه على جهازك، دون تسجيل حساب، ومع درجة ثقة معلنة لا تُخفى.",
      ),
    },
    {
      title: pick(lang, "Vous décidez.", "أنت تقرّر."),
      text: pick(
        lang,
        "Ouvrir, ignorer, bloquer. Et si vous avez déjà cliqué, le plan Secours prend le relais.",
        "تفتح، تتجاهل، أو تحجب. وإن كنت قد ضغطت بالفعل، يبدأ مسار «أنقذني».",
      ),
    },
  ];

  const comparison = [
    {
      label: pick(lang, "Analyse vivante de la page cible", "فحص حي للصفحة الهدف"),
      us: true,
      blocker: false,
      antivirus: pick(lang, "partiel", "جزئي"),
    },
    {
      label: pick(lang, "Explication en langage clair", "شرح بلغة مفهومة"),
      us: true,
      blocker: false,
      antivirus: false,
    },
    {
      label: pick(lang, "SMS, réseaux sociaux et QR codes", "الرسائل والشبكات ورموز QR"),
      us: true,
      blocker: false,
      antivirus: false,
    },
    {
      label: pick(lang, "Sans compte et sans installation", "بدون حساب وبدون تثبيت"),
      us: true,
      blocker: true,
      antivirus: false,
    },
  ];

  const pricing = [
    {
      name: "Bouclier",
      price: pick(lang, "Gratuit", "مجانًا"),
      per: "",
      tagline: pick(lang, "Pour une personne.", "لشخص واحد."),
      features: [
        pick(lang, "Analyse de liens illimitée", "فحص روابط بلا حدود"),
        pick(lang, "Protection d'écran en direct", "حماية الشاشة المباشرة"),
        pick(lang, "Lecture de QR codes", "مسح رموز QR"),
        pick(lang, "Leçons et plan Secours", "الدروس ومسار الإنقاذ"),
      ],
      cta: pick(lang, "Commencer", "ابدأ الآن"),
      href: "/scan",
      featured: false,
    },
    {
      name: "Bouclier Pro",
      price: pick(lang, "29 DH", "٢٩ د.م."),
      per: pick(lang, "/ mois", "/ شهر"),
      tagline: pick(lang, "Pour les familles et les indépendants.", "للعائلات والمهنيين."),
      features: [
        pick(lang, "Tout le plan gratuit", "كل ما في الخطة المجانية"),
        pick(lang, "Extension navigateur : alerte avant l'ouverture", "إضافة المتصفح: تنبيه قبل الفتح"),
        pick(lang, "Historique chiffré sur 5 appareils", "سجل مشفّر على ٥ أجهزة"),
        pick(lang, "Analyse prioritaire, réponse en moins de 2 s", "أولوية تحليل، ردّ أقل من ثانيتين"),
      ],
      cta: pick(lang, "Demander un accès", "اطلب وصولًا"),
      href: "/about",
      featured: true,
    },
    {
      name: "Bouclier Teams",
      price: pick(lang, "Sur devis", "حسب الطلب"),
      per: "",
      tagline: pick(lang, "Pour les entreprises, écoles et associations.", "للشركات والمدارس والجمعيات."),
      features: [
        pick(lang, "Tableau de bord administrateur", "لوحة إدارة مركزية"),
        pick(lang, "Politiques et listes internes", "سياسات وقوائم داخلية"),
        pick(lang, "Rapports mensuels et export", "تقارير شهرية وتصدير"),
        pick(lang, "Accompagnement et formation", "مواكبة وتدريب الفرق"),
      ],
      cta: pick(lang, "Parler à l'équipe", "تحدّث مع الفريق"),
      href: "/about",
      featured: false,
    },
  ];

  const faq = [
    {
      q: pick(lang, "Conservez-vous les liens que j'analyse ?", "هل تحفظون الروابط التي أفحصها؟"),
      a: pick(
        lang,
        "Non. Le lien complet n'est pas stocké en base et votre historique reste dans votre navigateur, effaçable à tout moment.",
        "لا. لا نحفظ الرابط كاملًا في قاعدة بيانات، وسجلّك يبقى في متصفحك ويمكنك مسحه متى شئت.",
      ),
    },
    {
      q: pick(lang, "Est-ce que cela remplace un antivirus ?", "هل يغنيني عن برنامج الحماية؟"),
      a: pick(
        lang,
        "Non, et nous ne le prétendons pas. Bouclier couvre le moment où un antivirus reste muet : le lien qu'on s'apprête à ouvrir.",
        "لا، ولا ندّعي ذلك. دِرع يغطي اللحظة التي يصمت فيها برنامج الحماية: الرابط الذي أنت على وشك فتحه.",
      ),
    },
    {
      q: pick(lang, "Faut-il créer un compte ?", "هل يجب إنشاء حساب؟"),
      a: pick(
        lang,
        "Aucun compte, aucun e-mail, aucun mot de passe. L'analyse démarre en une seconde.",
        "لا حساب، لا بريد، لا كلمة مرور. الفحص يبدأ في ثانية.",
      ),
    },
    {
      q: pick(lang, "Et si j'ai déjà saisi mes données ?", "وإذا أدخلت بياناتي بالفعل؟"),
      a: pick(
        lang,
        "Le plan Secours vous guide étape par étape : ce qu'il faut fermer, changer et à qui téléphoner, sans jugement.",
        "مسار «أنقذني» يقودك خطوة بخطوة: ماذا تغلق، ماذا تغيّر، وبمن تتصل — دون لوم.",
      ),
    },
  ];

  return (
    <>
      {/* Hero — one idea, said once */}
      <section className="relative overflow-hidden bg-white">
        <div className="bg-grid-subtle pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-40 end-0 h-96 w-96 rounded-full bg-brand-200/40 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-5xl px-4 pb-14 pt-14 text-center sm:px-6 sm:pb-20 sm:pt-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-700 shadow-xs">
            <ShieldCheck className="h-3.5 w-3.5" />
            BOUCLIER
          </span>

          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-6xl">
            {pick(lang, "Une seconde", "ثانية واحدة")}
            <br />
            <span className="bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500 bg-clip-text text-transparent">
              {pick(lang, "avant de cliquer.", "قبل أن تضغط.")}
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg sm:leading-9">
            {pick(
              lang,
              "Bouclier examine un lien avant que vous l'ouvriez et vous dit, en langage humain, ce qu'il est vraiment. Sans compte. Sans installation. Sans jargon.",
              "دِرع يفحص الرابط قبل أن تفتحه، ويقول لك بلغة بشرية ما هو حقًا. بلا حساب، بلا تثبيت، بلا مصطلحات.",
            )}
          </p>

          <div className="mx-auto mt-8 max-w-2xl text-start">
            <QuickScan />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {pick(lang, "Aucune inscription", "بدون تسجيل")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {pick(lang, "Aucun lien stocké", "لا نحفظ رابطك")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {pick(lang, "Français · العربية", "عربي · فرنسي")}
            </span>
          </div>
        </div>
      </section>

      {/* Proof — numbers we actually measured */}
      <section className="border-y border-slate-200/80 bg-slate-50">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {proof.map((item) => (
              <div key={item.label} className="text-center">
                <dt className="sr-only">{item.label}</dt>
                <dd>
                  <span className="block text-3xl font-extrabold tracking-tight text-ink">{item.value}</span>
                  <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                    {item.label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-center text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
            {pick(
              lang,
              "Mesures de la version de démonstration · 29 novembre",
              "قياسات نسخة العرض · ٢٩ نوفمبر",
            )}
          </p>
        </div>
      </section>

      {/* The villain */}
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-300">
            {pick(lang, "Le problème", "المشكلة")}
          </p>
          <h2 className="mt-4 max-w-3xl text-3xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl">
            {pick(lang, "L'arnaque ne demande pas la permission.", "الاحتيال لا يطلب إذنك.")}
          </h2>
          <div className="mt-8 grid gap-8 sm:grid-cols-2 sm:items-start">
            <ul className="space-y-3 text-xl font-semibold leading-9 text-white/90 sm:text-2xl sm:leading-10">
              {[
                pick(lang, "Elle copie l'écran de votre banque.", "تنسخ شاشة بنكك."),
                pick(lang, "Elle connaît votre prénom.", "تعرف اسمك الأول."),
                pick(lang, "Elle vous donne 24 heures.", "تمنحك ٢٤ ساعة فقط."),
              ].map((line) => (
                <li key={line} className="flex gap-3">
                  <span className="mt-4 h-1.5 w-6 shrink-0 rounded-full bg-brand-400" aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <p className="text-sm leading-8 text-white/80">
                {pick(
                  lang,
                  "Et l'outil censé vous protéger vous répond « attention » — sans jamais dire pourquoi. Résultat : on clique quand même, puis on panique seul.",
                  "والأداة التي يُفترض أن تحميك تقول «احترس» فقط، دون أن تشرح لماذا. فتُكمل الضغط، ثم تبقى وحدك مع الذعر.",
                )}
              </p>
              <p className="mt-5 border-s-2 border-brand-400 ps-4 text-base font-bold leading-8 text-white">
                {pick(
                  lang,
                  "La sécurité ne commence pas par un mur. Elle commence par une seconde de lucidité.",
                  "الأمان لا يبدأ بجدار. يبدأ بثانية من الوضوح.",
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* The turn */}
      <section className="bg-white">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-700">
              {pick(lang, "Notre réponse", "جوابنا")}
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              {pick(lang, "Nous n'avons construit qu'une chose.", "لم نبنِ سوى شيء واحد.")}
            </h2>
            <p className="mt-3 text-xl font-bold text-brand-700 sm:text-2xl">
              {pick(lang, "Savoir avant de cliquer.", "أن تعرف قبل أن تضغط.")}
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {turn.map((item) => (
              <div key={item.title} className="rounded-3xl border border-slate-200 bg-slate-50/60 p-6">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-brand-700 ring-1 ring-inset ring-slate-200">
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities — one hero feature, then the rest */}
      <section className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-700">
                {pick(lang, "Ce que fait Bouclier", "ما يفعله دِرع")}
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                {pick(lang, "La démonstration, en direct.", "العرض، على الشاشة مباشرة.")}
              </h2>
            </div>
            <Link
              href="/guard"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
            >
              {pick(lang, "Ouvrir la protection d'écran", "افتح حماية الشاشة")}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Hero capability */}
            <div className="relative overflow-hidden rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-50 via-white to-white p-6 shadow-sm sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-brand-700 ring-1 ring-inset ring-brand-200">
                <Monitor className="h-3.5 w-3.5" />
                {pick(lang, "Fonction phare", "الميزة الأساسية")}
              </span>
              <h3 className="mt-4 max-w-md text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-3xl">
                {pick(
                  lang,
                  "Partagez votre écran. Une arnaque apparaît. Un bandeau rouge aussi.",
                  "شارك شاشتك. تظهر صفحة مشبوهة. يظهر معها شريط أحمر.",
                )}
              </h3>
              <p className="mt-3 max-w-md text-sm leading-7 text-slate-600">
                {pick(
                  lang,
                  "Lecture locale du texte, puis vérification contextuelle par Gemini. Si la page demande un code, une carte ou un paiement sous pression, vous le voyez avant de saisir quoi que ce soit.",
                  "قراءة محلية للنص، ثم تحقّق من السياق عبر Gemini. إن طلبت الصفحة رمزًا أو بطاقة أو دفعًا تحت ضغط، ترى التحذير قبل أن تُدخل شيئًا.",
                )}
              </p>

              <div className="mt-6 rounded-2xl border border-danger/30 bg-danger/5 p-4">
                <p className="flex items-center gap-2 text-xs font-extrabold text-danger">
                  <AlertTriangle className="h-4 w-4" />
                  {pick(lang, "Risque élevé — 98 %", "خطر مرتفع — ٩٨٪")}
                </p>
                <p className="mt-1.5 text-xs leading-6 text-slate-700">
                  {pick(
                    lang,
                    "« Votre compte est suspendu. Confirmez votre identité sous 24 h. »",
                    "«حسابك موقوف. أكّد هويتك خلال ٢٤ ساعة.»",
                  )}
                </p>
              </div>

              <Link
                href="/guard"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700"
              >
                <Monitor className="h-4 w-4" />
                {pick(lang, "Essayer maintenant", "جرّبها الآن")}
              </Link>
            </div>

            {/* Supporting capabilities */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {[
                {
                  icon: ScanLine,
                  href: "/scan",
                  title: pick(lang, "Analyse de lien en direct", "فحص رابط حي"),
                  text: pick(lang, "DNS, TLS, HTML, redirections et cloaking.", "نطاق، شهادة، محتوى، تحويلات وتمويه."),
                },
                {
                  icon: QrCode,
                  href: "/scan",
                  title: pick(lang, "QR code sans piège", "رمز QR بلا فخ"),
                  text: pick(lang, "Scannez sans ouvrir la destination.", "امسح دون فتح الوجهة."),
                },
                {
                  icon: LifeBuoy,
                  href: "/rescue",
                  title: pick(lang, "Plan Secours", "مسار أنقذني"),
                  text: pick(lang, "Déjà cliqué ? Les étapes, dans l'ordre.", "ضغطت بالفعل؟ خطوات مرتبة."),
                },
                {
                  icon: BookOpen,
                  href: "/learn",
                  title: pick(lang, "Leçons de 3 minutes", "دروس في ٣ دقائق"),
                  text: pick(lang, "Un réflexe, un exemple, un quiz.", "مهارة، مثال، وسؤال."),
                },
              ].map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group flex gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:-translate-y-0.5 hover:border-brand-200 hover:bg-white hover:shadow-md"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-brand-700 ring-1 ring-inset ring-slate-200 group-hover:bg-brand-50">
                    <item.icon className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-ink group-hover:text-brand-800">
                      {item.title}
                    </span>
                    <span className="mt-1 block text-xs leading-6 text-slate-600">{item.text}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16">
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="relative rounded-3xl border border-slate-200 bg-white p-6">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
                {pick(lang, `Étape ${index + 1}`, `الخطوة ${index + 1}`)}
              </span>
              <h3 className="mt-2 text-lg font-extrabold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Why this one — comparison */}
      <section className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-16">
          <h2 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            {pick(lang, "Pourquoi pas une liste noire ?", "لماذا لا تكفي قائمة الحجب؟")}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">
            {pick(
              lang,
              "Une liste noire connaît le passé. Une arnaque vit quelques heures. Nous regardons la page elle-même, maintenant.",
              "قائمة الحجب تعرف الماضي. الاحتيال يعيش ساعات. نحن ننظر إلى الصفحة نفسها، الآن.",
            )}
          </p>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[520px] border-separate border-spacing-0 text-start text-sm">
              <thead>
                <tr className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400">
                  <th className="pb-3 pe-3 text-start font-bold" />
                  <th className="pb-3 pe-3 text-start font-bold text-brand-700">BOUCLIER</th>
                  <th className="pb-3 pe-3 text-start font-bold">
                    {pick(lang, "Liste noire", "قائمة حجب")}
                  </th>
                  <th className="pb-3 text-start font-bold">
                    {pick(lang, "Antivirus", "برنامج حماية")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((row) => (
                  <tr key={row.label} className="border-t border-slate-100">
                    <th className="border-t border-slate-100 py-3 pe-3 text-start text-xs font-semibold text-slate-700">
                      {row.label}
                    </th>
                    {[row.us, row.blocker, row.antivirus].map((value, index) => (
                      <td key={index} className="border-t border-slate-100 py-3 pe-3">
                        {value === true ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : value === false ? (
                          <span className="text-slate-300" aria-hidden="true">
                            —
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-slate-500">{value}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-700">
            {pick(lang, "Tarifs", "الأسعار")}
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {pick(lang, "Commencez gratuitement. Payez quand vous protégez d'autres.", "ابدأ مجانًا. وادفع حين تحمي غيرك.")}
          </h2>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {pricing.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col rounded-3xl border p-6 ${
                plan.featured
                  ? "border-brand-300 bg-white shadow-xl shadow-brand-900/10 ring-1 ring-brand-100"
                  : "border-slate-200 bg-white"
              }`}
            >
              {plan.featured && (
                <span className="absolute -top-3 start-6 rounded-full bg-brand-600 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
                  {pick(lang, "Le plus choisi", "الأكثر اختيارًا")}
                </span>
              )}
              <p className="text-sm font-extrabold uppercase tracking-[0.1em] text-slate-500">{plan.name}</p>
              <p className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold tracking-tight text-ink">{plan.price}</span>
                {plan.per && <span className="text-xs font-semibold text-slate-500">{plan.per}</span>}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">{plan.tagline}</p>

              <ul className="mt-5 flex-1 space-y-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex gap-2 text-xs leading-6 text-slate-700">
                    <CheckCircle2 className="mt-1 h-3.5 w-3.5 shrink-0 text-brand-600" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Link
                href={plan.href}
                className={`mt-6 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  plan.featured
                    ? "bg-brand-600 text-white hover:bg-brand-700"
                    : "border border-slate-200 bg-slate-50 text-ink hover:bg-white"
                }`}
              >
                {plan.cta}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </div>
          ))}
        </div>

        <p className="mt-5 text-center text-[11px] font-medium text-slate-400">
          {pick(
            lang,
            "Tarifs d'essai illustratifs pour la démonstration : aucun paiement n'est demandé.",
            "أسعار إرشادية لنسخة العرض: لا يُطلب أي دفع.",
          )}
        </p>
      </section>

      {/* Privacy promise */}
      <section className="border-y border-slate-200 bg-gradient-to-br from-brand-800 via-brand-800 to-brand-950 text-white">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold text-brand-100 ring-1 ring-inset ring-white/15">
              <Lock className="h-3.5 w-3.5" />
              {pick(lang, "Vie privée par conception", "الخصوصية بالتصميم")}
            </span>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {pick(lang, "Nous ne voulons pas savoir qui vous êtes.", "لا نريد أن نعرف من أنت.")}
            </h2>
            <p className="mt-3 max-w-md text-sm leading-8 text-brand-50/85">
              {pick(
                lang,
                "Pas de compte, pas d'e-mail, pas de traceur publicitaire. Votre historique vit dans votre navigateur, et vous seul pouvez l'effacer.",
                "بلا حساب، بلا بريد، بلا أدوات تتبع إعلاني. سجلّك يعيش في متصفحك، وأنت وحدك من يمسحه.",
              )}
            </p>
            <Link
              href="/privacy"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-brand-800 transition hover:bg-brand-50"
            >
              {pick(lang, "Lire notre politique", "اقرأ سياستنا")}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              [pick(lang, "Zéro compte", "صفر حسابات"), pick(lang, "Ni nom, ni e-mail.", "لا اسم، لا بريد.")],
              [pick(lang, "Zéro stockage d'URL", "صفر تخزين روابط"), pick(lang, "Le lien complet n'est pas conservé.", "الرابط الكامل لا يُحفظ.")],
              [pick(lang, "Zéro publicité", "صفر إعلانات"), pick(lang, "Aucune revente de données.", "لا بيع بيانات.")],
              [pick(lang, "Zéro promesse absolue", "صفر وعود مطلقة"), pick(lang, "Nous affichons nos limites.", "نعلن حدودنا بوضوح.")],
            ].map(([title, text]) => (
              <li key={title} className="rounded-2xl border border-white/15 bg-white/5 p-4">
                <p className="flex items-center gap-1.5 text-sm font-bold">
                  <BadgeCheck className="h-4 w-4 text-brand-200" />
                  {title}
                </p>
                <p className="mt-1 text-[11px] leading-6 text-brand-50/75">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ — objections, answered */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          {pick(lang, "Les questions qu'on nous pose.", "الأسئلة التي تُطرح علينا.")}
        </h2>
        <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
          {faq.map((item) => (
            <details key={item.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-ink marker:hidden">
                {item.q}
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-slate-200 text-slate-500 transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="relative overflow-hidden rounded-[2rem] border border-brand-200 bg-brand-50 px-6 py-12 text-center sm:px-10 sm:py-16">
          <div className="bg-dots absolute inset-0 opacity-50" aria-hidden="true" />
          <div className="relative">
            <Sparkles className="mx-auto h-6 w-6 text-brand-600" />
            <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-5xl">
              {pick(
                lang,
                "Demain, vous n'ouvrirez plus un lien avant de savoir.",
                "غدًا، لن تفتح رابطًا قبل أن تعرف.",
              )}
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-slate-600">
              {pick(
                lang,
                "Analysez votre premier lien maintenant — celui qui vous a fait douter cette semaine.",
                "افحص أول رابط الآن — ذاك الذي جعلك تشكّ هذا الأسبوع.",
              )}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2.5">
              <Link
                href="/scan"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700"
              >
                <ScanLine className="h-4 w-4" />
                {pick(lang, "Analyser un lien", "افحص رابطًا")}
              </Link>
              <Link
                href="/guard"
                className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-5 py-3 text-sm font-bold text-brand-800 transition hover:bg-brand-50"
              >
                <Monitor className="h-4 w-4" />
                {pick(lang, "Protection d'écran", "حماية الشاشة")}
              </Link>
            </div>
            <p className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
              <Timer className="h-3.5 w-3.5 text-brand-600" />
              {pick(lang, "Sans compte · sans installation · sans engagement", "بلا حساب · بلا تثبيت · بلا التزام")}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
