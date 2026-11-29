"use client";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FileWarning,
  Fingerprint,
  Globe,
  HelpCircle,
  Info,
  Lock,
  Network,
  Route,
  Server,
  Share2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type {
  ScanReason,
  ScanResponse,
  ScanSource,
  SignalSeverity,
} from "@/lib/scan/types";
import {
  getCategoryLabel,
  getConfidenceLabel,
  getSeverityLabel,
  getVerdictLabel,
} from "@/lib/scan/types";
import { localizeScanResponse } from "@/lib/scan/localize";
import { useLanguage } from "@/components/language-provider";
import { pick, type Lang } from "@/lib/i18n";

const styles = {
  high_risk: {
    badge: "bg-red-100 text-red-700 ring-red-200",
    panel: "border-red-200 bg-red-50/70",
    accent: "text-red-700",
    dot: "bg-red-600",
    ring: "#dc2626",
    icon: ShieldAlert,
    bannerFr: "N'ouvrez pas ce lien.",
    bannerAr: "لا تفتح هذا الرابط.",
    subFr:
      "Ce lien présente des signaux de risque nets. Ne saisissez aucune donnée ; si c'est déjà fait, sécurisez votre compte.",
    subAr:
      "الرابط يحمل إشارات خطر واضحة. لا تدخل بياناتك، وإذا فعلت فابدأ بتأمين حسابك.",
  },
  suspicious: {
    badge: "bg-amber-100 text-amber-800 ring-amber-200",
    panel: "border-amber-200 bg-amber-50/70",
    accent: "text-amber-800",
    dot: "bg-amber-600",
    ring: "#d97706",
    icon: AlertTriangle,
    bannerFr: "Prudence avant d'ouvrir ce lien.",
    bannerAr: "توقّف قبل فتح الرابط.",
    subFr:
      "Plusieurs signaux appellent à la vigilance. Vérifiez l'organisme via son canal officiel avant toute action.",
    subAr:
      "هناك إشارات تستدعي الحذر. تحقق من الجهة عبر قناتها الرسمية قبل أي خطوة.",
  },
  no_indicators: {
    badge: "bg-emerald-100 text-emerald-700 ring-emerald-200",
    panel: "border-emerald-200 bg-emerald-50/70",
    accent: "text-emerald-700",
    dot: "bg-emerald-600",
    ring: "#059669",
    icon: ShieldCheck,
    bannerFr: "Aucun indicateur de risque détecté.",
    bannerAr: "لم نجد مؤشرات خطر.",
    subFr:
      "Cela ne garantit pas une sécurité absolue. Vérifiez que le domaine est officiel avant de saisir des données.",
    subAr:
      "هذا لا يعني أن الرابط آمن بالكامل. تأكد أن النطاق رسمي، ولا تدخل بياناتك إلا إذا كنت متأكدًا.",
  },
  unknown: {
    badge: "bg-slate-100 text-slate-700 ring-slate-200",
    panel: "border-slate-200 bg-slate-50",
    accent: "text-slate-700",
    dot: "bg-slate-500",
    ring: "#64748b",
    icon: HelpCircle,
    bannerFr: "Vérification incomplète.",
    bannerAr: "تعذّر التحقق بالكامل.",
    subFr:
      "Les sources interrogées n'ont pas fourni assez d'éléments. Restez prudent face à ce lien.",
    subAr:
      "لم نتمكن من استشارة مصادر كافية. لا تعتمد على النتيجة وحدها، وتعامل مع الرابط بحذر.",
  },
} as const;

const severityTone: Record<SignalSeverity, string> = {
  critical: "bg-red-100 text-red-700 ring-red-200",
  high: "bg-orange-100 text-orange-800 ring-orange-200",
  medium: "bg-amber-100 text-amber-800 ring-amber-200",
  low: "bg-slate-100 text-slate-600 ring-slate-200",
  info: "bg-slate-50 text-slate-500 ring-slate-200",
};

function formatDate(value: string, lang: Lang) {
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-SA" : "fr-FR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function formatAge(days: number | undefined, lang: Lang) {
  if (days === undefined) return pick(lang, "Inconnu", "غير معروف");
  if (days < 1) return pick(lang, "Moins d'un jour", "أقل من يوم");
  if (days < 30) return pick(lang, `${days} j`, `${days} يومًا`);
  if (days < 365) {
    const months = Math.round(days / 30);
    return pick(lang, `${months} mois`, `${months} شهرًا`);
  }
  const years = Math.floor(days / 365);
  return pick(lang, `${years} an(s)`, `${years} سنة`);
}

function formatCertificateDate(value: string | undefined, lang: Lang) {
  if (!value) return undefined;
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-SA" : "fr-FR", {
      dateStyle: "medium",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function sourceTone(source: ScanSource) {
  if (source.status === "hit") {
    return source.name.startsWith("google") ||
      source.name === "otx" ||
      source.name === "urlhaus" ||
      source.name === "safe_browsing"
      ? "bg-red-50 text-red-700 ring-red-200"
      : "bg-amber-50 text-amber-800 ring-amber-200";
  }

  if (source.status === "clean") {
    return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  }

  if (source.status === "error") {
    return "bg-amber-50 text-amber-800 ring-amber-200";
  }

  return "bg-slate-50 text-slate-500 ring-slate-200";
}

function sourceLabel(source: ScanSource, lang: Lang) {
  if (source.status === "hit") return pick(lang, "Signal", "إشارة");
  if (source.status === "clean") return pick(lang, "RAS", "لا إشارة");
  if (source.status === "error") return pick(lang, "Erreur", "تعذّر");
  return pick(lang, "Indispo.", "غير متاح");
}

function cloakingLabel(value: ScanResponse["details"]["cloaking"], lang: Lang) {
  if (value === "same") return pick(lang, "Identique", "مطابق");
  if (value === "different") return pick(lang, "Différent", "مختلف");
  if (value === "blocked") return pick(lang, "Bloqué", "محجوب");
  return pick(lang, "Inconnu", "غير معروف");
}

function cloakingTone(value: ScanResponse["details"]["cloaking"]) {
  if (value === "different") return "text-red-700";
  if (value === "blocked") return "text-amber-700";
  if (value === "same") return "text-emerald-700";
  return "text-slate-600";
}

function EvidenceTile({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  hint?: string;
  tone?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </p>
      <p
        className={`mt-1.5 truncate text-sm font-bold ${tone ?? "text-ink"}`}
        title={value}
        dir="auto"
      >
        {value}
      </p>
      {hint && (
        <p className="mt-0.5 truncate text-[10px] text-slate-400" title={hint} dir="auto">
          {hint}
        </p>
      )}
    </div>
  );
}

function ReasonItem({
  reason,
  dot,
  lang,
}: {
  reason: ScanReason;
  dot: string;
  lang: Lang;
}) {
  return (
    <li className="flex gap-2.5 text-sm leading-6 text-slate-700">
      <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
      <span className="min-w-0">
        <span
          className={`me-1.5 inline-flex -translate-y-px items-center rounded-full px-1.5 py-0.5 align-middle text-[10px] font-semibold ring-1 ring-inset ${severityTone[reason.severity]}`}
        >
          {getSeverityLabel(reason.severity, lang)}
        </span>
        {reason.text}
      </span>
    </li>
  );
}

interface VerdictCardProps {
  result: ScanResponse;
  onShare: () => void;
}

export function VerdictCard({ result: rawResult, onShare }: VerdictCardProps) {
  const { lang } = useLanguage();
  const result = lang === "fr" ? localizeScanResponse(rawResult, "fr") : rawResult;

  const style = styles[result.verdict];
  const Icon = style.icon;
  const circumference = 2 * Math.PI * 52;
  const offset = circumference - (result.score / 100) * circumference;
  const details = result.details;
  const redirectCount = details.redirects.length;

  const evidenceTiles = [
    {
      icon: CalendarDays,
      label: pick(lang, "Âge du domaine", "عمر النطاق"),
      value: formatAge(details.domainAgeDays, lang),
      hint: details.registrar
        ? `${pick(lang, "Registrar :", "المسجّل:")} ${details.registrar}`
        : details.domainAgeSource === "archive"
          ? pick(lang, "Via archives web", "من أرشيف الويب")
          : undefined,
      tone:
        details.domainAgeDays !== undefined && details.domainAgeDays < 90
          ? "text-amber-700"
          : undefined,
    },
    {
      icon: Server,
      label: pick(lang, "Hébergement", "الاستضافة"),
      value: details.asn ?? details.ip ?? pick(lang, "Inconnu", "غير معروف"),
      hint: details.asnHolder ?? details.ipCountry,
    },
    {
      icon: Lock,
      label: pick(lang, "Certificat TLS", "شهادة TLS"),
      value: details.tlsOk
        ? pick(lang, "Valide", "سليمة")
        : details.tlsError
          ? pick(lang, "Invalide", "غير سليمة")
          : details.httpStatus !== undefined &&
              details.finalUrl?.startsWith("http:")
            ? pick(lang, "HTTP uniquement", "HTTP فقط")
            : pick(lang, "Inconnu", "غير معروفة"),
      hint: details.headerGrade
        ? `${pick(lang, "En-têtes :", "ترويسات الحماية:")} ${details.headerGrade}`
        : undefined,
      tone: details.tlsError ? "text-red-700" : undefined,
    },
    {
      icon: Activity,
      label: pick(lang, "Réponse HTTP", "الاستجابة"),
      value:
        details.httpStatus !== undefined
          ? `HTTP ${details.httpStatus}`
          : pick(lang, "Injoignable", "تعذّر الاتصال"),
      hint:
        redirectCount > 0
          ? pick(lang, `${redirectCount} redirection(s)`, `${redirectCount} تحويل`)
          : pick(lang, "Aucune redirection", "بلا تحويلات"),
      tone: details.httpStatus && details.httpStatus >= 400 ? "text-amber-700" : undefined,
    },
    {
      icon: Eye,
      label: pick(lang, "Cloaking", "التمويه (Cloaking)"),
      value: cloakingLabel(details.cloaking, lang),
      hint: details.cloakingDetail,
      tone: cloakingTone(details.cloaking),
    },
    {
      icon: Network,
      label: pick(lang, "Certificats publics", "سجل الشهادات"),
      value:
        details.certCount !== undefined
          ? pick(lang, `${details.certCount} cert.`, `${details.certCount} شهادة`)
          : pick(lang, "Indisponible", "غير متاح"),
      hint: details.certOldestAt
        ? `${pick(lang, "Plus ancien :", "الأقدم:")} ${formatCertificateDate(details.certOldestAt, lang)}`
        : undefined,
    },
  ];

  return (
    <section
      className={`mt-6 overflow-hidden rounded-3xl border bg-white shadow-sm ${style.panel}`}
      aria-live="polite"
    >
      <div className="p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold ring-1 ring-inset ${style.badge}`}
              >
                <Icon className="h-4 w-4" />
                {getVerdictLabel(result.verdict, lang)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
                <Fingerprint className="h-3.5 w-3.5" />
                {pick(lang, "Analyse en direct", "فحص حي")}
              </span>
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {pick(lang, style.bannerFr, style.bannerAr)}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-7 text-slate-600">
              {pick(lang, style.subFr, style.subAr)}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5" />
                <span dir="ltr" className="font-mono">
                  {result.domain}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {formatDate(result.checkedAt, lang)}
              </span>
              <span>{getConfidenceLabel(result.confidence, lang)}</span>
              {details.probeCount !== undefined && (
                <span>
                  {pick(
                    lang,
                    `${details.probeCount} requête(s) en direct`,
                    `${details.probeCount} استعلامًا حيًا`,
                  )}
                </span>
              )}
            </div>
          </div>

          <div className="relative mx-auto h-28 w-28 shrink-0 sm:mx-0">
            <svg viewBox="0 0 120 120" className="h-28 w-28 -rotate-90">
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="10"
              />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={style.ring}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-ink">{result.score}</span>
              <span className="text-[10px] font-medium text-slate-500">
                {pick(lang, "sur 100", "من 100")}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {evidenceTiles.map((tile) => (
            <EvidenceTile key={tile.label} {...tile} />
          ))}
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
              <AlertTriangle className={`h-4 w-4 ${style.accent}`} />
              {pick(lang, "Pourquoi ce verdict ?", "لماذا هذا الحكم؟")}
            </h3>

            {result.reasons.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {result.reasons.map((reason) => (
                  <ReasonItem key={reason.code} reason={reason} dot={style.dot} lang={lang} />
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {pick(
                  lang,
                  "Aucun signal de risque relevé dans les sources disponibles. Cela ne garantit pas l'absence de danger.",
                  "لم نجد إشارات خطر في الأدلة الحية المتاحة. هذا لا يعني ضمان الأمان.",
                )}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-1.5">
              {result.sources.map((source) => (
                <span
                  key={source.name}
                  title={source.detail}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset ${sourceTone(source)}`}
                >
                  {source.label}
                  <span className="opacity-60">· {sourceLabel(source, lang)}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
              <CheckCircle2 className="h-4 w-4 text-brand-600" />
              {pick(lang, "Que faire maintenant ?", "ماذا تفعل الآن؟")}
            </h3>
            <ol className="mt-3 space-y-3">
              {result.actions.map((action, index) => (
                <li key={action} className="flex gap-2.5 text-sm leading-6 text-slate-700">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                    {index + 1}
                  </span>
                  <span>{action}</span>
                </li>
              ))}
            </ol>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/learn/${result.lessonId}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
              >
                <BookOpen className="h-4 w-4" />
                {pick(lang, "Leçon recommandée", "تعلّم كيف تفحص رابطًا")}
              </Link>
              <button
                type="button"
                onClick={onShare}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Share2 className="h-4 w-4" />
                {pick(lang, "Partager l'alerte", "شارك التحذير")}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
              <Activity className="h-4 w-4 text-brand-600" />
              {pick(lang, "Répartition par catégorie", "توزيع الدرجة حسب الفئة")}
            </h3>
            <ul className="mt-3 space-y-2.5">
              {result.breakdown.map((category) => {
                const ratio = category.max > 0 ? category.points / category.max : 0;
                const tone =
                  category.key === "threat"
                    ? "bg-red-500"
                    : category.key === "identity"
                      ? "bg-orange-500"
                      : category.key === "infrastructure"
                        ? "bg-amber-500"
                        : category.key === "content"
                          ? "bg-rose-500"
                          : category.key === "transport"
                            ? "bg-sky-500"
                            : "bg-violet-500";

                return (
                  <li key={category.key}>
                    <div className="flex items-center justify-between gap-3 text-[11px]">
                      <span className="font-medium text-slate-600">
                        {getCategoryLabel(category.key, lang)}
                      </span>
                      <span className="font-mono text-slate-500">
                        {category.points}/{category.max}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${tone}`}
                        style={{ width: `${Math.min(100, ratio * 100)}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>

            {result.trust.reasons.length > 0 && (
              <div className="mt-4 rounded-xl bg-emerald-50/70 p-3 ring-1 ring-inset ring-emerald-100">
                <p className="text-[11px] font-bold text-emerald-800">
                  {pick(
                    lang,
                    `Signaux de confiance (${result.trust.points} pts)`,
                    `عوامل ثقة خفّضت النتيجة (${result.trust.points} نقطة)`,
                  )}
                </p>
                <ul className="mt-1.5 space-y-1 text-[11px] leading-5 text-emerald-900/80">
                  {result.trust.reasons.slice(0, 5).map((reason) => (
                    <li key={reason}>• {reason}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
              <FileWarning className="h-4 w-4 text-brand-600" />
              {pick(lang, "Éléments détectés sur la page", "ما الذي فحصناه؟")}
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
              <div>
                <dt className="text-slate-500">{pick(lang, "Formulaires", "النماذج")}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {details.forms}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{pick(lang, "Mots de passe", "كلمات المرور")}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {details.passwordForms}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{pick(lang, "Cartes bancaires", "بطاقات الدفع")}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {details.cardForms}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{pick(lang, "Codes OTP", "رموز التحقق")}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {details.otpForms}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{pick(lang, "Phrases de récupération", "عبارات الاسترداد")}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {details.seedForms}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{pick(lang, "Formulaires externes", "نماذج خارجية")}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {details.crossOriginForms}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{pick(lang, "Iframes cachées", "إطارات مخفية")}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {details.hiddenIframes}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{pick(lang, "Téléchargements", "ملفات تنزيل")}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800">
                  {details.downloadLinks}
                </dd>
              </div>
            </dl>

            {details.obfuscation.length > 0 && (
              <p className="mt-3 rounded-xl bg-amber-50 p-2.5 text-[11px] leading-5 text-amber-900 ring-1 ring-inset ring-amber-100">
                {pick(lang, "JavaScript obfusqué :", "جافاسكربت مشوّش:")}{" "}
                {details.obfuscation.join(", ")}
              </p>
            )}
          </div>
        </div>

        {result.notes.length > 0 && (
          <ul className="mt-5 space-y-2">
            {result.notes.map((note) => (
              <li key={note} className="flex gap-2 text-xs leading-6 text-slate-500">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        )}

        <details className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">
            {pick(lang, "Détails techniques", "تفاصيل تقنية")}
          </summary>

          <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">{pick(lang, "Domaine", "النطاق")}</dt>
              <dd dir="ltr" className="mt-1 font-mono text-slate-800">
                {result.domain}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Destination finale", "الوجهة النهائية")}</dt>
              <dd dir="ltr" className="mt-1 break-all font-mono text-slate-800">
                {details.finalUrl ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Empreinte SHA-256", "بصمة الرابط (SHA-256)")}</dt>
              <dd dir="ltr" className="mt-1 break-all font-mono text-slate-800">
                {result.urlHash.slice(0, 32)}…
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Horodatage", "الوقت")}</dt>
              <dd className="mt-1 text-slate-800">{formatDate(result.checkedAt, lang)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Adresse IP", "عنوان IP")}</dt>
              <dd dir="ltr" className="mt-1 font-mono text-slate-800">
                {details.ip ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "ASN / Hébergeur", "ASN / المزوّد")}</dt>
              <dd className="mt-1 text-slate-800">
                {[details.asn, details.asnHolder].filter(Boolean).join(" · ") || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Création du domaine", "تاريخ تسجيل النطاق")}</dt>
              <dd className="mt-1 text-slate-800">
                {details.domainCreatedAt
                  ? formatCertificateDate(details.domainCreatedAt, lang)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Expiration", "تاريخ الانتهاء")}</dt>
              <dd className="mt-1 text-slate-800">
                {details.domainExpiresAt
                  ? formatCertificateDate(details.domainExpiresAt, lang)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Première archive", "أول أرشفة")}</dt>
              <dd className="mt-1 text-slate-800">
                {details.archiveFirstSeen
                  ? formatCertificateDate(details.archiveFirstSeen, lang)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Serveurs DNS", "خوادم الأسماء")}</dt>
              <dd dir="ltr" className="mt-1 break-all font-mono text-slate-800">
                {details.nameservers.slice(0, 4).join(" · ") || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">DNSSEC / SPF / DMARC</dt>
              <dd className="mt-1 text-slate-800">
                {[
                  details.dnssec ? "DNSSEC" : undefined,
                  details.spf ? "SPF" : undefined,
                  details.dmarc ? "DMARC" : undefined,
                ]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Serveur / Stack", "الخادم / التقنية")}</dt>
              <dd dir="ltr" className="mt-1 font-mono text-slate-800">
                {[details.server, details.poweredBy].filter(Boolean).join(" · ") || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Titre de la page", "عنوان الصفحة")}</dt>
              <dd className="mt-1 text-slate-800">{details.title ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Entité revendiquée", "الجهة المعلنة")}</dt>
              <dd className="mt-1 text-slate-800">
                {details.claimedBrand ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Canonical</dt>
              <dd dir="ltr" className="mt-1 font-mono text-slate-800">
                {details.canonicalDomain ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">{pick(lang, "Durée de l'analyse", "مدة الفحص")}</dt>
              <dd className="mt-1 text-slate-800">
                {details.scanDurationMs !== undefined
                  ? `${(details.scanDurationMs / 1000).toFixed(1)} ${pick(lang, "s", "ثانية")}`
                  : "—"}
              </dd>
            </div>
          </dl>

          {redirectCount > 0 && (
            <div className="mt-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <Route className="h-3.5 w-3.5" />
                {pick(lang, "Chaîne de redirections", "سلسلة التحويلات")}
              </p>
              <ol className="mt-2 space-y-1.5">
                {details.redirects.map((hop, index) => (
                  <li
                    key={`${hop.from}-${index}`}
                    className="rounded-lg bg-slate-50 px-2.5 py-1.5 font-mono text-[10px] text-slate-600"
                    dir="ltr"
                  >
                    {hop.status} → {hop.to}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {details.securityHeaders.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-600">
                {pick(lang, "En-têtes de sécurité", "ترويسات الحماية")}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {details.securityHeaders.map((header) => (
                  <span
                    key={header.name}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${
                      header.present
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : "bg-slate-50 text-slate-500 ring-slate-200"
                    }`}
                  >
                    {header.present ? "✓" : "✕"} {header.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <p className="mt-4 text-xs leading-6 text-slate-500">{result.disclaimer}</p>
        </details>
      </div>
    </section>
  );
}
