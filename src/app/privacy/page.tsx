import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Database,
  EyeOff,
  Lock,
  Monitor,
  Server,
  ShieldCheck,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { pick } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title: pick(lang, "Confidentialité", "الخصوصية"),
    description: pick(
      lang,
      "Comment Bouclier traite vos requêtes : ce qui est vérifié, ce qui reste local et ce qui n'est jamais stocké.",
      "كيف يتعامل دِرع مع بياناتك: ماذا نرسل، ماذا نحفظ، وما لا نفعله.",
    ),
  };
}

export default async function PrivacyPage() {
  const lang = await getServerLang();

  const sections = [
    {
      icon: EyeOff,
      title: pick(lang, "Aucune identité requise", "لا نطلب هويتك"),
      body: pick(
        lang,
        "L'analyse fonctionne sans compte ni inscription. Nous ne demandons ni nom, ni e-mail, ni numéro de téléphone.",
        "الفحص يعمل بدون حساب أو تسجيل. لا نطلب اسمك أو بريدك أو رقم هاتفك لاستخدام الموقع.",
      ),
    },
    {
      icon: Server,
      title: pick(lang, "Lien inspecté à distance", "الرابط يُفحص حيًا"),
      body: pick(
        lang,
        "Lorsque vous lancez une analyse, le serveur Bouclier interroge le lien de manière isolée et consulte le nom de domaine auprès de sources publiques (DNS, RDAP, Wayback, CertSpotter, Google, OTX, RIPEstat). Votre navigateur n'ouvre pas la page cible.",
        "عند الضغط على «افحص»، يفتح خادم دِرع الرابط في بيئة معزولة لقراءة الصفحة والشهادة والتحويلات، ويُرسل اسم النطاق إلى مصادر عامة (DNS وRDAP وWayback وCertSpotter وGoogle وOTX وRIPEstat). لا يُفتح الرابط في متصفحك.",
      ),
    },
    {
      icon: Database,
      title: pick(lang, "Aucune base d'URL complètes", "لا نحفظ الرابط كاملًا"),
      body: pick(
        lang,
        "Nous ne stockons pas l'URL complète en base de données. Seule une empreinte SHA-256 est renvoyée, et votre historique reste uniquement dans le stockage local de votre navigateur (localStorage).",
        "لا نخزّن الرابط في قاعدة بيانات. نُعيد لك بصمة SHA-256 للرابط، وسجلّ الفحوصات يُحفظ في متصفحك فقط (localStorage) ويمكنك مسحه في أي وقت.",
      ),
    },
    {
      icon: Lock,
      title: pick(lang, "Aucune clé secrète côté navigateur", "لا أسرار في المتصفح"),
      body: pick(
        lang,
        "Les clés d'API éventuelles (sources de menaces ou Gemini) restent strictement côté serveur (Vercel ou secrets Cloudflare Workers).",
        "أي مفاتيح لمصادر التهديد أو Gemini تبقى في بيئة الخادم (Vercel أو Cloudflare Workers secrets). لا نضع مفاتيح أو بيانات حساسة في كود الواجهة.",
      ),
    },
    {
      icon: Monitor,
      title: pick(lang, "Protection d'écran sur consentement", "حماية الشاشة اختيارية"),
      body: pick(
        lang,
        "Le partage d'écran démarre uniquement après votre accord explicite. La lecture OCR s'exécute localement dans votre navigateur et seules les captures jugées suspectes sont envoyées à Gemini pour analyse contextuelle, sans stockage sur nos serveurs.",
        "لا تبدأ مشاركة الشاشة إلا بموافقتك. تُقرأ اللقطات محليًا في متصفحك، ولا تُرسل إلا اللقطات المشتبه بها إلى Gemini لتحليل السياق. لا نحفظ اللقطات على خادم دِرع.",
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={pick(lang, "Confidentialité", "الخصوصية")}
        title={pick(
          lang,
          "Votre vie privée n'est pas le prix du service.",
          "خصوصيتك ليست مقابل الخدمة.",
        )}
        description={pick(
          lang,
          "Conçu pour les jeunes et les familles, Bouclier applique la minimisation des données dès sa conception.",
          "دِرع موجّه للشباب والأسر، لذلك بنينا الحد الأدنى من جمع البيانات من البداية — لا كإعداد اختياري.",
        )}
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
          <h2 className="text-base font-bold text-ink">
            {pick(lang, "Journaux techniques possibles", "ما الذي قد يُسجّل تلقائيًا؟")}
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-7 text-slate-600">
            <li className="flex gap-2">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />
              {pick(
                lang,
                "Les fournisseurs d'infrastructure (Vercel et Cloudflare) peuvent conserver des journaux techniques temporaires (adresse IP, horodatage) à des fins de sécurité et de disponibilité.",
                "مزوّد الاستضافة (Vercel) ومزوّد خدمة الفحص (Cloudflare) قد يحتفظان بسجلات تقنية قصيرة تشمل عنوان IP ووقت الطلب لأغراض الأمان والتشغيل.",
              )}
            </li>
            <li className="flex gap-2">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />
              {pick(
                lang,
                "Lorsque la Protection d'écran transmet une capture suspecte à Gemini (Google), ce traitement suit les conditions de Google ; Bouclier ne conserve pas l'image.",
                "عند تفعيل «حماية الشاشة»، تُرسل اللقطات المشتبه بها فقط إلى Gemini (Google) لتحليل السياق، ولا نحتفظ نحن باللقطات.",
              )}
            </li>
            <li className="flex gap-2">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />
              {pick(
                lang,
                "Aucun cookie publicitaire ni outil de suivi marketing n'est utilisé.",
                "لا نستخدم ملفات تعريف ارتباط إعلانية أو أدوات تتبع تسويقي.",
              )}
            </li>
          </ul>
        </section>

        <section className="mt-4 rounded-3xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-amber-900">
            <ShieldCheck className="h-4.5 w-4.5" />
            {pick(lang, "Précautions essentielles", "حدود مهمة")}
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-7 text-amber-900/90">
            <li>
              •{" "}
              {pick(
                lang,
                "N'analysez pas d'URL contenant des jetons de connexion privés ou des données personnelles.",
                "لا تفحص روابط تحتوي رموز دخول أو بيانات شخصية أو مالية.",
              )}
            </li>
            <li>
              •{" "}
              {pick(
                lang,
                "Ne partagez jamais un écran affichant des mots de passe, codes OTP ou données bancaires.",
                "لا تشارك شاشة تعرض كلمات مرور أو رموز تحقق أو بيانات مالية.",
              )}
            </li>
            <li>
              •{" "}
              {pick(
                lang,
                "Une analyse reste indicative : un site très récent peut ne pas encore être signalé.",
                "الفحص استرشادي ولا يضمن الأمان بالكامل. قد تكون بعض الروابط الخبيثة حديثة جدًا.",
              )}
            </li>
            <li>
              •{" "}
              {pick(lang, "En cas d'exposition, ouvrez ", "إذا أدخلت بياناتك في رابط مشبوه، ابدأ بمسار ")}
              <Link href="/rescue" className="font-bold underline underline-offset-4">
                {pick(lang, "Secours", "أنقذني")}
              </Link>
              {pick(
                lang,
                " et contactez l'organisme officiel.",
                " وتواصل مع الجهة الرسمية.",
              )}
            </li>
          </ul>
        </section>

        <Link
          href="/about"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:underline"
        >
          {pick(lang, "À propos de Bouclier", "عن دِرع")}
          <ArrowRight className="h-4 w-4 rtl:rotate-180" />
        </Link>
      </div>
    </>
  );
}
