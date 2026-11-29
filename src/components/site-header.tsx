"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Languages, Menu, ScanLine, X } from "lucide-react";
import { Logo } from "./logo";
import { useLanguage } from "./language-provider";
import { pick } from "@/lib/i18n";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { lang, setLang } = useLanguage();

  const links = [
    { href: "/scan", label: pick(lang, "Analyser", "افحص") },
    { href: "/guard", label: pick(lang, "Protection écran", "حماية الشاشة") },
    { href: "/learn", label: pick(lang, "Apprendre", "تعلّم") },
    { href: "/rescue", label: pick(lang, "Secours", "أنقذني") },
    { href: "/alerts", label: pick(lang, "Alertes", "التحذيرات") },
  ];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          aria-label={pick(lang, "Bouclier — Accueil", "دِرع — الرئيسية")}
          onClick={() => setOpen(false)}
        >
          <Logo />
        </Link>

        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label={pick(lang, "Navigation principale", "التنقل الرئيسي")}
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                isActive(link.href)
                  ? "bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200/60"
                  : "text-slate-600 hover:bg-slate-100 hover:text-ink"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5"
            role="group"
            aria-label={pick(lang, "Choisir la langue", "تغيير اللغة")}
          >
            <button
              type="button"
              onClick={() => setLang("fr")}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                lang === "fr"
                  ? "bg-white text-brand-700 shadow-xs ring-1 ring-slate-200/70"
                  : "text-slate-500 hover:text-ink"
              }`}
              aria-pressed={lang === "fr"}
            >
              FR
            </button>
            <button
              type="button"
              onClick={() => setLang("ar")}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                lang === "ar"
                  ? "bg-white text-brand-700 shadow-xs ring-1 ring-slate-200/70"
                  : "text-slate-500 hover:text-ink"
              }`}
              aria-pressed={lang === "ar"}
            >
              AR
            </button>
          </div>

          <Link
            href="/scan"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-brand-900/15 transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 sm:px-4"
          >
            <ScanLine className="h-4 w-4" />
            <span className="hidden sm:inline">
              {pick(lang, "Analyser un lien", "افحص رابطًا")}
            </span>
            <span className="sm:hidden">{pick(lang, "Analyser", "افحص")}</span>
          </Link>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={
              open
                ? pick(lang, "Fermer le menu", "إغلاق القائمة")
                : pick(lang, "Ouvrir le menu", "فتح القائمة")
            }
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-slate-200 bg-white lg:hidden">
          <nav
            className="mx-auto grid max-w-6xl gap-1 px-4 py-3"
            aria-label={pick(lang, "Navigation mobile", "التنقل للجوال")}
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  isActive(link.href)
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {link.label}
              </Link>
            ))}

            <button
              type="button"
              onClick={() => {
                setLang(lang === "fr" ? "ar" : "fr");
                setOpen(false);
              }}
              className="mt-1 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700"
            >
              <span className="inline-flex items-center gap-2">
                <Languages className="h-4 w-4 text-brand-600" />
                {pick(lang, "Passer en arabe (العربية)", "التبديل إلى الفرنسية (Français)")}
              </span>
              <span className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-brand-700 ring-1 ring-slate-200">
                {lang === "fr" ? "AR" : "FR"}
              </span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
