import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  HeartHandshake,
  ScanLine,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { pick } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  return {
    title: pick(lang, "À propos de Bouclier", "عن دِرع"),
    description: pick(
      lang,
      "Bouclier est une initiative éducative bilingue pour la sécurité numérique des jeunes et des familles : analyser, comprendre, protéger.",
      "دِرع مبادرة تعليمية لتعليم الأمان الرقمي للشباب والأسر: افحص، افهم، احمِ.",
    ),
  };
}

export default async function AboutPage() {
  const lang = await getServerLang();

  return (
    <>
      <PageHeader
        eyebrow={pick(lang, "À propos", "عن دِرع")}
        title={pick(lang, "Un bouclier simple… avant le clic.", "درع صغير… قبل الضغطة.")}
        description={pick(
          lang,
          "Bouclier est un outil éducatif indépendant qui aide les jeunes et les familles à prendre une décision éclairée avant d'ouvrir un lien ou de partager un code.",
          "دِرع منتج تعليمي مستقل يساعد الشباب والأسر على اتخاذ قرار آمن قبل فتح رابط أو مشاركة رمز. ليس تطبيقًا أمنيًا معقدًا، ولا جهة رسمية.",
        )}
      />

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-ink">
            {pick(lang, "Pourquoi Bouclier existe-t-il ?", "لماذا وُجد دِرع؟")}
          </h2>
          <div className="mt-3 space-y-3 text-sm leading-8 text-slate-600">
            <p>
              {pick(
                lang,
                "La plupart des outils de cybersécurité sont conçus pour les entreprises ou remplis de jargon technique. Les messages de faux colis, offres piégées ou liens d'usurpation visent pourtant tout le monde au quotidien.",
                "معظم المحتوى الأمني إما تقني جدًا أو موجّه للشركات، بينما يتعرض الشباب يوميًا لرسائل توصيل وهمية، عروض ألعاب، وروابط انتحال دون شرح واضح لسبب الخطر.",
              )}
            </p>
            <p>
              {pick(
                lang,
                "Bouclier relie la vérification pratique à l'apprentissage : une analyse immédiate, des raisons compréhensibles, puis une leçon courte ou un plan Secours adapté.",
                "دِرع يعالج الفجوة بين المعرفة والتصرف: يعطي نتيجة سريعة، يشرح السبب، ثم يربط الحالة بدرس قصير أو خطة إنقاذ. الهدف أن يفهم المستخدم لا أن يخاف.",
              )}
            </p>
          </div>
        </section>

        <section className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: ScanLine,
              title: pick(lang, "Analyser", "افحص"),
              text: pick(
                lang,
                "Vérification des liens et QR codes avec preuves transparentes et niveau de confiance.",
                "أداة سريعة للروابط ورموز QR، مع أسباب واضحة ومستوى ثقة.",
              ),
            },
            {
              icon: BookOpen,
              title: pick(lang, "Comprendre", "افهم"),
              text: pick(
                lang,
                "Des leçons courtes avec exemples concrets et quiz interactif, accessibles dès 13 ans.",
                "دروس قصيرة بمثال واختبار، بلغة واضحة ومناسبة لـ 13+.",
              ),
            },
            {
              icon: HeartHandshake,
              title: pick(lang, "Protéger", "احمِ"),
              text: pick(
                lang,
                "Un parcours Secours calme et ordonné si des données ont déjà été partagées.",
                "مسار إنقاذ هادئ وخطوات مرتبة إذا حدث ما لا يُحمد عقباه.",
              ),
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
          <h2 className="text-lg font-bold text-ink">
            {pick(lang, "Comment fonctionne l'analyse ?", "كيف يعمل الفحص؟")}
          </h2>
          <ol className="mt-3 space-y-3 text-sm leading-7 text-slate-600">
            <li>
              <strong className="font-bold text-ink">
                {pick(lang, "1. Structure du lien :", "1. تحليل بنية الرابط:")}
              </strong>{" "}
              {pick(
                lang,
                "Extraction du domaine réel, détection des sous-domaines trompeurs, caractères mixtes/Punycode, identifiants intégrés et ports inhabituels.",
                "النطاق الحقيقي، النطاقات المدسوسة داخل الرابط، خلط الأبجديات وPunycode، والمنافذ غير المعتادة.",
              )}
            </li>
            <li>
              <strong className="font-bold text-ink">
                {pick(lang, "2. Vérification en direct :", "2. فحص حي للموقع:")}
              </strong>{" "}
              {pick(
                lang,
                "Interrogation DNS, RDAP/Wayback, certificat TLS, hébergement ASN et redirections, puis inspection isolée du HTML, des formulaires sensibles et du cloaking.",
                "سجلات DNS، عمر النطاق من RDAP أو الأرشيف، شهادة TLS، الاستضافة، والتحويلات — ثم فتح الصفحة في بيئة معزولة لتحليل النماذج وكشف التمويه.",
              )}
            </li>
            <li>
              <strong className="font-bold text-ink">
                {pick(lang, "3. Sources de menaces :", "3. مصادر التهديد:")}
              </strong>{" "}
              {pick(
                lang,
                "Consultation de sources publiques (Google Safe Browsing Transparency, AlienVault OTX, et URLhaus en option) sans listes noires figées.",
                "استشارة مصادر عامة (Google Safe Browsing Transparency وAlienVault OTX، وURLhaus اختياريًا) دون الاعتماد على قوائم محفوظة مسبقًا.",
              )}
            </li>
            <li>
              <strong className="font-bold text-ink">
                {pick(lang, "4. Synthèse lisible :", "4. النتيجة والشرح:")}
              </strong>{" "}
              {pick(
                lang,
                "Score indicatif sur 100, verdict, raisons classées, actions recommandées et leçon liée.",
                "درجة من 100، وحكم، وأسباب مرتبة، وخطوات عملية، ودرس مرتبط.",
              )}
            </li>
          </ol>
        </section>

        <section className="mt-4 rounded-3xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <ShieldCheck className="h-4.5 w-4.5 text-brand-700" />
            {pick(lang, "Ce que nous ne faisons pas", "ما لا نفعله")}
          </h2>
          <ul className="mt-3 grid gap-2 text-xs leading-6 text-slate-600 sm:grid-cols-2">
            <li>• {pick(lang, "Nous ne garantissons jamais qu'un lien est sûr à 100 %.", "لا نضمن أن أي رابط آمن بالكامل.")}</li>
            <li>• {pick(lang, "Nous n'ouvrons pas le lien dans votre navigateur.", "لا نفتح الرابط في متصفحك؛ نفحصه من خادمنا في بيئة معزولة.")}</li>
            <li>• {pick(lang, "Nous ne stockons pas l'URL complète en base de données.", "لا نحفظ الرابط كاملًا في قاعدة بيانات.")}</li>
            <li>• {pick(lang, "Nous ne demandons ni mot de passe ni carte bancaire.", "لا نطلب بيانات دخول أو بطاقات.")}</li>
            <li>• {pick(lang, "Aucune publicité ni revente de données.", "لا نبيع بيانات ولا نعرض إعلانات.")}</li>
            <li>• {pick(lang, "Service éducatif indépendant, non gouvernemental.", "لسنا جهة حكومية ولا نغني عنها.")}</li>
          </ul>
        </section>

        <section className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <Users className="h-5 w-5 text-brand-700" />
            {pick(lang, "À qui s'adresse Bouclier ?", "لمن صُمم دِرع؟")}
          </h2>
          <p className="mt-2 text-sm leading-8 text-slate-600">
            {pick(
              lang,
              "Aux jeunes dès 13 ans, aux parents et aux enseignants qui recherchent un outil clair en français et en arabe, respectueux de la vie privée et sans collecte de données personnelles.",
              "للشباب من 13 عامًا فأعلى، وللأسر والمعلمين الذين يريدون أداة واضحة بالفرنسية والعربية لا تجمع بيانات شخصية.",
            )}
          </p>
        </section>

        <section id="feedback" className="mt-4 scroll-mt-24 rounded-3xl border border-brand-200 bg-brand-50 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-ink">
            {pick(lang, "Une remarque ou un faux positif ?", "ملاحظة أو تصحيح؟")}
          </h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            {pick(
              lang,
              "Bouclier évolue en continu. Si vous constatez une erreur d'analyse ou souhaitez suggérer une amélioration, consultez aussi notre politique de confidentialité.",
              "نطوّر دِرع باستمرار. إذا لاحظت خطأ في نتيجة فحص أو لديك اقتراح تحسين، يسعدنا تواصلك.",
            )}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/scan"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700"
            >
              {pick(lang, "Lancer une analyse", "افحص رابطًا")}
            </Link>
            <Link
              href="/privacy"
              className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-4 py-2.5 text-xs font-bold text-brand-800 transition hover:bg-brand-100"
            >
              {pick(lang, "Protection des données", "كيف نحمي بياناتك")}
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
