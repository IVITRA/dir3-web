"use client";

import Image from "next/image";
import { useLanguage } from "./language-provider";

export function Logo({
  compact = false,
  full = false,
}: {
  compact?: boolean;
  full?: boolean;
}) {
  const { lang } = useLanguage();
  const isFr = lang === "fr";

  if (full) {
    return (
      <Image
        src="/brand/logo.png"
        alt={isFr ? "Bouclier — دِرع" : "دِرع — Bouclier"}
        width={121}
        height={219}
        className="h-24 w-auto"
      />
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5">
      <Image
        src="/brand/logo-mark.png"
        alt=""
        width={131}
        height={144}
        className="h-10 w-auto"
      />
      <span className="leading-none">
        <span className="block text-xl font-extrabold tracking-tight text-ink">
          {isFr ? "Bouclier" : "دِرع"}
        </span>
        {!compact && (
          <span className="mt-1 hidden text-[10px] font-semibold tracking-[0.2em] text-slate-400 sm:block">
            {isFr ? "دِرع · BOUCLIER" : "BOUCLIER"}
          </span>
        )}
      </span>
    </span>
  );
}
