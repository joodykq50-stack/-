import React, { useState } from "react";
import { Clock, Globe, RotateCcw, Sparkles, User } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { LanguageSelector } from "./LanguageSelector";
import { PronounTone, UserPreferences } from "../types";

interface AccountViewProps {
  prefs: UserPreferences;
  setPrefs: React.Dispatch<React.SetStateAction<UserPreferences>>;
  stars: number;
  onShowWelcome: () => void;
  onResetAllData: () => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  prefs,
  setPrefs,
  stars,
  onShowWelcome,
  onResetAllData,
}) => {
  const { language, strings } = useLanguage();
  const [confirmReset, setConfirmReset] = useState(false);

  const pronouns: Array<{ id: PronounTone; label: string }> = [
    { id: "feminine", label: strings.accountPronounFem },
    { id: "masculine", label: strings.accountPronounMasc },
    { id: "neutral", label: strings.accountPronounNeutral },
  ];

  return (
    <div className="space-y-5">
      {/* Profile & Preferences Card */}
      <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-6 shadow-[0_1px_3px_rgba(28,43,35,0.03)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EAF1EC] text-[#46735B] flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1F2D25]">{strings.accountTitle}</h1>
              <p className="text-xs sm:text-sm text-[#5C6B62]">{strings.accountSubtitle}</p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF6E6] border border-[#F3DFB6] px-3.5 py-1.5 text-sm font-bold text-[#92400E] font-mono-num">
            <span>⭐ {stars}</span>
            <span>{strings.starUnit}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#EFF2EC]">
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-[#1F2D25]">
              {strings.accountDisplayNameLabel}
            </label>
            <input
              type="text"
              value={prefs.displayName}
              onChange={(e) => setPrefs((p) => ({ ...p, displayName: e.target.value }))}
              placeholder={strings.accountDisplayNamePlaceholder}
              className="w-full min-h-[44px] rounded-xl border border-[#DCE2D9] bg-[#F8FAF7] px-3.5 py-2 text-sm text-[#1F2D25] focus:outline-none focus:border-[#46735B] focus:bg-white transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-[#1F2D25]">
              {strings.accountDailyGoalLabel}
            </label>
            <div className="flex items-center gap-2">
              {[2, 3, 5, 7].map((goal) => {
                const active = prefs.dailyGoal === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, dailyGoal: goal }))}
                    className={`flex-1 min-h-[44px] rounded-xl text-sm font-semibold font-mono-num transition-colors ${
                      active
                        ? "bg-[#46735B] text-white"
                        : "bg-[#F4F6F2] text-[#35463C] border border-[#E4E8E1] hover:bg-[#EAEFEA]"
                    }`}
                  >
                    {goal}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {language.code.startsWith("ar") && (
          <div className="space-y-2 pt-2 border-t border-[#EFF2EC]">
            <p className="text-sm font-semibold text-[#1F2D25]">{strings.accountPronounLabel}</p>
            <div className="flex flex-wrap gap-2">
              {pronouns.map((item) => {
                const active = prefs.pronounTone === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, pronounTone: item.id }))}
                    className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-colors min-h-[40px] ${
                      active
                        ? "bg-[#46735B] text-white"
                        : "bg-[#F4F6F2] text-[#35463C] border border-[#E4E8E1] hover:bg-[#EAEFEA]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Global Language Selector Card */}
      <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-6 shadow-[0_1px_3px_rgba(28,43,35,0.03)] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#46735B]" />
            <h2 className="text-base sm:text-lg font-bold text-[#1F2D25]">
              {strings.accountLanguageLabel}
            </h2>
          </div>
          <span className="text-xs font-medium text-[#46735B]">
            {language.nativeName} ({language.rtl ? "RTL" : "LTR"})
          </span>
        </div>

        <LanguageSelector />
      </section>

      {/* Clock & App Actions Card */}
      <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-6 shadow-[0_1px_3px_rgba(28,43,35,0.03)] space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#46735B]" />
          <h2 className="text-base font-bold text-[#1F2D25]">{strings.accountClockSection}</h2>
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="inline-flex items-center gap-2 cursor-pointer text-sm text-[#35463C] select-none min-h-[38px]">
            <input
              type="checkbox"
              checked={prefs.clock24Hour}
              onChange={(e) => setPrefs((p) => ({ ...p, clock24Hour: e.target.checked }))}
              className="w-4 h-4 rounded accent-[#46735B]"
            />
            <span>{strings.accountClock24h}</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer text-sm text-[#35463C] select-none min-h-[38px]">
            <input
              type="checkbox"
              checked={prefs.showSeconds}
              onChange={(e) => setPrefs((p) => ({ ...p, showSeconds: e.target.checked }))}
              className="w-4 h-4 rounded accent-[#46735B]"
            />
            <span>{strings.accountClockSeconds}</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#EFF2EC]">
          <button
            type="button"
            onClick={onShowWelcome}
            className="min-h-[42px] rounded-xl bg-[#EAF1EC] hover:bg-[#DCE8DF] text-[#2E5440] font-medium text-xs sm:text-sm px-4 py-2 inline-flex items-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{strings.accountShowWelcomeBtn}</span>
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[42px] rounded-xl bg-red-600 text-white font-semibold text-xs sm:text-sm px-4 py-2"
              >
                {strings.accountResetConfirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[42px] rounded-xl bg-[#F1F4EF] text-[#1F2D25] text-xs sm:text-sm px-3 py-2"
              >
                {strings.close}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] rounded-xl border border-[#DCE2D9] bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-[#5C6B62] font-medium text-xs sm:text-sm px-4 py-2 inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{strings.accountResetBtn}</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
