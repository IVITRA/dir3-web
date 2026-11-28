import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Globe,
  HelpCircle,
  Info,
  Share2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { ScanResponse, ScanSource } from "@/lib/scan/types";
import { confidenceLabels, verdictLabels } from "@/lib/scan/types";

const styles = {
  high_risk: {
    badge: "bg-red-100 text-red-700 ring-red-200",
    panel: "border-red-200 bg-red-50/70",
    accent: "text-red-700",
    dot: "bg-red-600",
    ring: "#dc2626",
    icon: ShieldAlert,
    banner: "لا تفتح هذا الرابط.",
    sub: "الرابط يحمل إشارات خطر واضحة. لا تدخل بياناتك، وإذا فعلت فابدأ بتأمين حسابك.",
  },
  suspicious: {
    badge: "bg-amber-100 text-amber-800 ring-amber-200",
    panel: "border-amber-200 bg-amber-50/70",
    accent: "text-amber-800",
    dot: "bg-amber-600",
    ring: "#d97706",
    icon: AlertTriangle,
    banner: "توقّف قبل فتح الرابط.",
    sub: "هناك إشارات تستدعي الحذر. تحقق من الجهة عبر قناتها الرسمية قبل أي خطوة.",
  },
  no_indicators: {
    badge: "bg-emerald-100 text-emerald-700 ring-emerald-200",
    panel: "border-emerald-200 bg-emerald-50/70",
    accent: "text-emerald-700",
    dot: "bg-emerald-600",
    ring: "#059669",
    icon: ShieldCheck,
    banner: "لم نجد مؤشرات خطر.",
    sub: "هذا لا يعني أن الرابط آمن 100%. تأكد أن النطاق رسمي، ولا تدخل بياناتك إلا إذا كنت متأكدًا.",
  },
  unknown: {
    badge: "bg-slate-100 text-slate-700 ring-slate-200",
    panel: "border-slate-200 bg-slate-50",
    accent: "text-slate-700",
    dot: "bg-slate-500",
    ring: "#64748b",
    icon: HelpCircle,
    banner: "تعذّر التحقق بالكامل.",
    sub: "لم نتمكن من استشارة مصادر كافية. لا تعتمد على النتيجة وحدها، وتعامل مع الرابط بحذر.",
  },
} as const;

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("ar-SA", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function sourceTone(source: ScanSource) {
  if (source.name === "official_domains") {
    return source.status === "hit"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
      : "bg-slate-50 text-slate-600 ring-slate-200";
  }

  if (source.status === "hit") {
    return source.name === "heuristics"
      ? "bg-amber-50 text-amber-800 ring-amber-200"
      : "bg-red-50 text-red-700 ring-red-200";
  }

  if (source.status === "clean") {
    return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  }

  if (source.status === "error") {
    return "bg-amber-50 text-amber-800 ring-amber-200";
  }

  return "bg-slate-50 text-slate-500 ring-slate-200";
}

function sourceLabel(source: ScanSource) {
  if (source.name === "official_domains") {
    return source.status === "hit" ? "مطابق" : "غير مطابق";
  }

  if (source.status === "hit") return "إشارة";
  if (source.status === "clean") return "لا إشارة";
  if (source.status === "error") return "تعذّر";
  return "غير مفعّل";
}

interface VerdictCardProps {
  result: ScanResponse;
  onShare: () => void;
}

export function VerdictCard({ result, onShare }: VerdictCardProps) {
  const style = styles[result.verdict];
  const Icon = style.icon;
  const circumference = 2 * Math.PI * 52;
  const offset = circumference - (result.score / 100) * circumference;

  return (
    <section
      className={`mt-6 overflow-hidden rounded-3xl border bg-white shadow-sm ${style.panel}`}
      aria-live="polite"
    >
      <div className="p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-bold ring-1 ring-inset ${style.badge}`}
            >
              <Icon className="h-4 w-4" />
              {verdictLabels[result.verdict]}
            </span>

            <h2 className="mt-3 text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {style.banner}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-7 text-slate-600">
              {style.sub}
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
                {formatDate(result.checkedAt)}
              </span>
              <span>{confidenceLabels[result.confidence]}</span>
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
              <span className="text-[10px] font-medium text-slate-500">من 100</span>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
              <AlertTriangle className={`h-4 w-4 ${style.accent}`} />
              لماذا هذا الحكم؟
            </h3>

            {result.reasons.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {result.reasons.map((reason) => (
                  <li
                    key={reason.code}
                    className="flex gap-2.5 text-sm leading-6 text-slate-700"
                  >
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
                    <span>{reason.text}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm leading-6 text-slate-600">
                لم نجد إشارات خطر في المصادر المتاحة. هذا لا يعني ضمان الأمان.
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
                  <span className="opacity-60">· {sourceLabel(source)}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
              <CheckCircle2 className="h-4 w-4 text-brand-600" />
              ماذا تفعل الآن؟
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
                تعلّم كيف تفحص رابطًا
              </Link>
              <button
                type="button"
                onClick={onShare}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Share2 className="h-4 w-4" />
                شارك التحذير
              </button>
            </div>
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
            تفاصيل تقنية
          </summary>
          <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-slate-500">النطاق</dt>
              <dd dir="ltr" className="mt-1 font-mono text-slate-800">
                {result.domain}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">بصمة الرابط (SHA-256)</dt>
              <dd dir="ltr" className="mt-1 break-all font-mono text-slate-800">
                {result.urlHash.slice(0, 32)}…
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">الوقت</dt>
              <dd className="mt-1 text-slate-800">{formatDate(result.checkedAt)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">النطاق الرسمي؟</dt>
              <dd className="mt-1 text-slate-800">
                {result.officialDomain ? "مطابق للدليل" : "غير مطابق للدليل"}
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs leading-6 text-slate-500">{result.disclaimer}</p>
        </details>
      </div>
    </section>
  );
}
