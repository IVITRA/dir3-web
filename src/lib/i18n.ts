export type Lang = "fr" | "ar";

export const DEFAULT_LANG: Lang = "fr";
export const LANG_COOKIE = "dir3_lang";

export function normalizeLang(value: unknown): Lang {
  return value === "ar" ? "ar" : "fr";
}

export function getDir(lang: Lang): "ltr" | "rtl" {
  return lang === "ar" ? "rtl" : "ltr";
}

export function pick<T>(lang: Lang, fr: T, ar: T): T {
  return lang === "fr" ? fr : ar;
}
