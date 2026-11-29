"use client";

import { ShieldCheck } from "lucide-react";
import { useLanguage } from "./language-provider";

export function Logo({ compact = false }: { compact?: boolean }) {
  const { lang } = useLanguage();
  const isFr = lang === "fr";

  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm shadow-brand-900/20 ring-1 ring-inset ring-white/20">
        <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <span className="leading-none">
        <span className="block text-xl font-extrabold tracking-tight text-ink">
          {isFr ? "Dir3" : "دِرع"}
        </span>
        {!compact && (
          <span className="mt-1 block text-[10px] font-semibold tracking-[0.2em] text-slate-400">
            {isFr ? "دِرع · BOUCLIER" : "DIR3"}
          </span>
        )}
      </span>
    </span>
  );
}
