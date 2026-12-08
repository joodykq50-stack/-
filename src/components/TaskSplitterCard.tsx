import React, { useState } from "react";
import { Check, Loader2, Puzzle, RotateCcw, Sparkles } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { interpolate } from "../i18n/translations";
import { ActiveTaskSession, PronounTone } from "../types";

interface TaskSplitterCardProps {
  activeTask: ActiveTaskSession | null;
  setActiveTask: (task: ActiveTaskSession | null) => void;
  externalTaskDraft: string;
  clearExternalTaskDraft: () => void;
  todayCompletedCount: number;
  dailyGoal: number;
  pronounTone: PronounTone;
  onStepCompleted: (taskTitle: string, stepText: string) => void;
  onTaskCompleted: (taskTitle: string) => void;
}

export const TaskSplitterCard: React.FC<TaskSplitterCardProps> = ({
  activeTask,
  setActiveTask,
  externalTaskDraft,
  clearExternalTaskDraft,
  todayCompletedCount,
  dailyGoal,
  pronounTone,
  onStepCompleted,
  onTaskCompleted,
}) => {
  const { language, strings } = useLanguage();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justCompletedTitle, setJustCompletedTitle] = useState<string | null>(null);

  // Sync draft sent from Brain Dump card
  React.useEffect(() => {
    if (externalTaskDraft) {
      setInput(externalTaskDraft);
      clearExternalTaskDraft();
      setJustCompletedTitle(null);
    }
  }, [externalTaskDraft, clearExternalTaskDraft]);

  const progressPct = Math.min(100, Math.round((todayCompletedCount / Math.max(1, dailyGoal)) * 100));
  const remaining = Math.max(0, dailyGoal - todayCompletedCount);

  const splitTask = async (taskText: string) => {
    const trimmed = taskText.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    setJustCompletedTitle(null);

    try {
      const res = await fetch("/api/split-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: trimmed,
          languageName: language.name || language.nativeName,
          languageCode: language.code,
          pronounTone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not split task.");
      }

      setActiveTask({
        id: `task_${Date.now()}`,
        taskTitle: trimmed,
        encouragingIntro: data.encouragingIntro || "",
        steps: data.steps,
        currentStepIndex: 0,
        completedSteps: [],
        createdAt: Date.now(),
      });
      setInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error splitting task.");
    } finally {
      setLoading(false);
    }
  };

  const handleStepDone = () => {
    if (!activeTask) return;
    const currentStep = activeTask.steps[activeTask.currentStepIndex];
    onStepCompleted(activeTask.taskTitle, currentStep);

    const nextIdx = activeTask.currentStepIndex + 1;
    if (nextIdx >= activeTask.steps.length) {
      const finishedTitle = activeTask.taskTitle;
      setActiveTask(null);
      setJustCompletedTitle(finishedTitle);
      onTaskCompleted(finishedTitle);
    } else {
      setActiveTask({
        ...activeTask,
        currentStepIndex: nextIdx,
        completedSteps: [...activeTask.completedSteps, currentStep],
      });
    }
  };

  const handleSimplifyCurrentStep = async () => {
    if (!activeTask || loading) return;
    const currentStep = activeTask.steps[activeTask.currentStepIndex];
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/split-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: activeTask.taskTitle,
          simplifyStep: currentStep,
          languageName: language.name || language.nativeName,
          languageCode: language.code,
          pronounTone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not simplify step.");
      }

      const updatedSteps = [...activeTask.steps];
      updatedSteps.splice(activeTask.currentStepIndex, 1, ...data.steps);
      setActiveTask({
        ...activeTask,
        encouragingIntro: data.encouragingIntro || activeTask.encouragingIntro,
        steps: updatedSteps,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error simplifying step.");
    } finally {
      setLoading(false);
    }
  };

  const suggestions = [
    { icon: "🧹", label: strings.taskChipRoom },
    { icon: "📚", label: strings.taskChipStudy },
    { icon: "📩", label: strings.taskChipMessages },
    { icon: "🚿", label: strings.taskChipSelfCare },
  ];

  return (
    <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-6 shadow-[0_1px_3px_rgba(28,43,35,0.03)] space-y-5">
      {/* Gentle Daily Progress Strip (merged from dark version, calm light aesthetic) */}
      <div className="bg-[#F7F9F5] border border-[#E7ECE4] rounded-xl p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-1.5 font-semibold text-[#2E5440]">
            <Sparkles className="w-3.5 h-3.5 text-[#46735B]" />
            <span>{strings.dailyProgressTitle}</span>
          </div>
          <div className="flex items-center gap-2 font-mono-num">
            <span className="font-bold text-[#1F2D25]">
              {interpolate(strings.dailyProgressCount, {
                count: todayCompletedCount,
                goal: dailyGoal,
              })}
            </span>
            <span className="text-xs text-[#7B8A81]">({progressPct}%)</span>
          </div>
        </div>
        <div className="w-full h-2 bg-[#E3E9E0] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#46735B] rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <p className="text-xs text-[#5C6B62]">
          {remaining === 0
            ? strings.dailyProgressComplete
            : interpolate(strings.dailyProgressRemaining, { remaining })}
        </p>
      </div>

      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Puzzle className="w-5 h-5 text-[#46735B]" />
          <h2 className="text-lg font-bold text-[#1F2D25]">{strings.taskSplitterTitle}</h2>
        </div>
        <span className="text-xs text-[#7B8A81]">{strings.taskSplitterSubtitle}</span>
      </div>

      {/* Completion State */}
      {justCompletedTitle && !activeTask && (
        <div className="bg-[#EAF1EC] border border-[#C9DDD0] rounded-2xl p-5 text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-[#46735B] text-white flex items-center justify-center mx-auto">
            <Check className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#1F2D25]">{strings.taskCompleteTitle}</h3>
            <p className="text-xs text-[#4A5950]">
              {justCompletedTitle} — {strings.taskCompleteSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setJustCompletedTitle(null)}
            className="inline-flex items-center justify-center rounded-xl bg-[#46735B] hover:bg-[#3A614C] text-white text-sm font-medium px-4 py-2 transition-colors min-h-[40px]"
          >
            {strings.taskNewBtn}
          </button>
        </div>
      )}

      {/* Active Single-Step Focus Card */}
      {activeTask ? (
        <div className="bg-[#F6F8F4] border border-[#DCE4D8] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C6B62]">
            <span className="font-semibold text-[#2E5440]">{activeTask.taskTitle}</span>
            <span className="font-mono-num">
              {interpolate(strings.taskStepLabel, {
                step: activeTask.currentStepIndex + 1,
                total: activeTask.steps.length,
              })}
            </span>
          </div>

          {activeTask.encouragingIntro && (
            <p className="text-xs text-[#5C6B62]">{activeTask.encouragingIntro}</p>
          )}

          <div className="bg-white border border-[#E6EAE4] rounded-xl p-4 sm:p-5">
            <p className="text-base sm:text-lg font-semibold text-[#1F2D25] leading-relaxed">
              {activeTask.steps[activeTask.currentStepIndex]}
            </p>
          </div>

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleStepDone}
              disabled={loading}
              className="flex-1 min-w-[170px] min-h-[44px] rounded-xl bg-[#46735B] hover:bg-[#3A614C] text-white font-semibold text-sm px-4 py-2.5 flex items-center justify-center gap-2 transition-colors"
            >
              <span>{strings.taskDoneNextBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleSimplifyCurrentStep}
              disabled={loading}
              className="min-h-[44px] rounded-xl border border-[#D4DDD1] bg-white hover:bg-[#F1F4EF] text-[#35463C] font-medium text-xs sm:text-sm px-3.5 py-2.5 flex items-center justify-center gap-1.5 transition-colors"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{strings.taskTooHardBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTask(null)}
              className="min-h-[44px] rounded-xl text-xs text-[#6A7970] hover:text-[#1F2D25] hover:bg-[#EAEFEA] px-3 py-2 flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{strings.taskResetBtn}</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Input Form matching Light Screenshot */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              splitTask(input);
            }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={strings.taskSplitterPlaceholder}
              className="flex-1 min-h-[46px] rounded-xl border border-[#DCE2D9] bg-[#F8FAF7] px-4 py-2.5 text-sm text-[#1F2D25] placeholder:text-[#8B9890] focus:outline-none focus:border-[#46735B] focus:bg-white transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="min-h-[46px] rounded-xl bg-[#46735B] hover:bg-[#3A614C] disabled:opacity-60 text-white font-semibold text-sm px-5 py-2.5 flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? strings.taskSplitterLoading : strings.taskSplitterBtn}</span>
            </button>
          </form>

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          {/* Quick Suggestion Chips */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            {suggestions.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={loading}
                onClick={() => splitTask(item.label)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E8E1] bg-[#F4F6F2] hover:bg-[#E9EEE6] text-[#35463C] text-xs font-medium px-3.5 py-2 transition-colors min-h-[38px]"
              >
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
};
