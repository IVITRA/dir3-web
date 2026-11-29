"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clipboard,
  History,
  Link2,
  Loader2,
  QrCode,
  ScanLine,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Zap,
} from "lucide-react";
import type { ScanApiResponse, ScanResponse, Verdict } from "@/lib/scan/types";
import { getVerdictLabel } from "@/lib/scan/types";
import { extractSharedUrl } from "@/lib/scan/share";
import { triggerHaptic, vibrateForVerdict } from "@/lib/haptics";
import { VerdictCard } from "./verdict-card";
import { QrScanner } from "./qr-scanner";
import { ImageScan } from "./image-scan";
import { useLanguage } from "@/components/language-provider";
import { pick, type Lang } from "@/lib/i18n";

const HISTORY_KEY = "dir3_scan_history_v1";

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

export function ScanClient({
  initialUrl = "",
  shareMissed = false,
  initialOpenQr = false,
}: {
  initialUrl?: string;
  shareMissed?: boolean;
  initialOpenQr?: boolean;
}) {
  const { lang } = useLanguage();
  const router = useRouter();
  const [url, setUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResponse | null>(null);
  const [scannedUrl, setScannedUrl] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showQr, setShowQr] = useState(initialOpenQr);
  const [copied, setCopied] = useState(false);
  const autoScanned = useRef<string | null>(null);
  const langRescan = useRef<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHistory(loadHistory());
  }, []);

  useEffect(() => {
    // ننظّف نص المشاركة والرابط من شريط العنوان بعد قراءتهما،
    // حتى لا يبقى محتوى الرسالة في سجل المتصفح أو في رابط قابل للمشاركة.
    // نستخدم router.replace حتى يبقى عنوان Next نظيفًا أيضًا بعد تبديل اللغة.
    if (!initialUrl && !shareMissed && !initialOpenQr) return;

    const current = new URL(window.location.href);
    if (!current.search) return;

    router.replace(`${current.pathname}${current.hash}`, { scroll: false });
  }, [initialUrl, shareMissed, initialOpenQr, router]);

  const persistHistory = (next: HistoryItem[]) => {
    setHistory(next);
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // localStorage disabled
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
      setError(pick(lang, "Collez ou saisissez un lien d'abord.", "أدخل رابطًا أولًا."));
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
        body: JSON.stringify({ url: value, lang }),
      });

      const data = (await response.json()) as ScanApiResponse;

      if (!response.ok || "error" in data) {
        setError(
          "message" in data && data.message
            ? data.message
            : pick(
                lang,
                "Impossible de terminer l'analyse. Réessayez.",
                "تعذّر الفحص. حاول مرة أخرى.",
              ),
        );
        return;
      }

      setResult(data);
      setScannedUrl(value);
      saveHistory(data);
      vibrateForVerdict(data.verdict);
    } catch {
      setError(
        pick(
          lang,
          "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
          "تعذّر الاتصال بالخادم. تحقق من الشبكة وحاول مرة أخرى.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialUrl || autoScanned.current === initialUrl) return;
    autoScanned.current = initialUrl;
    void runScan(initialUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrl]);

  // نتيجة الفحص تصل مترجمة من الخادم، لذلك بعد تبديل اللغة نعيد الفحص
  // باللغة الجديدة بدل عرض نص بلغة سابقة.
  useEffect(() => {
    if (!result || loading || !scannedUrl) return;
    if (result.lang === lang) return;

    const key = `${lang}:${scannedUrl}`;
    if (langRescan.current === key) return;
    langRescan.current = key;
    void runScan(scannedUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, result, loading, scannedUrl]);

  const pasteAndScan = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const trimmed = text.trim();
      if (!trimmed) {
        setError(pick(lang, "Le presse-papiers est vide.", "الحافظة فارغة."));
        return;
      }
      const extracted = extractSharedUrl({ text: trimmed }) ?? trimmed;
      triggerHaptic(20);
      setUrl(extracted);
      setError(null);
      void runScan(extracted);
    } catch {
      setError(
        pick(
          lang,
          "Impossible de lire le presse-papiers. Collez le lien manuellement.",
          "لم نتمكن من قراءة الحافظة. الصق الرابط يدويًا.",
        ),
      );
    }
  };

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        setUrl(text.trim());
        setError(null);
      } else {
        setError(pick(lang, "Le presse-papiers est vide.", "الحافظة فارغة."));
      }
    } catch {
      setError(
        pick(
          lang,
          "Impossible de lire le presse-papiers. Collez le lien manuellement.",
          "لم نتمكن من قراءة الحافظة. الصق الرابط يدويًا.",
        ),
      );
    }
  };

  const shareResult = async () => {
    if (!result) return;

    const text = pick(
      lang,
      `Bouclier : ${getVerdictLabel(result.verdict, "fr")} — ${result.domain}. Vérifiez tout lien avant de l'ouvrir.`,
      `دِرع: ${getVerdictLabel(result.verdict, "ar")} — ${result.domain}. افحص أي رابط قبل فتحه.`,
    );

    try {
      if (navigator.share) {
        await navigator.share({
          title: pick(lang, "Bouclier", "دِرع"),
          text,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(`${text}\n${window.location.href}`);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // share cancelled
    }
  };

  return (
    <>
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        {shareMissed && (
          <div className="mb-5 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-bold">
                {pick(
                  lang,
                  "Aucun lien détecté dans le partage",
                  "لم نعثر على رابط في المحتوى المشارك",
                )}
              </p>
              <p className="mt-1 leading-6">
                {pick(
                  lang,
                  "Le texte partagé ne contenait pas de lien. Collez-le ci-dessous pour l'analyser.",
                  "النص المشارك لا يحتوي على رابط. الصقه في الحقل أدناه لفحصه.",
                )}
              </p>
            </div>
          </div>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void runScan();
          }}
        >
          <label htmlFor="url" className="flex items-center gap-2 text-sm font-bold text-ink">
            <Link2 className="h-4 w-4 text-brand-600" />
            {pick(lang, "Lien à vérifier", "الرابط المشبوه")}
          </label>
          <p id="url-help" className="mt-1 text-xs leading-6 text-slate-500">
            {pick(
              lang,
              "Collez le lien tel que reçu. Ne l'ouvrez pas avant l'analyse.",
              "الصق الرابط كما وصل إليك. لا تفتحه قبل الفحص.",
            )}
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
                autoFocus={shareMissed}
                aria-describedby="url-help"
                placeholder="https://example.com"
                className="h-14 w-full rounded-2xl border border-slate-300 bg-slate-50 pe-4 ps-11 text-left font-mono text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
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
                  {pick(lang, "Analyse en cours...", "جاري الفحص...")}
                </>
              ) : (
                <>
                  <ScanLine className="h-4 w-4" />
                  {pick(lang, "Analyser le lien", "افحص الرابط")}
                </>
              )}
            </button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void pasteAndScan()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-800 transition hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Zap className="h-4 w-4 text-brand-600" />
            {pick(lang, "Coller et analyser", "لصق وفحص فوري")}
          </button>
          <ImageScan
            onUrl={(value) => {
              setUrl(value);
              void runScan(value);
            }}
            onError={setError}
          />
          <button
            type="button"
            onClick={() => setShowQr(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <QrCode className="h-4 w-4" />
            {pick(lang, "Scanner QR", "مسح QR")}
          </button>
          <button
            type="button"
            onClick={() => void pasteFromClipboard()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Clipboard className="h-4 w-4" />
            {pick(lang, "Coller", "لصق")}
          </button>
        </div>

        <p className="mt-3 text-[11px] leading-6 text-slate-500">
          {pick(
            lang,
            "Astuce : installez Bouclier, puis partagez un lien depuis WhatsApp, Telegram ou SMS pour l'analyser en un geste.",
            "نصيحة: ثبّت دِرع، ثم شارك رابطًا من واتساب أو تيليجرام أو الرسائل لفحصه بضغطة واحدة.",
          )}
        </p>

        <p className="mt-4 flex items-start gap-2 text-[11px] leading-6 text-slate-500">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
          {pick(
            lang,
            "Bouclier inspecte le site depuis son serveur isolé (DNS, registre, certificats, contenu et sources publiques). Aucune URL complète n'est enregistrée ; n'analysez pas de liens contenant des jetons privés.",
            "نفتح الموقع حيًا من خادم دِرع ونفحص DNS والسجل والشهادات والمحتوى ومصادر تهديد عامة. لا نحفظ الرابط كاملًا، ولا تفحص روابط تحتوي رموز دخول أو بيانات شخصية.",
          )}
        </p>
      </section>

      {loading && (
        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
            <div>
              <p className="text-sm font-bold text-ink">
                {pick(lang, "Inspection du site en direct...", "نفحص الموقع حيًا الآن...")}
              </p>
              <p className="text-xs text-slate-500">
                {pick(
                  lang,
                  "Cela peut prendre quelques secondes selon la réponse du serveur distant.",
                  "قد يستغرق بضع ثوانٍ حسب استجابة الموقع.",
                )}
              </p>
            </div>
          </div>
          <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
              {pick(
                lang,
                "Interrogation DNS, registre RDAP et certificats",
                "نستعلم DNS وسجل النطاق والشهادات",
              )}
            </li>
            <li className="flex items-center gap-2 text-slate-400">
              <span className="h-4 w-4 rounded-full border border-slate-300" />
              {pick(
                lang,
                "Inspection de la page, des formulaires et des redirections",
                "نفتح الصفحة ونحلل النماذج والتحويلات",
              )}
            </li>
            <li className="flex items-center gap-2 text-slate-400">
              <span className="h-4 w-4 rounded-full border border-slate-300" />
              {pick(
                lang,
                "Comparaison visiteur standard / robot d'indexation",
                "نقارن محتوى الزائر العادي بزاحف Googlebot",
              )}
            </li>
            <li className="flex items-center gap-2 text-slate-400">
              <span className="h-4 w-4 rounded-full border border-slate-300" />
              {pick(
                lang,
                "Agrégation des preuves et calcul du score",
                "نجمع الأدلة ونحسب الدرجة",
              )}
            </li>
          </ul>
        </section>
      )}

      {error && !loading && (
        <div className="mt-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">
              {pick(lang, "Analyse interrompue", "تعذّر إكمال الفحص")}
            </p>
            <p className="mt-1 leading-6">{error}</p>
          </div>
        </div>
      )}

      {result && !loading && (
        <>
          <VerdictCard
            result={result}
            url={scannedUrl}
            onShare={() => void shareResult()}
          />
          {copied && (
            <p className="mt-2 text-center text-xs font-medium text-emerald-700">
              {pick(lang, "Alerte copiée.", "تم نسخ التحذير.")}
            </p>
          )}
        </>
      )}

      {history.length > 0 && (
        <section className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <History className="h-4 w-4 text-brand-600" />
              {pick(lang, "Analyses récentes", "آخر الفحوصات")}
            </h2>
            <button
              type="button"
              onClick={() => {
                persistHistory([]);
                setResult(null);
                setScannedUrl("");
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {pick(lang, "Effacer l'historique", "مسح السجل")}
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
                    {formatDate(item.checkedAt, lang)}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${historyTone[item.verdict]}`}
                >
                  {getVerdictLabel(item.verdict, lang)} · {item.score}
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-2 text-[11px] leading-6 text-slate-500">
            {pick(
              lang,
              "Seuls le domaine et le résultat sont conservés localement sur votre appareil.",
              "نحفظ النطاق والنتيجة فقط في متصفحك، وليس الرابط كاملًا.",
            )}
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
        {pick(lang, "Une question sur un résultat ?", "هل لديك سؤال عن النتيجة؟")}{" "}
        <Link href="/about#feedback" className="font-semibold text-brand-700 hover:underline">
          {pick(lang, "En savoir plus", "أرسل ملاحظة")}
        </Link>
      </p>
    </>
  );
}
