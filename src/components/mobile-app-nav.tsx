"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { BookOpen, LifeBuoy, Monitor, ScanLine } from "lucide-react";
import { useLanguage } from "./language-provider";
import { pick } from "@/lib/i18n";
import { triggerHaptic } from "@/lib/haptics";

const STANDALONE_QUERIES = [
  "(display-mode: standalone)",
  "(display-mode: minimal-ui)",
  "(display-mode: window-controls-overlay)",
  "(display-mode: fullscreen)",
];

function subscribeStandalone(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const cleanups: Array<() => void> = [];
  for (const media of STANDALONE_QUERIES) {
    const query = window.matchMedia?.(media);
    if (!query) continue;
    if (query.addEventListener) {
      query.addEventListener("change", callback);
      cleanups.push(() => query.removeEventListener("change", callback));
    }
  }

  window.addEventListener("appinstalled", callback);
  cleanups.push(() => window.removeEventListener("appinstalled", callback));

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const mediaStandalone = STANDALONE_QUERIES.some(
    (media) => window.matchMedia?.(media).matches,
  );
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  const androidApp = document.referrer.startsWith("android-app://");
  return Boolean(mediaStandalone || iosStandalone || androidApp);
}

export function MobileAppNav() {
  const pathname = usePathname();
  const { lang } = useLanguage();
  const standalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false,
  );

  if (!standalone) return null;

  const items = [
    { href: "/scan", label: pick(lang, "Analyser", "افحص"), icon: ScanLine },
    { href: "/guard", label: pick(lang, "Capture", "لقطة"), icon: Monitor },
    { href: "/learn", label: pick(lang, "Apprendre", "تعلّم"), icon: BookOpen },
    { href: "/rescue", label: pick(lang, "Secours", "أنقذني"), icon: LifeBuoy },
  ];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <div className="h-20 md:h-24" aria-hidden="true" />
      <nav
        aria-label={pick(lang, "Navigation rapide de l'application", "شريط التنقل السريع للتطبيق")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-6px_24px_-8px_rgba(15,23,42,0.12)] backdrop-blur-xl md:inset-x-auto md:bottom-4 md:left-1/2 md:w-[min(92vw,28rem)] md:-translate-x-1/2 md:rounded-2xl md:border md:border-slate-200/90 md:px-3 md:py-2 md:shadow-[0_12px_36px_-8px_rgba(15,23,42,0.2)]"
      >
        <ul className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {items.map((item) => {
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => triggerHaptic(12)}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? "bg-brand-50 text-brand-700"
                      : "text-slate-500 hover:bg-slate-50 hover:text-ink"
                  }`}
                >
                  <item.icon
                    className={`h-5 w-5 ${active ? "text-brand-600" : "text-slate-400"}`}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
