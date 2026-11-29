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
import { useLanguage } from "@/components/language-provider";
import { pick, type Lang } from "@/lib/i18n";

type Incident = "otp" | "password" | "payment" | "download" | "link" | "unsure";
type Account = "bank" | "social" | "email" | "shopping" | "other";

interface RescueStep {
  id: string;
  title: string;
  detail: string;
  when: "now" | "today" | "soon";
}

const STORAGE_KEY = "dir3_rescue_v1";

function buildSteps(incident: Incident, account: Account, lang: Lang): RescueStep[] {
  const steps: RescueStep[] = [];

  if (incident === "otp") {
    steps.push(
      {
        id: "otp-pass",
        title: pick(
          lang,
          "Changez votre mot de passe depuis un appareil de confiance",
          "غيّر كلمة المرور من جهاز تثق به",
        ),
        detail: pick(
          lang,
          "Ouvrez l'application officielle ou saisissez l'adresse vous-même — n'utilisez aucun lien reçu. Choisissez un mot de passe inédit.",
          "افتح التطبيق الرسمي أو اكتب عنوان الموقع بنفسك — لا تستخدم أي رابط وصلك. اختر كلمة مرور جديدة لم تستخدمها من قبل.",
        ),
        when: "now",
      },
      {
        id: "otp-sessions",
        title: pick(
          lang,
          "Déconnectez toutes les autres sessions actives",
          "أخرج كل الجلسات والأجهزة الأخرى",
        ),
        detail: pick(
          lang,
          "Dans les paramètres de sécurité, sélectionnez « Déconnecter tous les appareils » pour couper tout accès tiers.",
          "من إعدادات الأمان، اختر «تسجيل الخروج من كل الأجهزة». هذا يقطع وصول أي شخص دخل بحسابك.",
        ),
        when: "now",
      },
      {
        id: "otp-2fa",
        title: pick(
          lang,
          "Renforcez la double authentification",
          "فعّل التحقق بخطوتين بطريقة أقوى",
        ),
        detail: pick(
          lang,
          "Privilégiez une application d'authentification ou une clé d'accès plutôt que le SMS, et vérifiez vos coordonnées de récupération.",
          "استخدم تطبيق مصادقة أو مفتاح مرور بدل SMS إن أمكن. راجع رقم الهاتف والبريد الاحتياطي.",
        ),
        when: "now",
      },
    );
  }

  if (incident === "password") {
    steps.push(
      {
        id: "pass-change",
        title: pick(
          lang,
          "Modifiez immédiatement le mot de passe",
          "غيّر كلمة المرور فورًا",
        ),
        detail: pick(
          lang,
          "Si ce mot de passe était réutilisé ailleurs, changez-le partout en commençant par votre boîte mail principale.",
          "إذا كنت تستخدم نفس الكلمة في مواقع أخرى، غيّرها هناك أيضًا. ابدأ بالبريد الإلكتروني لأنه مفتاح استعادة بقية الحسابات.",
        ),
        when: "now",
      },
      {
        id: "pass-sessions",
        title: pick(
          lang,
          "Vérifiez les connexions et appareils récents",
          "راجع جلسات الدخول والنشاط",
        ),
        detail: pick(
          lang,
          "Supprimez tout appareil ou session inconnue et vérifiez les règles de transfert sur votre messagerie.",
          "ابحث عن أجهزة أو مواقع لا تعرفها، وأخرجها. تحقق من قواعد إعادة التوجيه في البريد إن كان حسابك بريديًا.",
        ),
        when: "now",
      },
      {
        id: "pass-2fa",
        title: pick(lang, "Activez la double authentification", "فعّل التحقق بخطوتين"),
        detail: pick(
          lang,
          "Ajoutez une seconde couche de protection sur chacun de vos comptes importants.",
          "أضف طبقة ثانية لكل حساب مهم، وليس فقط الحساب الذي تأثر.",
        ),
        when: "today",
      },
    );
  }

  if (incident === "payment") {
    steps.push(
      {
        id: "pay-freeze",
        title: pick(
          lang,
          "Faites opposition ou bloquez la carte",
          "أوقف البطاقة أو جمّدها فورًا",
        ),
        detail: pick(
          lang,
          "Depuis l'application bancaire officielle, bloquez temporairement la carte puis appelez le numéro inscrit au dos de la carte.",
          "من تطبيق البنك الرسمي، أوقف البطاقة مؤقتًا، ثم اتصل بالبنك على الرقم المطبوع على البطاقة. لا تستخدم رقمًا أرسله لك أحد.",
        ),
        when: "now",
      },
      {
        id: "pay-dispute",
        title: pick(
          lang,
          "Contrôlez les mouvements et contestez",
          "راجع العمليات واطلب الاعتراض",
        ),
        detail: pick(
          lang,
          "Notez l'heure, le montant et le libellé du commerçant afin de déclarer toute opération non autorisée auprès de votre banque.",
          "سجّل وقت العملية والمبلغ واسم المتجر. اطلب من البنك فتح بلاغ عملية غير مصرّح بها.",
        ),
        when: "now",
      },
      {
        id: "pay-pass",
        title: pick(lang, "Changez le mot de passe du compte", "غيّر كلمة مرور الحساب"),
        detail: pick(
          lang,
          "Si vous avez aussi saisi vos identifiants sur la page, modifiez le mot de passe et activez la 2FA.",
          "إذا أدخلت بيانات الدخول مع البطاقة، غيّر كلمة المرور وفعّل التحقق بخطوتين.",
        ),
        when: "today",
      },
    );
  }

  if (incident === "download") {
    steps.push(
      {
        id: "dl-remove",
        title: pick(
          lang,
          "N'ouvrez plus le fichier et désinstallez-le",
          "أوقف استخدام الملف أو التطبيق",
        ),
        detail: pick(
          lang,
          "Si une application inconnue a été installée, désinstallez-la. Sinon, supprimez le fichier et videz la corbeille.",
          "لا تفتحه مرة أخرى. إذا كان تطبيقًا مثبتًا، احذفه. إذا كان ملفًا، انقله إلى سلة المحذوفات ثم أفرغها.",
        ),
        when: "now",
      },
      {
        id: "dl-scan",
        title: pick(
          lang,
          "Lancez une analyse de sécurité et mettez à jour l'appareil",
          "افحص الجهاز وحدّثه",
        ),
        detail: pick(
          lang,
          "Exécutez l'antivirus intégré du système et appliquez les mises à jour en attente.",
          "شغّل فحصًا أمنيًا من الحل المدمج في جهازك، وثبّت تحديثات النظام والتطبيقات.",
        ),
        when: "now",
      },
      {
        id: "dl-watch",
        title: pick(
          lang,
          "Sécurisez vos comptes depuis un autre appareil",
          "راقب الحسابات من جهاز آخر",
        ),
        detail: pick(
          lang,
          "Changez vos mots de passe sensibles depuis un appareil sain et surveillez toute activité inhabituelle.",
          "غيّر كلمات المرور من جهاز موثوق، وراجع الجلسات. راقب أي عمليات غريبة خلال الأيام القادمة.",
        ),
        when: "today",
      },
    );
  }

  if (incident === "link") {
    steps.push(
      {
        id: "link-close",
        title: pick(
          lang,
          "Fermez l'onglet sans interagir",
          "أغلق الصفحة ولا تتفاعل",
        ),
        detail: pick(
          lang,
          "Si vous n'avez saisi aucune donnée ni téléchargé de fichier, vous êtes dans la meilleure situation pour éviter tout dommage.",
          "لا تدخل أي بيانات، لا تضغط أزرارًا، ولا تحمّل ملفات. إذا لم تدخل بياناتك بعد — فهذا أفضل موقف.",
        ),
        when: "now",
      },
      {
        id: "link-scan",
        title: pick(
          lang,
          "Analysez le lien sans l'ouvrir",
          "افحص الرابط إن كان لا يزال لديك",
        ),
        detail: pick(
          lang,
          "Collez le lien dans Bouclier pour vérifier le domaine et comprendre les signaux techniques.",
          "الصقه في دِرع بدون فتحه. ستحصل على أسباب واضحة تساعدك على فهم ما حدث.",
        ),
        when: "now",
      },
      {
        id: "link-report",
        title: pick(
          lang,
          "Supprimez et signalez le message",
          "احذف الرسالة وأبلغ عنها",
        ),
        detail: pick(
          lang,
          "Signalez l'expéditeur dans l'application d'origine et supprimez le message pour éviter tout clic accidentel.",
          "أبلغ عن الرابط في التطبيق الذي وصلك منه، واحذف الرسالة لتجنب الضغط عليه لاحقًا.",
        ),
        when: "today",
      },
    );
  }

  if (incident === "unsure" || steps.length === 0) {
    steps.push(
      {
        id: "unsure-mail",
        title: pick(
          lang,
          "Sécurisez d'abord votre boîte e-mail",
          "ابدأ بتأمين البريد الإلكتروني",
        ),
        detail: pick(
          lang,
          "Votre messagerie sert à réinitialiser la plupart de vos autres comptes : nouveau mot de passe, 2FA et déconnexion des sessions.",
          "البريد هو مفتاح استعادة معظم الحسابات. غيّر كلمة مروره، فعّل التحقق بخطوتين، وأخرج الجلسات غير المعروفة.",
        ),
        when: "now",
      },
      {
        id: "unsure-accounts",
        title: pick(
          lang,
          "Passez en revue vos comptes principaux",
          "راجع الحسابات المهمة واحدًا واحدًا",
        ),
        detail: pick(
          lang,
          "Vérifiez banque, messagerie et réseaux sociaux : mots de passe, double authentification et appareils autorisés.",
          "ابدأ بالبنك، ثم البريد، ثم حسابات التواصل. غيّر كلمات المرور، وفعّل التحقق بخطوتين، وراجع الأجهزة.",
        ),
        when: "today",
      },
      {
        id: "unsure-monitor",
        title: pick(
          lang,
          "Surveillez vos relevés et notifications",
          "راقب أي نشاط غير معتاد",
        ),
        detail: pick(
          lang,
          "Consultez vos mouvements bancaires et alertes de connexion ; contactez l'organisme officiel en cas d'anomalie.",
          "راجع سجل العمليات في البنك والحسابات. أي عملية لا تعرفها تستحق اتصالًا بالجهة الرسمية.",
        ),
        when: "soon",
      },
    );
  }

  if (account === "bank" && incident !== "payment") {
    steps.unshift({
      id: "bank-call",
      title: pick(
        lang,
        "Contactez votre banque via son numéro officiel",
        "اتصل بالبنك على رقمه الرسمي",
      ),
      detail: pick(
        lang,
        "Utilisez le numéro imprimé au dos de votre carte ou sur le site officiel pour vérifier les opérations et sécuriser la carte.",
        "استخدم الرقم المطبوع على بطاقتك أو الموجود في الموقع الرسمي. اطلب تجميد البطاقة ومراجعة العمليات، واطلب رقم بلاغ.",
      ),
      when: "now",
    });
  }

  if (account === "social") {
    steps.push({
      id: "social-check",
      title: pick(
        lang,
        "Contrôlez les paramètres depuis l'application officielle",
        "تحقق من الحساب من داخل التطبيق",
      ),
      detail: pick(
        lang,
        "Déconnectez les appareils inconnus et vérifiez l'adresse e-mail ainsi que le numéro associés au profil.",
        "افتح إعدادات الأمان في التطبيق الرسمي، وأخرج الأجهزة غير المعروفة، وراجع البريد ورقم الهاتف المرتبطين.",
      ),
      when: "today",
    });
  }

  if (account === "email") {
    steps.push({
      id: "email-rules",
      title: pick(
        lang,
        "Vérifiez les règles de transfert de votre boîte mail",
        "راجع إعدادات البريد",
      ),
      detail: pick(
        lang,
        "Contrôlez les transferts automatiques, filtres et adresses de secours qu'un attaquant aurait pu ajouter.",
        "تحقق من قواعد إعادة التوجيه، والتوقيعات، وعناوين الاستعادة. المهاجم قد يضيف قاعدة تخفي رسائله.",
      ),
      when: "now",
    });
  }

  steps.push({
    id: "save-evidence",
    title: pick(
      lang,
      "Conservez les preuves et signalez l'incident",
      "أبلغ الجهة الرسمية واحتفظ بالأدلة",
    ),
    detail: pick(
      lang,
      "Faites des captures d'écran du message, du lien et des opérations, puis signalez via les plateformes officielles (ex. Cybermalveillance / 1919 selon votre pays).",
      "خذ لقطات شاشة للرسالة والرابط والعمليات، وأبلغ عبر القنوات الرسمية المعتمدة في بلدك.",
    ),
    when: "today",
  });

  steps.push({
    id: "learn-next",
    title: pick(
      lang,
      "Renforcez vos réflexes avec la leçon associée",
      "تعلّم الدرس المناسب",
    ),
    detail: pick(
      lang,
      "Parcourez un guide court pour repérer les faux domaines, protéger vos codes OTP et verrouiller vos accès.",
      "درس قصير يساعدك على منع التكرار: اقرأ النطاق، أو لا تشارك رمز التحقق، أو حصّن حسابك.",
    ),
    when: "soon",
  });

  return steps;
}

export function RescueWizard() {
  const { lang } = useLanguage();
  const [incident, setIncident] = useState<Incident | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const incidents: { id: Incident; label: string; hint: string }[] = [
    {
      id: "otp",
      label: pick(lang, "J'ai communiqué un code OTP", "أدخلت رمز التحقق (OTP)"),
      hint: pick(
        lang,
        "Sur une page, par téléphone ou dans un chat",
        "في صفحة أو لمتصل أو في محادثة",
      ),
    },
    {
      id: "password",
      label: pick(lang, "J'ai saisi mon mot de passe", "أدخلت كلمة المرور"),
      hint: pick(
        lang,
        "Sur un lien ou une page qui semblait officielle",
        "في رابط أو صفحة تبدو رسمية",
      ),
    },
    {
      id: "payment",
      label: pick(
        lang,
        "J'ai payé ou saisi ma carte bancaire",
        "دفعت أو أدخلت بيانات البطاقة",
      ),
      hint: pick(lang, "Achat, livraison ou frais demandés", "شراء، شحن، أو رسوم توصيل"),
    },
    {
      id: "download",
      label: pick(
        lang,
        "J'ai téléchargé un fichier ou une app",
        "حمّلت ملفًا أو تطبيقًا",
      ),
      hint: pick(lang, "Depuis un lien ou une source inconnue", "من رابط أو مصدر غير معروف"),
    },
    {
      id: "link",
      label: pick(lang, "J'ai seulement cliqué sur le lien", "ضغطت رابطًا فقط"),
      hint: pick(lang, "Sans rien saisir ni télécharger", "ولم أدخل أي بيانات"),
    },
    {
      id: "unsure",
      label: pick(lang, "Je ne suis pas sûr", "لست متأكدًا مما حدث"),
      hint: pick(lang, "Je veux une vérification globale", "أريد فحصًا شاملًا"),
    },
  ];

  const accounts: { id: Account; label: string }[] = [
    { id: "bank", label: pick(lang, "Compte bancaire ou carte", "حساب بنكي أو بطاقة") },
    { id: "social", label: pick(lang, "Réseau social", "حساب تواصل اجتماعي") },
    { id: "email", label: pick(lang, "Boîte e-mail", "بريد إلكتروني") },
    { id: "shopping", label: pick(lang, "Boutique ou portefeuille numérique", "متجر أو محفظة رقمية") },
    { id: "other", label: pick(lang, "Autre compte", "حساب آخر") },
  ];

  const whenLabels: Record<RescueStep["when"], string> = {
    now: pick(lang, "Maintenant — priorité immédiate", "الآن — أولوية فورية"),
    today: pick(lang, "Aujourd'hui", "اليوم"),
    soon: pick(lang, "Sous 48 heures", "خلال 48 ساعة"),
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        incident?: Incident;
        account?: Account;
        checked?: string[];
      };
      if (parsed.incident) setIncident(parsed.incident);
      if (parsed.account) setAccount(parsed.account);
      if (Array.isArray(parsed.checked)) {
        setChecked(parsed.checked.filter((item) => typeof item === "string"));
      }
    } catch {
      // ignore invalid storage
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ incident, account, checked }),
      );
    } catch {
      // ignore storage errors
    }
  }, [incident, account, checked]);

  const plan = useMemo(
    () => (incident && account ? buildSteps(incident, account, lang) : []),
    [incident, account, lang],
  );

  const grouped = useMemo(
    () => ({
      now: plan.filter((item) => item.when === "now"),
      today: plan.filter((item) => item.when === "today"),
      soon: plan.filter((item) => item.when === "soon"),
    }),
    [plan],
  );

  const completedCount = plan.filter((item) => checked.includes(item.id)).length;
  const progress = plan.length > 0 ? Math.round((completedCount / plan.length) * 100) : 0;

  const reset = () => {
    setIncident(null);
    setAccount(null);
    setChecked([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const copyPlan = async () => {
    const text = plan
      .map(
        (item, index) =>
          `${index + 1}. [${whenLabels[item.when]}] ${item.title}\n${item.detail}`,
      )
      .join("\n\n");

    const header = pick(lang, "Plan Secours Bouclier", "خطة دِرع للإنقاذ");

    try {
      await navigator.clipboard.writeText(`${header}\n\n${text}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  if (!incident) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
          {pick(lang, "Question 1 sur 2", "السؤال 1 من 2")}
        </p>
        <h2 className="mt-2 text-xl font-bold text-ink sm:text-2xl">
          {pick(lang, "Que s'est-il passé ?", "ما الذي حدث؟")}
        </h2>
        <p className="mt-1 text-sm leading-7 text-slate-600">
          {pick(
            lang,
            "Choisissez la situation la plus proche. Aucune donnée personnelle n'est demandée.",
            "اختر الأقرب لحالتك. لا نحتاج اسمك أو أي بيانات شخصية.",
          )}
        </p>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {incidents.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setIncident(item.id)}
              className="group rounded-2xl border border-slate-200 bg-white p-4 text-start transition hover:border-brand-300 hover:bg-brand-50/50"
            >
              <p className="text-sm font-bold text-ink group-hover:text-brand-800">{item.label}</p>
              <p className="mt-1 text-[11px] leading-6 text-slate-500">{item.hint}</p>
            </button>
          ))}
        </div>

        <p className="mt-5 flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-[11px] leading-6 text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          {pick(
            lang,
            "Ces étapes sont indicatives et ne remplacent pas l'organisme officiel. En cas de perte financière, contactez votre banque sans attendre.",
            "هذه الخطوات إرشادية وليست بديلًا عن الجهة الرسمية. في حال وجود خسارة مالية، تواصل مع بنكك فورًا.",
          )}
        </p>
      </section>
    );
  }

  if (!account) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
          {pick(lang, "Question 2 sur 2", "السؤال 2 من 2")}
        </p>
        <h2 className="mt-2 text-xl font-bold text-ink sm:text-2xl">
          {pick(lang, "Quel compte était concerné ?", "أي حساب كان معنيًا؟")}
        </h2>
        <p className="mt-1 text-sm leading-7 text-slate-600">
          {pick(
            lang,
            "Cette information sert uniquement à adapter votre plan localement dans le navigateur.",
            "نستخدم هذا لتخصيص الخطوات، ولا نخزّنه على خادمنا.",
          )}
        </p>

        <div className="mt-5 grid gap-2.5">
          {accounts.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setAccount(item.id)}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-start text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-800"
            >
              {item.label}
              <ArrowRight className="h-4 w-4 text-slate-400 rtl:rotate-180" />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIncident(null)}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-700"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          {pick(lang, "Retour", "رجوع")}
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
              {pick(lang, "Votre plan est prêt", "خطتك جاهزة")}
            </p>
            <h2 className="mt-2 text-xl font-bold text-ink sm:text-2xl">
              {pick(
                lang,
                "Commencez par les actions urgentes, puis poursuivez calmement.",
                "ابدأ بالخطوات العاجلة، ثم أكمل بهدوء.",
              )}
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-7 text-slate-600">
              {pick(
                lang,
                "Exécutez les étapes dans l'ordre et cochez chacune au fur et à mesure. Agir rapidement réduit fortement les risques.",
                "نفّذ الخطوات بالترتيب، وعلّم كل خطوة عند إنجازها. التحرك السريع يقلل معظم الأضرار.",
              )}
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
              {pick(
                lang,
                `${completedCount} sur ${plan.length}`,
                `${completedCount} من ${plan.length}`,
              )}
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
                const isChecked = checked.includes(item.id);

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setChecked((prev) =>
                          prev.includes(item.id)
                            ? prev.filter((entry) => entry !== item.id)
                            : [...prev, item.id],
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
          {copied
            ? pick(lang, "Plan copié", "تم النسخ")
            : pick(lang, "Copier le plan", "انسخ الخطة")}
        </button>
        <Link
          href="/learn"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
        >
          <ClipboardCheck className="h-4 w-4" />
          {pick(lang, "Voir les leçons", "تعلّم المهارة المرتبطة")}
        </Link>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          {pick(lang, "Recommencer", "ابدأ من جديد")}
        </button>
      </div>

      <section className="rounded-3xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
        <h3 className="flex items-center gap-2 text-sm font-bold text-amber-900">
          <AlertTriangle className="h-4 w-4" />
          {pick(
            lang,
            "Quand contacter immédiatement un organisme officiel ?",
            "متى تتصل بالجهة الرسمية فورًا؟",
          )}
        </h3>
        <ul className="mt-3 space-y-2 text-xs leading-6 text-amber-900/90">
          <li>
            •{" "}
            {pick(
              lang,
              "Si une transaction bancaire non autorisée apparaît ou si un inconnu vous demande un code.",
              "إذا حدثت عملية مالية لا تعرفها، أو تلقيت اتصالًا يطلب رمزًا.",
            )}
          </li>
          <li>
            •{" "}
            {pick(
              lang,
              "Si un tiers a pris le contrôle d'un compte et modifié l'e-mail ou le mot de passe.",
              "إذا سيطر شخص على حسابك وغيّر بياناته.",
            )}
          </li>
          <li>
            •{" "}
            {pick(
              lang,
              "Si vous faites l'objet d'un chantage ou d'une demande de rançon.",
              "إذا طُلب منك دفع فدية أو تهديد بنشر بياناتك.",
            )}
          </li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href="https://www.cybermalveillance.gouv.fr"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-amber-900 ring-1 ring-inset ring-amber-200 transition hover:bg-amber-100"
          >
            <Phone className="h-3.5 w-3.5" />
            {pick(lang, "Cybermalveillance.gouv.fr", "منصة Cybermalveillance")}
          </a>
          <Link
            href="/scan"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-amber-900 ring-1 ring-inset ring-amber-200 transition hover:bg-amber-100"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {pick(lang, "Analyser un lien", "افحص الرابط قبل فتحه")}
          </Link>
        </div>
        <p className="mt-3 text-[11px] leading-6 text-amber-900/75">
          {pick(
            lang,
            "Bouclier est une initiative éducative indépendante et ne remplace pas les services officiels de votre pays.",
            "دِرع مبادرة تعليمية مستقلة وليست جهة حكومية؛ تحقق دائمًا من القنوات الرسمية في بلدك.",
          )}
        </p>
      </section>
    </div>
  );
}
