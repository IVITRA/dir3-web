"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Flashlight, ImageUp, Loader2, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { pick } from "@/lib/i18n";
import { triggerHaptic } from "@/lib/haptics";

interface QrScannerProps {
  onClose: () => void;
  onDecoded: (value: string) => void;
}

export function QrScanner({ onClose, onDecoded }: QrScannerProps) {
  const { lang } = useLanguage();
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);

  const onDecodedRef = useRef(onDecoded);
  const onCloseRef = useRef(onClose);
  const scannerRef = useRef<import("html5-qrcode").Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onDecodedRef.current = onDecoded;
    onCloseRef.current = onClose;
  }, [onDecoded, onClose]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let disposed = false;
    let scanner: import("html5-qrcode").Html5Qrcode | null = null;

    const start = async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (disposed) return;

        scanner = new Html5Qrcode("dir3-qr-reader");
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            if (disposed) return;
            disposed = true;
            triggerHaptic(35);
            onDecodedRef.current(decodedText);
            onCloseRef.current();
          },
          () => {
            // ignore repeated failed decode frames
          },
        );

        if (!disposed) {
          setStarting(false);
          try {
            const capabilities = scanner.getRunningTrackCameraCapabilities();
            setTorchSupported(capabilities.torchFeature().isSupported());
          } catch {
            setTorchSupported(false);
          }
        }
      } catch {
        if (disposed) return;
        setStarting(false);
        setError(
          pick(
            lang,
            "Impossible de démarrer la caméra. Vous pouvez choisir une image depuis la galerie ou coller le lien manuellement.",
            "تعذّر تشغيل الكاميرا. يمكنك اختيار صورة من المعرض أو لصق الرابط يدويًا.",
          ),
        );
      }
    };

    void start();

    return () => {
      disposed = true;
      scannerRef.current = null;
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

  const toggleTorch = async () => {
    const scanner = scannerRef.current;
    if (!scanner) return;
    try {
      const torch = scanner.getRunningTrackCameraCapabilities().torchFeature();
      if (!torch.isSupported()) return;
      const next = !torchOn;
      await torch.apply(next);
      setTorchOn(next);
      triggerHaptic(15);
    } catch {
      setTorchSupported(false);
    }
  };

  const scanGalleryImage = async (file: File) => {
    setFileBusy(true);
    setError(null);
    let fileScanner: import("html5-qrcode").Html5Qrcode | null = null;

    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      fileScanner = new Html5Qrcode("dir3-qr-file-reader", { verbose: false });
      const decoded = await fileScanner.scanFile(file, false);
      if (decoded) {
        triggerHaptic(35);
        onDecodedRef.current(decoded);
        onCloseRef.current();
      }
    } catch {
      setError(
        pick(
          lang,
          "Aucun QR code lisible détecté dans cette image.",
          "لم نعثر على رمز QR واضح في هذه الصورة.",
        ),
      );
    } finally {
      try {
        fileScanner?.clear();
      } catch {
        // ignore clear error
      }
      setFileBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-title"
    >
      <div className="w-full max-w-lg rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-6">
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

        <div className="relative mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
          <div id="dir3-qr-reader" className="min-h-[260px] w-full" />
          <div id="dir3-qr-file-reader" className="hidden" />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void scanGalleryImage(file);
            }}
          />
          <button
            type="button"
            disabled={fileBusy}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
          >
            {fileBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImageUp className="h-4 w-4 text-brand-600" />
            )}
            {pick(lang, "QR depuis la galerie", "QR من المعرض")}
          </button>

          {torchSupported && (
            <button
              type="button"
              onClick={() => void toggleTorch()}
              aria-pressed={torchOn}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                torchOn
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Flashlight className="h-4 w-4" />
              {pick(lang, torchOn ? "Flash activé" : "Flash", torchOn ? "إطفاء الفلاش" : "الفلاش")}
            </button>
          )}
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

        <p className="mt-3 text-xs leading-6 text-slate-500">
          {pick(
            lang,
            "Astuce : stabilisez votre téléphone devant le QR code ou importez une capture contenant le code.",
            "نصيحة: ثبّت الهاتف أمام الرمز أو اختر لقطة شاشة تحتوي رمز QR من المعرض.",
          )}
        </p>
      </div>
    </div>
  );
}
