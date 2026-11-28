"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, ShieldAlert, Square, VolumeX, X } from "lucide-react";
import type { GuardAlert } from "@/lib/guard/types";

interface AlertOverlayProps {
  alert: GuardAlert;
  onStop: () => void;
  onDismiss: () => void;
  onMute: () => void;
}

function formatTime(value: number) {
  try {
    return new Intl.DateTimeFormat("ar-SA", {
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
  const stopRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    stopRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [alert.id, onDismiss]);

  const isLocal = alert.source === "local";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-red-950/95 p-3 text-white backdrop-blur-sm sm:p-6"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="guard-alert-title"
      aria-describedby="guard-alert-sentence"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(248,113,113,0.28),transparent_55%)]" />

      <div className="relative my-auto w-full max-w-3xl overflow-hidden rounded-3xl border-2 border-red-400/80 bg-gradient-to-b from-red-800 to-red-900 shadow-2xl shadow-black/40">
        <div className="flex items-center justify-between gap-3 border-b border-red-400/30 bg-red-950/40 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-300 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-red-200" />
            </span>
            <span className="text-xs font-bold tracking-wide text-red-100">
              تنبيه مباشر · {formatTime(alert.at)}
            </span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="grid h-9 w-9 place-items-center rounded-full text-red-100 transition hover:bg-white/10 hover:text-white"
            aria-label="إغلاق التنبيه مؤقتًا"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[calc(100vh-6rem)] overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          <div className="flex items-start gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-inset ring-white/25">
              <AlertTriangle className="h-7 w-7 text-red-100" />
            </span>
            <div>
              <h2 id="guard-alert-title" className="text-2xl font-bold leading-tight sm:text-3xl">
                توقف! احتمال احتيال
              </h2>
              <p className="mt-1 text-sm leading-6 text-red-100/90">
                {isLocal
                  ? "إشارات محلية قوية، وتعذّر التحقق السحابي الآن."
                  : "Gemini رأى سياقًا يستدعي الحذر في هذه اللقطة."}
              </p>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-red-300/30 bg-black/30">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={alert.image}
              alt="لقطة الشاشة التي أثارت التنبيه"
              className="max-h-[30vh] w-full object-contain"
            />
          </div>

          {alert.sentence && (
            <div className="mt-4 rounded-2xl border border-red-300/30 bg-red-950/50 p-4">
              <p className="text-[11px] font-bold tracking-wide text-red-200">
                الجملة أو الدليل الذي أثار التنبيه
              </p>
              <p
                id="guard-alert-sentence"
                className="mt-2 text-lg font-bold leading-9 text-white sm:text-xl"
              >
                «{alert.sentence}»
              </p>
            </div>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {alert.reason && (
              <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-inset ring-white/15">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-red-200">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  لماذا؟
                </p>
                <p className="mt-1.5 text-sm leading-7 text-red-50">{alert.reason}</p>
              </div>
            )}
            {alert.action && (
              <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-inset ring-white/15">
                <p className="text-[11px] font-bold text-red-200">ماذا تفعل الآن؟</p>
                <p className="mt-1.5 text-sm leading-7 text-red-50">{alert.action}</p>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-red-200/80">
            <span className="rounded-full bg-white/10 px-2.5 py-1">
              {isLocal ? "فحص محلي احتياطي" : `Gemini · ثقة ${alert.confidence}%`}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-1">
              {alert.risk === "high" ? "خطورة مرتفعة" : "خطورة متوسطة"}
            </span>
            <span>اللقطة في الذاكرة فقط، ولا تُحفظ على الخادم.</span>
          </div>

          <div className="sticky bottom-0 z-10 -mx-4 mt-5 border-t border-red-300/20 bg-red-900/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                ref={stopRef}
                type="button"
                onClick={onStop}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 text-sm font-bold text-red-800 shadow-lg shadow-black/20 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Square className="h-4 w-4 fill-current" />
                أوقف المشاركة الآن
              </button>
              <button
                type="button"
                onClick={onDismiss}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/40 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
              >
                متابعة المراقبة
              </button>
              <button
                type="button"
                onClick={onMute}
                className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold text-red-100 transition hover:bg-white/10"
              >
                <VolumeX className="h-4 w-4" />
                كتم 5 دقائق
              </button>
            </div>

            <p className="mt-2 text-center text-[10px] leading-5 text-red-200/80">
              تنبيه مساعد وليس حكمًا نهائيًا. لا تدخل بياناتك، وتحقق من الجهة عبر
              تطبيقها أو موقعها الرسمي الذي تكتبه بنفسك.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
