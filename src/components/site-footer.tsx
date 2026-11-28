import Link from "next/link";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { Logo } from "./logo";
import { InstallAppButton } from "./install-app-button";

const productLinks = [
  { href: "/scan", label: "افحص رابطًا" },
  { href: "/learn", label: "الدروس" },
  { href: "/rescue", label: "أنقذني" },
  { href: "/alerts", label: "التحذيرات" },
  { href: "/domains", label: "النطاقات الرسمية" },
];

const moreLinks = [
  { href: "/about", label: "عن دِرع" },
  { href: "/privacy", label: "الخصوصية" },
  { href: "/scan", label: "فحص سريع" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-4 max-w-md text-sm leading-7 text-slate-600">
              دِرع يعلّم الشباب والأسر كيف يفحصون، يفهمون، ويتصرفون قبل
              الوقوع في الاحتيال — بلغة عربية بسيطة وتجربة غير مخيفة.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 font-medium text-brand-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                بلا إعلانات للقاصرين
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1.5">عربي أولًا</span>
              <span className="rounded-full bg-slate-100 px-3 py-1.5">13+</span>
            </div>
            <div className="mt-5">
              <InstallAppButton />
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold text-ink">المنتج</h2>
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
            <h2 className="text-sm font-bold text-ink">المزيد</h2>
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
                  href="https://nca.gov.sa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-slate-600 transition hover:text-brand-700"
                >
                  الهيئة الوطنية للأمن السيبراني
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href="https://www.my.gov.sa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-slate-600 transition hover:text-brand-700"
                >
                  منصة الحكومة الرقمية
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs leading-6 text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 دِرع. مبادرة تعليمية مستقلة.</p>
          <p>لسنا جهة حكومية، ولا نضمن أن أي رابط آمن بنسبة 100%.</p>
        </div>
      </div>
    </footer>
  );
}
