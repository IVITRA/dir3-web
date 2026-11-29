"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Eye,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Sparkles,
  Square,
  VolumeX,
  X,
} from "lucide-react";
import type { GuardAlert } from "@/lib/guard/types";
import { useLanguage } from "@/components/language-provider";
import { pick, type Lang } from "@/lib/i18n";

interface AlertOverlayProps {
  alert: GuardAlert;
  onStop: () => void;
  onDismiss: () => void;
  onMute: () => void;
}

function formatTime(value: number, lang: Lang) {
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-SA" : "fr-FR", {
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

export function AlertOverlay({
  alert,
  onStop,
  onDismiss,
  onMute,
}: AlertOverlayProps) {
  const { lang } = useLanguage();
  const stopRef = useRef<HTMLButtonElement>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    stopRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [alert.id]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (zoomed) {
        setZoomed(false);
      } else {
        onDismiss();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onDismiss, zoomed]);

  const isLocal = alert.source === "local";
  const isHighRisk = alert.risk === "high";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#140406]/90 p-3 text-white backdrop-blur-md sm:p-5"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="guard-alert-title"
      aria-describedby="guard-alert-sentence"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(239,68,68,0.28),transparent_60%)]"
        aria-hidden="true"
      />

      <div className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-red-400/35 bg-gradient-to-b from-[#88131a] via-[#680e14] to-[#42080d] shadow-[0_28px_90px_-15px_rgba(0,0,0,0.8)] ring-1 ring-inset ring-white/10 sm:max-h-[calc(100dvh-2.5rem)]">
        {/* Top bar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/25 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-red-500/20 px-2.5 py-1 text-xs font-bold text-red-100 ring-1 ring-inset ring-red-300/30">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-300 opacity-80" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-200" />
              </span>
              {pick(lang, "Alerte en direct", "تنبيه مباشر")} · {formatTime(alert.at, lang)}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-red-50 ring-1 ring-inset ring-white/10">
              {isLocal ? (
                <>
                  <Cpu className="h-3.5 w-3.5 text-amber-300" />
                  {pick(lang, "Analyse locale de secours", "فحص محلي احتياطي")}
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  {pick(
                    lang,
                    `Gemini · confiance ${alert.confidence}%`,
                    `Gemini · ثقة ${alert.confidence}%`,
                  )}
                </>
              )}
            </span>

            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${
                isHighRisk
                  ? "bg-red-500/30 text-white ring-red-300/40"
                  : "bg-amber-400/20 text-amber-100 ring-amber-300/35"
              }`}
            >
              {isHighRisk
                ? pick(lang, "Risque élevé", "خطورة مرتفعة")
                : pick(lang, "Risque moyen", "خطورة متوسطة")}
            </span>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/5 text-red-100 transition hover:bg-white/15 hover:text-white"
            aria-label={pick(lang, "Fermer temporairement l'alerte", "إغلاق التنبيه مؤقتًا")}
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Body — fits cleanly without visible scrollbars */}
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
          {zoomed ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-bold text-red-100">
                  <Eye className="h-4 w-4 text-amber-300" />
                  {pick(lang, "Aperçu agrandi de la capture", "معاينة مكبّرة للقطة المرصودة")}
                </p>
                <button
                  type="button"
                  onClick={() => setZoomed(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/25"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                  {pick(lang, "Retour aux détails", "العودة للتفاصيل")}
                </button>
              </div>
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-black/50 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={alert.image}
                  alt={pick(lang, "Capture ayant déclenché l'alerte", "لقطة الشاشة التي أثارت التنبيه")}
                  className="max-h-[55dvh] w-full rounded-xl object-contain"
                />
              </div>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-5">
              {/* Primary Warning + Explanation Column */}
              <div className="flex flex-col gap-3.5">
                <div className="flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-red-400/30 to-red-600/20 shadow-inner ring-1 ring-inset ring-white/25">
                    <AlertTriangle className="h-6 w-6 text-amber-200" />
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="guard-alert-title"
                      className="text-xl font-bold leading-tight text-white sm:text-2xl"
                    >
                      {pick(
                        lang,
                        "Stop ! Risque d'arnaque détecté",
                        "توقف! رصدنا احتمال احتيال",
                      )}
                    </h2>
                    <p className="mt-1 text-xs leading-6 text-red-100/90 sm:text-sm">
                      {isLocal
                        ? pick(
                            lang,
                            "Signaux locaux forts détectés alors que la vérification cloud est indisponible.",
                            "رصد الفحص المحلي إشارات خطورة قوية أثناء تعذّر التحقق السحابي.",
                          )
                        : pick(
                            lang,
                            "L'analyse Gemini a relevé un contexte suspect sur cet écran.",
                            "تحليل Gemini رصد سياقًا يستدعي الحذر في هذه الشاشة.",
                          )}
                    </p>
                  </div>
                </div>

                {alert.sentence && (
                  <div className="rounded-2xl border border-amber-300/25 border-s-4 border-s-amber-300 bg-black/25 px-4 py-3">
                    <p className="text-[11px] font-bold tracking-wide text-amber-200">
                      {pick(
                        lang,
                        "Élément ou phrase ayant déclenché l'alerte",
                        "الجملة أو الدليل الذي أثار التنبيه",
                      )}
                    </p>
                    <p
                      id="guard-alert-sentence"
                      dir="auto"
                      className="mt-1.5 text-base font-bold leading-7 text-white sm:text-lg"
                    >
                      « {alert.sentence} »
                    </p>
                  </div>
                )}

                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                  {alert.reason && (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold text-red-200">
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-300" />
                        {pick(lang, "Pourquoi cette alerte ?", "لماذا نحذّرك؟")}
                      </p>
                      <p className="mt-1 text-xs leading-6 text-red-50 sm:text-sm">
                        {alert.reason}
                      </p>
                    </div>
                  )}

                  {alert.action && (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                        {pick(lang, "Que faire maintenant ?", "ماذا تفعل الآن؟")}
                      </p>
                      <p className="mt-1 text-xs leading-6 text-red-50 sm:text-sm">
                        {alert.action}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Screenshot Evidence Column */}
              <div className="flex flex-col gap-2.5">
                <div className="group relative overflow-hidden rounded-2xl border border-white/15 bg-black/40 p-2 shadow-inner">
                  <div className="mb-1.5 flex items-center justify-between px-1">
                    <span className="text-[10px] font-semibold text-red-100/80">
                      {pick(lang, "Capture détectée", "اللقطة المرصودة")}
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoomed(true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white transition hover:bg-white/20"
                    >
                      <Maximize2 className="h-3 w-3" />
                      {pick(lang, "Agrandir", "تكبير")}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setZoomed(true)}
                    className="block w-full overflow-hidden rounded-xl bg-black/50 focus-visible:outline-2 focus-visible:outline-white"
                    aria-label={pick(lang, "Agrandir la capture d'écran", "تكبير لقطة الشاشة")}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={alert.image}
                      alt={pick(lang, "Capture ayant déclenché l'alerte", "لقطة الشاشة التي أثارت التنبيه")}
                      className="aspect-video max-h-[26dvh] w-full object-contain transition duration-200 group-hover:scale-[1.01] lg:max-h-[34dvh]"
                    />
                  </button>
                </div>

                <p className="rounded-xl bg-black/20 px-3 py-2 text-center text-[11px] leading-5 text-red-100/75">
                  {pick(
                    lang,
                    "La capture reste uniquement en mémoire vive et n'est pas enregistrée.",
                    "تبقى اللقطة في ذاكرة المتصفح فقط، ولا تُحفظ على خوادم دِرع.",
                  )}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Fixed Action Footer */}
        <footer className="shrink-0 border-t border-white/10 bg-black/30 px-4 py-3.5 sm:px-6">
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              ref={stopRef}
              type="button"
              onClick={onStop}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-red-900 shadow-lg shadow-black/25 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Square className="h-4 w-4 fill-current" />
              {pick(lang, "Arrêter le partage", "أوقف المشاركة الآن")}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/5 px-4 py-3 text-sm font-bold text-white transition hover:bg-white/15"
            >
              {pick(lang, "Continuer la surveillance", "متابعة المراقبة")}
            </button>
            <button
              type="button"
              onClick={onMute}
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-red-100 transition hover:bg-white/10 hover:text-white"
            >
              <VolumeX className="h-4 w-4" />
              {pick(lang, "Muet 5 min", "كتم 5 دقائق")}
            </button>
          </div>

          <p className="mt-2 text-center text-[10px] leading-5 text-red-200/75">
            {pick(
              lang,
              "Alerte d'assistance et non jugement définitif. Ne saisissez aucune donnée et vérifiez l'organisme via son site officiel.",
              "تنبيه مساعد وليس حكمًا نهائيًا. لا تدخل بياناتك، وتحقق من الجهة عبر تطبيقها أو موقعها الرسمي الذي تكتبه بنفسك.",
            )}
          </p>
        </footer>
      </div>
    </div>
  );
}
