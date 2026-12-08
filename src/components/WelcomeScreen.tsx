import React from "react";
import { ArrowLeft, ArrowRight, Sprout } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { LanguageSelector } from "./LanguageSelector";

interface WelcomeScreenProps {
  onEnter: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onEnter }) => {
  const { language, strings, isTranslating } = useLanguage();
  const ArrowIcon = language.rtl ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#1F2D25] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl bg-white border border-[#E6EAE4] rounded-3xl p-6 sm:p-10 shadow-xs space-y-8">
        {/* Brand & Calm Header */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#46735B] text-white flex items-center justify-center shadow-xs">
            <Sprout className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#2E5440] tracking-tight">
              {strings.appName}
            </h1>
            <p className="text-base sm:text-lg font-medium text-[#46735B]">
              {strings.welcomeTagline}
            </p>
          </div>

          <p className="text-sm sm:text-base text-[#5C6B62] max-w-md leading-relaxed">
            {strings.welcomeSubtitle}
          </p>
        </div>

        {/* Language Picker */}
        <div className="border-t border-b border-[#EEF1EC] py-6 space-y-3">
          <p className="text-sm font-semibold text-[#2E5440]">
            {strings.welcomeSelectLang}
          </p>
          <LanguageSelector compact />
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button
            type="button"
            disabled={isTranslating}
            onClick={onEnter}
            className="w-full min-h-[50px] rounded-2xl bg-[#46735B] hover:bg-[#3A614C] disabled:opacity-70 text-white font-semibold text-base px-6 py-3.5 flex items-center justify-center gap-2.5 transition-colors shadow-xs"
          >
            <span>{strings.welcomeEnterBtn}</span>
            <ArrowIcon className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onEnter}
            className="w-full min-h-[42px] rounded-xl text-sm text-[#5C6B62] hover:text-[#1F2D25] hover:bg-[#F4F6F2] transition-colors py-2"
          >
            {strings.welcomeSkipBtn}
          </button>
        </div>

        <p className="text-center text-xs text-[#7B8A81] leading-relaxed">
          {strings.welcomeReassurance}
        </p>
      </div>
    </div>
  );
};
