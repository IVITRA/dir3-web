"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Clipboard,
  History,
  Link2,
  Loader2,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import type { ScanApiResponse, ScanResponse, Verdict } from "@/lib/scan/types";
import { verdictLabels } from "@/lib/scan/types";
import { VerdictCard } from "./verdict-card";
import { QrScanner } from "./qr-scanner";

const HISTORY_KEY = "dir3_scan_history_v1";
const SUSPICIOUS_EXAMPLE = "https://stc.com.sa.verify-login.xyz/account";
const OFFICIAL_EXAMPLE = "https://www.stc.com.sa";

interface HistoryItem {
  id: string;
  domain: string;
  verdict: Verdict;
  score: number;
  checkedAt: string;
}

const historyTone: Record<Verdict, string> = {
  high_risk: "bg-red-50 text-red-700 ring-red-200",
  suspicious: "bg-amber-50 text-amber-800 ring-amber-200",
  no_indicators: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  unknown: "bg-slate-50 text-slate-600 ring-slate-200",
};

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

function loadHistory(): HistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is HistoryItem => {
        if (!item || typeof item !== "object") return false;
        const candidate = item as Partial<HistoryItem>;
        return (
          typeof candidate.id === "string" &&
          typeof candidate.domain === "string" &&
          typeof candidate.score === "number" &&
          typeof candidate.checkedAt === "string" &&
          typeof candidate.verdict === "string"
        );
      })
      .slice(0, 10);
  } catch {
    return [];
  }
}

export function ScanClient({ initialUrl = "" }: { initialUrl?: string }) {
  const [url, setUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResponse | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);
  const autoScanned = useRef(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHistory(loadHistory());
  }, []);

  const persistHistory = (next: HistoryItem[]) => {
    setHistory(next);
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // التخزين المحلي قد يكون معطّلًا
    }
  };

  const saveHistory = (scan: ScanResponse) => {
    const item: HistoryItem = {
      id: scan.urlHash,
      domain: scan.domain,
      verdict: scan.verdict,
      score: scan.score,
      checkedAt: scan.checkedAt,
    };

    const next = [
      item,
      ...history.filter((entry) => entry.id !== item.id),
    ].slice(0, 10);
    persistHistory(next);
  };

  const runScan = async (input?: string) => {
    const value = (input ?? url).trim();

    if (!value) {
      setError("أدخل رابطًا أولًا.");
      return;
    }

    setUrl(value);
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value }),
      });

      const data = (await response.json()) as ScanApiResponse;

      if (!response.ok || "error" in data) {
        setError(
          "message" in data && data.message
            ? data.message
            : "تعذّر الفحص. حاول مرة أخرى.",
        );
        return;
      }

      setResult(data);
      saveHistory(data);
    } catch {
      setError("تعذّر الاتصال بالخادم. تحقق من الشبكة وحاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialUrl || autoScanned.current) return;
    autoScanned.current = true;
    void runScan(initialUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrl]);

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        setUrl(text.trim());
        setError(null);
      } else {
        setError("الحافظة فارغة.");
      }
    } catch {
      setError("لم نتمكن من قراءة الحافظة. الصق الرابط يدويًا.");
    }
  };

  const shareResult = async () => {
    if (!result) return;

    const text = `دِرع: ${verdictLabels[result.verdict]} — ${result.domain}. افحص أي رابط قبل فتحه.`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "دِرع",
          text,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(`${text}\n${window.location.href}`);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // أغلق المستخدم نافذة المشاركة
    }
  };

  return (
    <>
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void runScan();
          }}
        >
          <label htmlFor="url" className="flex items-center gap-2 text-sm font-bold text-ink">
            <Link2 className="h-4 w-4 text-brand-600" />
            الرابط المشبوه
          </label>
          <p id="url-help" className="mt-1 text-xs leading-6 text-slate-500">
            الصق الرابط كما وصل إليك. لا تفتحه قبل الفحص.
          </p>

          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="url"
                name="url"
                type="text"
                dir="ltr"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                aria-describedby="url-help"
                placeholder="https://example.com"
                className="h-14 w-full rounded-2xl border border-slate-300 bg-slate-50 pe-11 ps-4 text-left font-mono text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 text-sm font-bold text-white shadow-sm shadow-brand-900/10 transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  جاري الفحص...
                </>
              ) : (
                <>
                  <ScanLine className="h-4 w-4" />
                  افحص الرابط
                </>
              )}
            </button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowQr(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <QrCode className="h-4 w-4" />
            مسح QR
          </button>
          <button
            type="button"
            onClick={() => void pasteFromClipboard()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Clipboard className="h-4 w-4" />
            لصق
          </button>
          <span className="mx-1 hidden h-4 w-px bg-slate-200 sm:block" />
          <button
            type="button"
            onClick={() => {
              setUrl(SUSPICIOUS_EXAMPLE);
              void runScan(SUSPICIOUS_EXAMPLE);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
          >
            <Sparkles className="h-4 w-4" />
            جرّب رابطًا مشبوهًا
          </button>
          <button
            type="button"
            onClick={() => {
              setUrl(OFFICIAL_EXAMPLE);
              void runScan(OFFICIAL_EXAMPLE);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
          >
            <ShieldCheck className="h-4 w-4" />
            جرّب رابطًا رسميًا
          </button>
        </div>

        <p className="mt-4 flex items-start gap-2 text-[11px] leading-6 text-slate-500">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
          نفتح الموقع حيًا من خادم دِرع ونفحص DNS والسجل والشهادات والمحتوى
          ومصادر تهديد عامة. لا نحفظ الرابط كاملًا، ولا تفحص روابط تحتوي رموز
          دخول أو بيانات شخصية.
        </p>
      </section>

      {loading && (
        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
            <div>
              <p className="text-sm font-bold text-ink">نفحص الموقع حيًا الآن...</p>
              <p className="text-xs text-slate-500">
                قد يستغرق حتى 15 ثانية حسب استجابة الموقع.
              </p>
            </div>
          </div>
          <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
              نستعلم DNS ونسجل النطاق والشهادات
            </li>
            <li className="flex items-center gap-2 text-slate-400">
              <span className="h-4 w-4 rounded-full border border-slate-300" />
              نفتح الصفحة ونحلل النماذج والتحويلات
            </li>
            <li className="flex items-center gap-2 text-slate-400">
              <span className="h-4 w-4 rounded-full border border-slate-300" />
              نقارن محتوى الزائر العادي بزاحف Googlebot
            </li>
            <li className="flex items-center gap-2 text-slate-400">
              <span className="h-4 w-4 rounded-full border border-slate-300" />
              نجمع الأدلة ونحسب الدرجة
            </li>
          </ul>
        </section>
      )}

      {error && !loading && (
        <div className="mt-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">تعذّر إكمال الفحص</p>
            <p className="mt-1 leading-6">{error}</p>
          </div>
        </div>
      )}

      {result && !loading && (
        <>
          <VerdictCard result={result} onShare={() => void shareResult()} />
          {copied && (
            <p className="mt-2 text-center text-xs font-medium text-emerald-700">
              تم نسخ التحذير.
            </p>
          )}
        </>
      )}

      {history.length > 0 && (
        <section className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <History className="h-4 w-4 text-brand-600" />
              آخر الفحوصات
            </h2>
            <button
              type="button"
              onClick={() => {
                persistHistory([]);
                setResult(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              مسح السجل
            </button>
          </div>

          <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {history.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p
                    dir="ltr"
                    className="truncate text-left font-mono text-xs text-slate-700"
                  >
                    {item.domain}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {formatDate(item.checkedAt)}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${historyTone[item.verdict]}`}
                >
                  {verdictLabels[item.verdict]} · {item.score}
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-2 text-[11px] leading-6 text-slate-500">
            نحفظ النطاق والنتيجة فقط، وليس الرابط كاملًا. يمكنك مسح السجل في أي وقت.
          </p>
        </section>
      )}

      {showQr && (
        <QrScanner
          onClose={() => setShowQr(false)}
          onDecoded={(value) => {
            setUrl(value);
            void runScan(value);
          }}
        />
      )}

      <p className="mt-8 text-center text-xs text-slate-500">
        هل لديك سؤال عن النتيجة؟{" "}
        <Link href="/about#feedback" className="font-semibold text-brand-700 hover:underline">
          أرسل ملاحظة
        </Link>
      </p>
    </>
  );
}
