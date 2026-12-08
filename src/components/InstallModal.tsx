import React from "react";
import { Download, Smartphone, X } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface InstallModalProps {
  open: boolean;
  onClose: () => void;
}

export const InstallModal: React.FC<InstallModalProps> = ({ open, onClose }) => {
  const { strings } = useLanguage();
  const { isInstallable, install } = usePWAInstall();

  if (!open) return null;

  const handleInstall = async () => {
    const ok = await install();
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white border border-[#E6EAE4] p-6 shadow-lg space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF1EC] text-[#46735B] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-[#1F2D25]">{strings.installModalTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={strings.close}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#5C6B62] hover:bg-[#F1F4EF] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#5C6B62] leading-relaxed">{strings.installModalDesc}</p>

        {isInstallable && (
          <button
            type="button"
            onClick={handleInstall}
            className="w-full min-h-[44px] rounded-xl bg-[#46735B] hover:bg-[#3A614C] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{strings.installOneClick}</span>
          </button>
        )}

        <div className="space-y-2.5 text-xs sm:text-sm text-[#35463C] bg-[#F6F7F4] rounded-2xl p-4 border border-[#E6EAE4]">
          <p className="leading-relaxed">• {strings.installAndroidGuide}</p>
          <p className="leading-relaxed">• {strings.installIOSGuide}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-[#EEF1EC] hover:bg-[#E2E7DF] text-[#1F2D25] font-medium text-sm transition-colors"
        >
          {strings.close}
        </button>
      </div>
    </div>
  );
};
