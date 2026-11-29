"use client";

import { useMemo, useState } from "react";
import { ArrowRight, MousePointerClick, Route, ScanSearch } from "lucide-react";
import { pick, type Lang } from "@/lib/i18n";
import type { ScanResponse } from "@/lib/scan/types";
import { buildXRay, type XRayTone } from "@/lib/scan/xray";

const segmentTone: Record<XRayTone, string> = {
  safe: "border-emerald-200 bg-emerald-100 text-emerald-900 hover:bg-emerald-200",
  warn: "border-amber-200 bg-amber-100 text-amber-900 hover:bg-amber-200",
  danger: "border-red-200 bg-red-100 text-red-900 hover:bg-red-200",
  neutral: "border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200",
};

const panelTone: Record<XRayTone, string> = {
  safe: "border-emerald-200 bg-emerald-50/80 text-emerald-950",
  warn: "border-amber-200 bg-amber-50/80 text-amber-950",
  danger: "border-red-200 bg-red-50/80 text-red-950",
  neutral: "border-slate-200 bg-slate-50 text-slate-700",
};

export function UrlXRay({
  url,
  result,
  lang,
}: {
  url?: string;
  result: ScanResponse;
  lang: Lang;
}) {
  const model = useMemo(
    () => buildXRay(url ?? "", result, lang),
    [url, result, lang],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!model) return null;

  const active =
    model.segments.find((segment) => segment.id === selectedId) ?? null;
  const showChain = model.hops.length > 1 || model.shortened;
  const crossDomain = model.hops.some((hop) => hop.crossDomain);
  const unresolvedShortener = model.shortened && !model.destinationHost;

  return (
    <div className="mt-5 rounded-2xl border border-slate-200 bg-white/85 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
          <ScanSearch className="h-4 w-4 text-brand-600" />
          {pick(
            lang,
            "Rayons X du lien",
            "تشريح الرابط بالأشعة السينية",
          )}
        </h3>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
          {pick(lang, "Touchez un bloc", "اضغط على مكوّن")}
        </span>
      </div>

      {showChain && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white/80 p-2.5">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
            <Route className="h-3.5 w-3.5 text-brand-600" />
            {model.shortened
              ? unresolvedShortener
                ? pick(lang, "Lien raccourci", "رابط مختصر")
                : pick(
                    lang,
                    "Lien raccourci : destination réelle",
                    "رابط مختصر: الوجهة الحقيقية",
                  )
              : pick(
                  lang,
                  "Redirections détectées",
                  "تحويلات مكتشفة",
                )}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-1.5" dir="ltr">
            {model.hops.map((hop, index) => (
              <span
                key={`${hop.host}-${hop.scheme}-${index}`}
                className="inline-flex items-center gap-1.5"
              >
                {index > 0 && (
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                )}
                <span
                  title={hop.status ? `HTTP ${hop.status}` : undefined}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-[10px] ring-1 ring-inset ${
                    hop.final && !unresolvedShortener
                      ? "bg-slate-900 text-white ring-slate-800"
                      : model.shortened && index === 0
                        ? "bg-red-50 text-red-800 ring-red-200"
                        : hop.crossDomain
                          ? "bg-amber-50 text-amber-900 ring-amber-200"
                          : "bg-slate-50 text-slate-600 ring-slate-200"
                  }`}
                >
                  <span className="text-[8px] uppercase opacity-60">
                    {hop.scheme}
                  </span>
                  {hop.host}
                  {hop.status !== undefined && (
                    <span className="opacity-60">· {hop.status}</span>
                  )}
                </span>
              </span>
            ))}
            {unresolvedShortener && (
              <span className="inline-flex items-center gap-1.5">
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="inline-flex items-center rounded-lg border border-dashed border-slate-300 bg-white px-2 py-1 font-mono text-[10px] text-slate-500">
                  …
                </span>
              </span>
            )}
          </div>

          {model.shortened ? (
            <p className="mt-2 text-[11px] leading-5 text-amber-900">
              {model.destinationHost
                ? pick(
                    lang,
                    `Le lien affiché masque sa destination. La destination finale est ${model.destinationHost}.`,
                    `الرابط المعروض يخفي وجهته. الوجهة النهائية هي ${model.destinationHost}.`,
                  )
                : pick(
                    lang,
                    "Lien raccourci : la destination n'a pas pu être résolue.",
                    "رابط مختصر: تعذّر تحديد الوجهة.",
                  )}
            </p>
          ) : crossDomain && model.destinationHost ? (
            <p className="mt-2 text-[11px] leading-5 text-amber-900">
              {pick(
                lang,
                `Le lien change de domaine en cours de route. La destination finale est ${model.destinationHost}.`,
                `يتغيّر النطاق أثناء التحويل. الوجهة النهائية هي ${model.destinationHost}.`,
              )}
            </p>
          ) : null}
        </div>
      )}

      <div
        className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2.5"
        dir="ltr"
      >
        <div className="flex flex-wrap items-center gap-1">
          {model.segments.map((segment) => {
            const selected = segment.id === selectedId;

            return (
              <button
                key={segment.id}
                type="button"
                onClick={() => setSelectedId(segment.id)}
                aria-pressed={selected}
                aria-label={`${segment.label}: ${segment.text}`}
                title={segment.fullText}
                className={`max-w-full break-all rounded-lg border px-1.5 py-1 text-left font-mono text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/40 ${segmentTone[segment.tone]} ${
                  selected
                    ? "ring-2 ring-slate-900/30 ring-offset-1 ring-offset-white"
                    : ""
                }`}
              >
                {segment.text}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3" aria-live="polite">
        {active ? (
          <div className={`rounded-xl border p-3 ${panelTone[active.tone]}`}>
            <p className="text-[11px] font-bold opacity-70">{active.label}</p>
            <p className="mt-1 text-xs leading-6">{active.explanation}</p>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-[11px] leading-6 text-slate-500">
            <MousePointerClick className="h-3.5 w-3.5 shrink-0" />
            {pick(
              lang,
              "Touchez une partie du lien pour comprendre son rôle.",
              "اضغط على أي جزء من الرابط لتفهم دوره.",
            )}
          </p>
        )}
      </div>
    </div>
  );
}
