"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ScanLine, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { pick } from "@/lib/i18n";

export function QuickScan() {
  const router = useRouter();
  const { lang } = useLanguage();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="w-full">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const trimmed = value.trim();

          if (!trimmed) {
            setError(
              pick(
                lang,
                "Collez ou saisissez un lien d'abord.",
                "الصق رابطًا أو اكتبه أولًا.",
              ),
            );
            return;
          }

          setError(null);
          router.push(`/scan?url=${encodeURIComponent(trimmed)}`);
        }}
        className="flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <ShieldCheck className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            dir="ltr"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-label={pick(lang, "Lien à analyser", "الرابط الذي تريد فحصه")}
            placeholder="https://example.com"
            className="h-14 w-full rounded-2xl border border-slate-300 bg-white pe-4 ps-11 text-left font-mono text-sm text-ink shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
          />
        </div>
        <button
          type="submit"
          className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand-600 px-6 text-sm font-bold text-white shadow-md shadow-brand-900/15 transition hover:bg-brand-700"
        >
          <ScanLine className="h-4 w-4" />
          {pick(lang, "Analyser gratuitement", "افحص الآن — مجانًا")}
        </button>
      </form>
      <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-brand-600" />
        {pick(
          lang,
          "Analysé depuis notre serveur isolé sans ouvrir la page sur votre appareil.",
          "نفحص الموقع حيًا من خادمنا دون فتحه عندك، ولا نحفظ الرابط كاملًا.",
        )}
      </p>
      {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
