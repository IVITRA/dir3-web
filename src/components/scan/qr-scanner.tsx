"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, X } from "lucide-react";

interface QrScannerProps {
  onClose: () => void;
  onDecoded: (value: string) => void;
}

export function QrScanner({ onClose, onDecoded }: QrScannerProps) {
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
            // تجاهل إطارات الفشل المتكررة
          },
        );
        setStarting(false);
      } catch {
        if (disposed) return;
        setStarting(false);
        setError(
          "تعذّر تشغيل الكاميرا. تأكد من السماح بالوصول للكاميرا، أو الصق الرابط يدويًا.",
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
            // قد تكون الكاميرا توقفت بالفعل
          });
      }
    };
  }, []);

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
              امسح رمز QR
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              لا نفتح الرابط تلقائيًا؛ نفحصه أولًا.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق ماسح QR"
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
            جاري تشغيل الكاميرا...
          </p>
        )}

        {error && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-800">
            {error}
          </p>
        )}

        <p className="mt-4 text-xs leading-6 text-slate-500">
          نصيحة: إذا كان الرمز على شاشة، قرّب الكاميرا وثبّت الهاتف. لا تفتح
          الروابط من رموز مجهولة المصدر.
        </p>
      </div>
    </div>
  );
}
