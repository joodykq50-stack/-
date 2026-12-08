import React, { useMemo, useState } from "react";
import { Check, Globe, Loader2, Search } from "lucide-react";
import { WORLD_LANGUAGES, WorldLanguage } from "../i18n/languages";
import { useLanguage } from "../i18n/LanguageContext";

interface LanguageSelectorProps {
  compact?: boolean;
}

const FEATURED_CODES = ["ar", "en", "fr", "es", "de", "tr", "ur", "ja"];

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ compact = false }) => {
  const { language, strings, isTranslating, translateError, setLanguage } = useLanguage();
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(!compact);

  const featured = useMemo(
    () => WORLD_LANGUAGES.filter((l) => FEATURED_CODES.includes(l.code)),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WORLD_LANGUAGES;
    return WORLD_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.arabicName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [query]);

  const trimmedQuery = query.trim();
  const hasExactMatch = filtered.some(
    (l) =>
      l.name.toLowerCase() === trimmedQuery.toLowerCase() ||
      l.nativeName.toLowerCase() === trimmedQuery.toLowerCase() ||
      l.arabicName.toLowerCase() === trimmedQuery.toLowerCase()
  );

  const handleSelectCustom = () => {
    if (!trimmedQuery) return;
    setLanguage({
      code: trimmedQuery.toLowerCase().replace(/\s+/g, "-").slice(0, 12),
      name: trimmedQuery,
      nativeName: trimmedQuery,
      arabicName: trimmedQuery,
      rtl: false,
    });
  };

  return (
    <div className="space-y-3">
      {/* Quick Featured Row */}
      <div className="flex flex-wrap gap-2">
        {featured.map((item) => {
          const active = language.code === item.code;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => setLanguage(item)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                active
                  ? "bg-[#46735B] text-white shadow-xs"
                  : "bg-[#F1F4EF] text-[#35463C] hover:bg-[#E4EAE1]"
              }`}
            >
              <span>{item.nativeName}</span>
              {active && <Check className="w-3.5 h-3.5" />}
            </button>
          );
        })}

        {compact && !expanded && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE2D9] bg-white px-3 py-2 text-xs font-medium text-[#46735B] hover:bg-[#F6F8F5] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>+80</span>
          </button>
        )}
      </div>

      {isTranslating && (
        <div className="flex items-center gap-2 text-xs text-[#46735B] bg-[#EAF1EC] px-3 py-2 rounded-xl">
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span>{strings.accountLanguageTranslating}</span>
        </div>
      )}

      {translateError && (
        <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
          {translateError}
        </div>
      )}

      {expanded && (
        <div className="space-y-2.5 pt-1">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7B8A81] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={strings.accountLanguageSearch}
              className="w-full rounded-xl border border-[#DCE2D9] bg-[#F8FAF7] ps-9 pe-3 py-2.5 text-sm text-[#1F2D25] placeholder:text-[#8B9890] focus:outline-none focus:border-[#46735B] focus:bg-white transition-colors"
            />
          </div>

          <div className="max-h-52 overflow-y-auto rounded-xl border border-[#E6EAE4] bg-white divide-y divide-[#F1F4EF]">
            {filtered.map((item) => {
              const active = language.code === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item)}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-start text-sm transition-colors min-h-[44px] ${
                    active ? "bg-[#EAF1EC] text-[#284A38] font-medium" : "hover:bg-[#F8FAF7] text-[#1F2D25]"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-medium truncate">{item.nativeName}</span>
                    <span className="text-xs text-[#7B8A81] truncate">
                      {item.name}
                      {language.code === "ar" && item.arabicName !== item.nativeName
                        ? ` · ${item.arabicName}`
                        : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-[#7B8A81] uppercase font-mono-num">
                      {item.rtl ? "RTL" : "LTR"}
                    </span>
                    {active && <Check className="w-4 h-4 text-[#46735B]" />}
                  </div>
                </button>
              );
            })}

            {trimmedQuery && !hasExactMatch && (
              <button
                type="button"
                onClick={handleSelectCustom}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-3 text-start text-sm text-[#46735B] hover:bg-[#EAF1EC]/60 font-medium"
              >
                <span>
                  {strings.accountLanguageCustom} <strong>{trimmedQuery}</strong>
                </span>
                <Globe className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
