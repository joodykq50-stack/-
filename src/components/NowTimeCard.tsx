import React, { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";

interface NowTimeCardProps {
  clock24Hour: boolean;
  showSeconds: boolean;
}

export const NowTimeCard: React.FC<NowTimeCardProps> = ({ clock24Hour, showSeconds }) => {
  const { language, strings } = useLanguage();
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  const formattedTime = new Intl.DateTimeFormat(language.code || "ar", {
    hour: "2-digit",
    minute: "2-digit",
    ...(showSeconds ? { second: "2-digit" } : {}),
    hour12: !clock24Hour,
  }).format(now);

  const formattedDate = new Intl.DateTimeFormat(language.code || "ar", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);

  // Extract friendly city/region from timezone like "Asia/Riyadh" -> "Riyadh"
  const tzLabel = timeZone.includes("/")
    ? timeZone.split("/").slice(1).join(" / ").replace(/_/g, " ")
    : timeZone;

  return (
    <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-5 shadow-[0_1px_3px_rgba(28,43,35,0.03)]">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#EAF1EC] text-[#46735B] flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <h2 className="text-base font-bold text-[#1F2D25]">{strings.nowTimeTitle}</h2>
        </div>
        <span className="text-xs text-[#7B8A81] truncate max-w-[55%]">
          {strings.localTimeSubtitle} · {tzLabel}
        </span>
      </div>

      <div className="bg-[#F6F7F4] border border-[#E9EDE7] rounded-xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-medium text-[#4A5950]">{formattedDate}</span>
        <span className="text-2xl sm:text-3xl font-bold text-[#2E5440] font-mono-num tracking-tight">
          {formattedTime}
        </span>
      </div>
    </section>
  );
};
