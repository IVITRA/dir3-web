"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { pick } from "@/lib/i18n";

interface QrScannerProps {
  onClose: () => void;
  onDecoded: (value: string) => void;
}

export function QrScanner({ onClose, onDecoded }: QrScannerProps) {
  const { lang } = useLanguage();
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);
  const onDecodedRef = useRef(onDecoded);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onDecodedRef.current = onDecoded;
    onCloseRef.current = onClose;
  }, [onDecoded, onClose]);

  useEffect(() => {
    let disposed = false;
    let scanner: import("html5-qrcode").Html5Qrcode | null = null;

    const start = async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (disposed) return;

        scanner = new Html5Qrcode("dir3-qr-reader");
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            if (disposed) return;
            disposed = true;
            onDecodedRef.current(decodedText);
            onCloseRef.current();
          },
          () => {
            // ignore repeated failed decode frames
          },
        );
        setStarting(false);
      } catch {
        if (disposed) return;
        setStarting(false);
        setError(
          pick(
            lang,
            "Impossible de démarrer la caméra. Vérifiez les autorisations ou collez le lien manuellement.",
            "تعذّر تشغيل الكاميرا. تأكد من السماح بالوصول للكاميرا، أو الصق الرابط يدويًا.",
          ),
        );
      }
    };

    void start();

    return () => {
      disposed = true;
      if (scanner) {
        scanner
          .stop()
          .then(() => scanner?.clear())
          .catch(() => {
            // camera already stopped
          });
      }
    };
  }, [lang]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-title"
    >
      <div className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="qr-title" className="flex items-center gap-2 text-lg font-bold text-ink">
              <Camera className="h-5 w-5 text-brand-600" />
              {pick(lang, "Scanner un QR code", "امسح رمز QR")}
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              {pick(
                lang,
                "Le lien n'est jamais ouvert automatiquement ; il est d'abord analysé.",
                "لا نفتح الرابط تلقائيًا؛ نفحصه أولًا.",
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={pick(lang, "Fermer le scanner QR", "إغلاق ماسح QR")}
            className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
          <div id="dir3-qr-reader" className="min-h-[260px] w-full" />
        </div>

        {starting && !error && (
          <p className="mt-3 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            {pick(lang, "Démarrage de la caméra...", "جاري تشغيل الكاميرا...")}
          </p>
        )}

        {error && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-800">
            {error}
          </p>
        )}

        <p className="mt-4 text-xs leading-6 text-slate-500">
          {pick(
            lang,
            "Astuce : stabilisez votre téléphone devant le QR code. N'ouvrez jamais un lien issu d'un QR code inconnu.",
            "نصيحة: إذا كان الرمز على شاشة، قرّب الكاميرا وثبّت الهاتف. لا تفتح الروابط من رموز مجهولة المصدر.",
          )}
        </p>
      </div>
    </div>
  );
}
