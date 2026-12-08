import React, { useEffect, useRef, useState } from "react";
import { Hourglass, Pause, Play, RotateCcw } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { playCalmChime } from "../utils/chime";

interface FocusTimerCardProps {
  calmChimeEnabled: boolean;
  setCalmChimeEnabled: (val: boolean) => void;
  onSessionComplete: (minutes: number) => void;
}

export const FocusTimerCard: React.FC<FocusTimerCardProps> = ({
  calmChimeEnabled,
  setCalmChimeEnabled,
  onSessionComplete,
}) => {
  const { strings } = useLanguage();
  const [selectedMinutes, setSelectedMinutes] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(5 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [doneBanner, setDoneBanner] = useState(false);

  const endTimeRef = useRef<number | null>(null);
  const sessionMinutesRef = useRef(5);

  useEffect(() => {
    if (!isRunning) {
      endTimeRef.current = null;
      return;
    }

    endTimeRef.current = Date.now() + secondsLeft * 1000;

    const timer = window.setInterval(() => {
      if (!endTimeRef.current) return;
      const remaining = Math.max(0, Math.round((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining <= 0) {
        window.clearInterval(timer);
        setIsRunning(false);
        endTimeRef.current = null;
        setDoneBanner(true);
        if (calmChimeEnabled) {
          playCalmChime();
        }
        onSessionComplete(sessionMinutesRef.current);
      }
    }, 500);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, calmChimeEnabled]);

  const selectPreset = (mins: number) => {
    setIsRunning(false);
    setDoneBanner(false);
    setSelectedMinutes(mins);
    sessionMinutesRef.current = mins;
    setSecondsLeft(mins * 60);
  };

  const handleToggleRun = () => {
    setDoneBanner(false);
    if (secondsLeft <= 0) {
      setSecondsLeft(selectedMinutes * 60);
      sessionMinutesRef.current = selectedMinutes;
    }
    setIsRunning((prev) => !prev);
  };

  const handleAdd5 = () => {
    setDoneBanner(false);
    setSecondsLeft((prev) => prev + 5 * 60);
    sessionMinutesRef.current += 5;
    if (isRunning && endTimeRef.current) {
      endTimeRef.current += 5 * 60 * 1000;
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setDoneBanner(false);
    sessionMinutesRef.current = selectedMinutes;
    setSecondsLeft(selectedMinutes * 60);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const display = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  const presets = [
    { mins: 5, label: strings.timerPreset5 },
    { mins: 15, label: strings.timerPreset15 },
    { mins: 25, label: strings.timerPreset25 },
  ];

  return (
    <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-6 shadow-[0_1px_3px_rgba(28,43,35,0.03)] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Hourglass className="w-5 h-5 text-[#46735B]" />
          <h2 className="text-lg font-bold text-[#1F2D25]">{strings.timerTitle}</h2>
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer text-xs sm:text-sm text-[#4A5950] select-none min-h-[36px]">
          <input
            type="checkbox"
            checked={calmChimeEnabled}
            onChange={(e) => setCalmChimeEnabled(e.target.checked)}
            className="w-4 h-4 rounded accent-[#46735B]"
          />
          <span>{strings.timerCalmChime}</span>
        </label>
      </div>

      {/* Large Tabular Countdown Display */}
      <div className="py-2 text-center">
        <div className="text-5xl sm:text-6xl font-bold text-[#3D6A52] font-mono-num tracking-tight">
          {display}
        </div>
      </div>

      {doneBanner && (
        <div className="bg-[#EAF1EC] border border-[#C9DDD0] text-[#284A38] text-xs sm:text-sm font-medium text-center rounded-xl px-4 py-2.5">
          {strings.timerDoneMsg}
        </div>
      )}

      {/* Presets */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {presets.map((p) => {
          const active = selectedMinutes === p.mins && !isRunning;
          return (
            <button
              key={p.mins}
              type="button"
              onClick={() => selectPreset(p.mins)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${
                active
                  ? "bg-[#EAF1EC] text-[#2E5440] border border-[#BFD5C7]"
                  : "bg-[#F4F6F2] text-[#4A5950] border border-[#E4E8E1] hover:bg-[#EAEFEA]"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Primary Action Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={handleToggleRun}
          className="min-h-[44px] rounded-xl bg-[#46735B] hover:bg-[#3A614C] text-white font-semibold text-sm px-6 py-2.5 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>
            {isRunning
              ? strings.timerPause
              : secondsLeft < selectedMinutes * 60 && secondsLeft > 0
                ? strings.timerResume
                : strings.timerStart}
          </span>
        </button>

        <button
          type="button"
          onClick={handleAdd5}
          className="min-h-[44px] rounded-xl bg-[#F4F6F2] hover:bg-[#EAEFEA] border border-[#E4E8E1] text-[#1F2D25] font-medium text-sm px-4 py-2.5 transition-colors whitespace-nowrap"
        >
          {strings.timerAdd5}
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="min-h-[44px] rounded-xl bg-[#F4F6F2] hover:bg-[#EAEFEA] border border-[#E4E8E1] text-[#4A5950] font-medium text-sm px-4 py-2.5 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{strings.timerReset}</span>
        </button>
      </div>
    </section>
  );
};
