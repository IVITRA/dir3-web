"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  getDir,
  LANG_COOKIE,
  normalizeLang,
  type Lang,
} from "@/lib/i18n";

interface LanguageContextValue {
  lang: Lang;
  dir: "ltr" | "rtl";
  setLang: (next: Lang) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  initialLang,
  children,
}: {
  initialLang: Lang;
  children: ReactNode;
}) {
  const router = useRouter();
  const [lang, setLangState] = useState<Lang>(initialLang);

  const applyDocumentAttributes = useCallback((target: Lang) => {
    const dir = getDir(target);
    document.documentElement.lang = target;
    document.documentElement.dir = dir;
  }, []);

  useEffect(() => {
    applyDocumentAttributes(lang);
  }, [lang, applyDocumentAttributes]);

  const setLang = useCallback(
    (next: Lang) => {
      const normalized = normalizeLang(next);
      setLangState(normalized);
      applyDocumentAttributes(normalized);

      try {
        window.localStorage.setItem(LANG_COOKIE, normalized);
      } catch {
        // localStorage may be blocked
      }

      document.cookie = `${LANG_COOKIE}=${normalized}; path=/; max-age=31536000; SameSite=Lax`;
      router.refresh();
    },
    [applyDocumentAttributes, router],
  );

  const toggleLang = useCallback(() => {
    setLang(lang === "fr" ? "ar" : "fr");
  }, [lang, setLang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        dir: getDir(lang),
        setLang,
        toggleLang,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}
