"use client";

import Link from "next/link";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { Logo } from "./logo";
import { InstallAppButton } from "./install-app-button";
import { useLanguage } from "./language-provider";
import { pick } from "@/lib/i18n";

export function SiteFooter() {
  const { lang } = useLanguage();

  const productLinks = [
    { href: "/scan", label: pick(lang, "Analyser un lien", "افحص رابطًا") },
    { href: "/guard", label: pick(lang, "Protection écran", "حماية الشاشة") },
    { href: "/learn", label: pick(lang, "Leçons", "الدروس") },
    { href: "/rescue", label: pick(lang, "Secours", "أنقذني") },
    { href: "/alerts", label: pick(lang, "Alertes", "التحذيرات") },
  ];

  const moreLinks = [
    { href: "/about", label: pick(lang, "À propos", "عن دِرع") },
    { href: "/privacy", label: pick(lang, "Confidentialité", "الخصوصية") },
  ];

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo full />
            <p className="mt-4 max-w-md text-sm leading-7 text-slate-600">
              {pick(
                lang,
                "Bouclier aide les jeunes et les familles à vérifier les liens suspects, comprendre les indices de risque et réagir calmement avant de tomber dans le piège.",
                "دِرع يعلّم الشباب والأسر كيف يفحصون الروابط، يفهمون أسباب الخطر، ويتصرفون بهدوء قبل الوقوع في الاحتيال.",
              )}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 font-semibold text-brand-700 ring-1 ring-inset ring-brand-100">
                <ShieldCheck className="h-3.5 w-3.5" />
                {pick(lang, "Sans publicité", "بلا إعلانات")}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1.5 font-medium">
                {pick(lang, "Français · العربية", "الفرنسية · العربية")}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1.5 font-medium">13+</span>
            </div>
            <div className="mt-5">
              <InstallAppButton />
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold text-ink">
              {pick(lang, "Outils", "الأدوات")}
            </h2>
            <ul className="mt-4 space-y-3">
              {productLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-slate-600 transition hover:text-brand-700"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-bold text-ink">
              {pick(lang, "Informations", "المزيد")}
            </h2>
            <ul className="mt-4 space-y-3">
              {moreLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-slate-600 transition hover:text-brand-700"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href="https://www.cybermalveillance.gouv.fr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-slate-600 transition hover:text-brand-700"
                >
                  {pick(lang, "Cybermalveillance.gouv.fr", "منصة Cybermalveillance")}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href="https://nca.gov.sa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-slate-600 transition hover:text-brand-700"
                >
                  {pick(lang, "NCA (Cybersécurité)", "الهيئة الوطنية للأمن السيبراني")}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs leading-6 text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {pick(
              lang,
              "© 2026 Bouclier. Initiative éducative indépendante.",
              "© 2026 دِرع. مبادرة تعليمية مستقلة.",
            )}
          </p>
          <p>
            {pick(
              lang,
              "Outil indicatif indépendant — aucun analyseur ne garantit une sécurité absolue.",
              "أداة استرشادية مستقلة — لا يوجد فاحص يضمن الأمان المطلق لأي رابط.",
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
