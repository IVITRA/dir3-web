"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Search, ShieldCheck } from "lucide-react";
import {
  categoryLabels,
  officialDomains,
  type DomainCategory,
} from "@/lib/scan/official-domains";

const categories: Array<{ id: DomainCategory | "all"; label: string }> = [
  { id: "all", label: "الكل" },
  { id: "bank", label: "بنوك" },
  { id: "telecom", label: "اتصالات" },
  { id: "government", label: "حكومي" },
  { id: "delivery", label: "توصيل" },
  { id: "platform", label: "منصات" },
  { id: "other", label: "أخرى" },
];

export function DomainDirectory() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<DomainCategory | "all">("all");
  const [copied, setCopied] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    return officialDomains.filter((item) => {
      const matchesCategory = category === "all" || item.category === category;
      const matchesTerm =
        !term ||
        item.domain.includes(term) ||
        item.entity.toLowerCase().includes(term);

      return matchesCategory && matchesTerm;
    });
  }, [query, category]);

  const copy = async (domain: string) => {
    try {
      await navigator.clipboard.writeText(domain);
      setCopied(domain);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      // تجاهل
    }
  };

  return (
    <div>
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <label htmlFor="domain-search" className="text-xs font-bold text-ink">
          ابحث باسم الجهة أو النطاق
        </label>
        <div className="relative mt-2">
          <Search className="pointer-events-none absolute end-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="domain-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="مثال: الراجحي، stc، أبشر…"
            className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 pe-11 ps-4 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
          />
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                category === item.id
                  ? "bg-brand-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        {filtered.length} نطاقًا معروضًا
      </p>

      <ul className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {filtered.map((item) => (
          <li key={item.domain} className="flex items-center justify-between gap-3 px-4 py-3.5">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                {item.entity}
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                  {categoryLabels[item.category]}
                </span>
              </p>
              <p dir="ltr" className="mt-1 truncate text-left font-mono text-xs text-slate-600">
                {item.domain}
              </p>
              {item.note && (
                <p className="mt-1 text-[10px] text-amber-700">{item.note}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => void copy(item.domain)}
              aria-label={`نسخ نطاق ${item.entity}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              {copied === item.domain ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  تم
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  نسخ
                </>
              )}
            </button>
          </li>
        ))}
      </ul>

      {filtered.length === 0 && (
        <div className="mt-2 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <ShieldCheck className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-semibold text-slate-600">لا نتائج مطابقة.</p>
          <p className="mt-1 text-xs text-slate-500">
            جرّب اسمًا آخر، أو تحقق من الموقع الرسمي للجهة مباشرة.
          </p>
        </div>
      )}
    </div>
  );
}
