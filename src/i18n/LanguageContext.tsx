import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { WorldLanguage, WORLD_LANGUAGES, findLanguageByCode } from "./languages";
import { AR_STRINGS, EN_STRINGS, UIStrings } from "./translations";

interface LanguageContextValue {
  language: WorldLanguage;
  strings: UIStrings;
  isTranslating: boolean;
  translateError: string | null;
  setLanguage: (lang: WorldLanguage) => Promise<void>;
}

const LANG_STORAGE_KEY = "focus_space_language_v1";

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<WorldLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as WorldLanguage;
        if (parsed && parsed.code) return parsed;
      }
    } catch {
      // default to Arabic
    }
    return WORLD_LANGUAGES[0]; // Arabic default
  });

  const [strings, setStrings] = useState<UIStrings>(() => {
    if (language.code === "ar") return AR_STRINGS;
    if (language.code === "en") return EN_STRINGS;
    try {
      const cached = window.localStorage.getItem(`focus_space_ui_pack_${language.code}`);
      if (cached) {
        return { ...EN_STRINGS, ...(JSON.parse(cached) as Partial<UIStrings>) };
      }
    } catch {
      // ignore
    }
    return EN_STRINGS;
  });

  const [isTranslating, setIsTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);

  // Sync HTML dir and lang attributes
  useEffect(() => {
    document.documentElement.dir = language.rtl ? "rtl" : "ltr";
    document.documentElement.lang = language.code;
  }, [language]);

  const loadTranslationForLanguage = useCallback(async (lang: WorldLanguage) => {
    setTranslateError(null);
    if (lang.code === "ar") {
      setStrings(AR_STRINGS);
      return;
    }
    if (lang.code === "en") {
      setStrings(EN_STRINGS);
      return;
    }

    const cacheKey = `focus_space_ui_pack_${lang.code}`;
    try {
      const cached = window.localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as Partial<UIStrings>;
        if (parsed && parsed.appName && parsed.taskSplitterTitle) {
          setStrings({ ...EN_STRINGS, ...parsed });
          return;
        }
      }
    } catch {
      // ignore
    }

    setIsTranslating(true);
    try {
      const res = await fetch("/api/translate-ui", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetLanguageName: lang.name || lang.nativeName,
          targetLanguageCode: lang.code,
          strings: EN_STRINGS,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Translation failed");
      }
      const merged = { ...EN_STRINGS, ...(data.translations as Partial<UIStrings>) };
      setStrings(merged);
      try {
        window.localStorage.setItem(cacheKey, JSON.stringify(data.translations));
      } catch {
        // ignore
      }
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : "Could not translate interface.");
      setStrings(EN_STRINGS);
    } finally {
      setIsTranslating(false);
    }
  }, []);

  // Load cached/remote translations on first mount if saved language is neither ar nor en
  useEffect(() => {
    if (language.code !== "ar" && language.code !== "en") {
      loadTranslationForLanguage(language);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLanguage = useCallback(
    async (lang: WorldLanguage) => {
      const normalized =
        WORLD_LANGUAGES.find((w) => w.code === lang.code) ??
        findLanguageByCode(lang.code) ??
        lang;
      const finalLang = { ...normalized, ...lang };
      setLanguageState(finalLang);
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, JSON.stringify(finalLang));
      } catch {
        // ignore
      }
      await loadTranslationForLanguage(finalLang);
    },
    [loadTranslationForLanguage]
  );

  return (
    <LanguageContext.Provider
      value={{ language, strings, isTranslating, translateError, setLanguage }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
