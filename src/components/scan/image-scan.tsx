"use client";

import { useRef, useState } from "react";
import { ImageUp, Loader2 } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { pick } from "@/lib/i18n";
import { recognizeImage, setOcrProgressListener } from "@/lib/guard/ocr";
import { extractSharedUrl } from "@/lib/scan/share";

/**
 * فحص رابط من لقطة شاشة: كثير من الرسائل تصل كصورة، ولا أحد ينسخ الرابط
 * منها يدويًا. نقرأ النص محليًا في المتصفح (Tesseract)، ثم نستخرج أول رابط
 * ونمرّره لمسار الفحص المعتاد. الصورة لا تُرسل إلى أي خادم.
 */
export function ImageScan({
  onUrl,
  onError,
}: {
  onUrl: (url: string) => void;
  onError: (message: string) => void;
}) {
  const { lang } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFile = async (file: File) => {
    setBusy(true);
    setProgress(0);
    setOcrProgressListener((event) =>
      setProgress(Math.round((event.progress || 0) * 100)),
    );

    try {
      const { text } = await recognizeImage(file);
      const found = extractSharedUrl({ text });

      if (found) {
        onUrl(found);
      } else {
        onError(
          pick(
            lang,
            "Aucun lien lisible dans l'image. Essayez une capture plus nette.",
            "لم نجد رابطًا واضحًا في الصورة. جرّب لقطة أوضح.",
          ),
        );
      }
    } catch {
      onError(
        pick(
          lang,
          "Lecture de l'image impossible. Collez le lien manuellement.",
          "تعذّرت قراءة الصورة. الصق الرابط يدويًا.",
        ),
      );
    } finally {
      setOcrProgressListener(null);
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {progress > 0
              ? pick(lang, `Lecture ${progress} %`, `نقرأ الصورة ${progress}٪`)
              : pick(lang, "Lecture de l'image...", "نقرأ الصورة...")}
          </>
        ) : (
          <>
            <ImageUp className="h-4 w-4" />
            {pick(lang, "Scanner une capture", "امسح صورة")}
          </>
        )}
      </button>
    </>
  );
}
