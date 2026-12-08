import React, { useMemo, useState } from "react";
import { Brain, Calendar, CheckCircle2, ClipboardList, Hourglass, PenLine, Search, Star, Trash2 } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { BrainDumpItem, HistoryEntry } from "../types";

interface HistoryViewProps {
  history: HistoryEntry[];
  brainDumps: BrainDumpItem[];
  onClearHistory: () => void;
  onMoveDumpToTask: (text: string) => void;
  onToggleDumpResolve: (id: string) => void;
  onDeleteDump: (id: string) => void;
}

type FilterType = "all" | "tasks" | "focus" | "dumps";

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  brainDumps,
  onClearHistory,
  onMoveDumpToTask,
  onToggleDumpResolve,
  onDeleteDump,
}) => {
  const { language, strings } = useLanguage();
  const [filter, setFilter] = useState<FilterType>("all");
  const [query, setQuery] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((entry) => {
      if (filter === "tasks" && entry.type !== "task_completed" && entry.type !== "step_completed") {
        return false;
      }
      if (filter === "focus" && entry.type !== "focus_session") return false;
      if (filter === "dumps" && entry.type !== "brain_dump") return false;

      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        (entry.detail && entry.detail.toLowerCase().includes(q))
      );
    });
  }, [history, filter, query]);

  const formatTimestamp = (ts: number) =>
    new Intl.DateTimeFormat(language.code || "ar", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ts));

  const getEntryMeta = (type: HistoryEntry["type"]) => {
    switch (type) {
      case "task_completed":
        return { label: strings.historyTypeTask, icon: CheckCircle2 };
      case "step_completed":
        return { label: strings.historyTypeStep, icon: ClipboardList };
      case "focus_session":
        return { label: strings.historyTypeFocus, icon: Hourglass };
      case "brain_dump":
        return { label: strings.historyTypeDump, icon: Brain };
      case "writing_output":
        return { label: strings.historyTypeWriting, icon: PenLine };
      case "calendar_event":
        return { label: strings.historyTypeCalendar, icon: Calendar };
    }
  };

  const filters: Array<{ id: FilterType; label: string }> = [
    { id: "all", label: strings.historyFilterAll },
    { id: "tasks", label: strings.historyFilterTasks },
    { id: "focus", label: strings.historyFilterFocus },
    { id: "dumps", label: strings.historyFilterDumps },
  ];

  return (
    <div className="space-y-5">
      <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-6 shadow-[0_1px_3px_rgba(28,43,35,0.03)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#1F2D25]">{strings.historyTitle}</h1>
            <p className="text-xs sm:text-sm text-[#5C6B62] mt-1">{strings.historySubtitle}</p>
          </div>

          {history.length > 0 && (
            <div>
              {confirmClear ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearHistory();
                      setConfirmClear(false);
                    }}
                    className="rounded-xl bg-red-600 text-white text-xs font-semibold px-3 py-2 min-h-[36px]"
                  >
                    {strings.historyClearConfirm}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-xl bg-[#F1F4EF] text-[#1F2D25] text-xs font-medium px-3 py-2 min-h-[36px]"
                  >
                    {strings.close}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE2D9] bg-[#F8FAF7] hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-[#5C6B62] text-xs font-medium px-3.5 py-2 transition-colors min-h-[38px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{strings.historyClearBtn}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7B8A81] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={strings.historySearchPlaceholder}
              className="w-full rounded-xl border border-[#DCE2D9] bg-[#F8FAF7] ps-9 pe-3 py-2 text-sm text-[#1F2D25] placeholder:text-[#8B9890] focus:outline-none focus:border-[#46735B] focus:bg-white transition-colors min-h-[42px]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F1F4EF] rounded-xl overflow-x-auto">
            {filters.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                    active
                      ? "bg-white text-[#1F2D25] shadow-xs"
                      : "text-[#5C6B62] hover:text-[#1F2D25]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* History Timeline List */}
        {filteredHistory.length === 0 ? (
          <div className="bg-[#FAFBF9] border border-dashed border-[#DCE2D9] rounded-2xl p-8 text-center">
            <p className="text-sm text-[#7B8A81]">{strings.historyEmpty}</p>
          </div>
        ) : (
          <div className="divide-y divide-[#EFF2EC] border border-[#EAEFEA] rounded-2xl overflow-hidden">
            {filteredHistory.map((entry) => {
              const meta = getEntryMeta(entry.type);
              const Icon = meta.icon;
              return (
                <div
                  key={entry.id}
                  className="flex items-start justify-between gap-3 p-3.5 sm:p-4 bg-white hover:bg-[#FAFBF9] transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#EAF1EC] text-[#46735B] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#7B8A81]">
                        <span className="font-medium text-[#46735B]">{meta.label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{formatTimestamp(entry.createdAt)}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#1F2D25] break-words">
                        {entry.title}
                      </p>
                      {entry.detail && (
                        <p className="text-xs text-[#5C6B62] break-words line-clamp-2">
                          {entry.detail}
                        </p>
                      )}
                    </div>
                  </div>

                  {entry.starsEarned > 0 && (
                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] shrink-0 font-mono-num">
                      <span>+{entry.starsEarned}</span>
                      <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Brain Dump Quick Review */}
      {brainDumps.length > 0 && (
        <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-6 shadow-[0_1px_3px_rgba(28,43,35,0.03)] space-y-3">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-[#46735B]" />
            <h2 className="text-base font-bold text-[#1F2D25]">{strings.brainDumpTitle}</h2>
          </div>

          <ul className="divide-y divide-[#EFF2EC]">
            {brainDumps.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <span
                  className={`text-sm flex-1 min-w-[180px] break-words ${
                    item.resolved ? "line-through text-[#8B9890]" : "text-[#1F2D25]"
                  }`}
                >
                  {item.text}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {!item.resolved && (
                    <button
                      type="button"
                      onClick={() => onMoveDumpToTask(item.text)}
                      className="rounded-lg bg-[#EAF1EC] hover:bg-[#DCE8DF] text-[#2E5440] text-xs font-medium px-2.5 py-1.5 min-h-[34px]"
                    >
                      {strings.brainDumpMoveToTask}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleDumpResolve(item.id)}
                    className="rounded-lg border border-[#DCE2D9] bg-white hover:bg-[#F4F6F2] text-[#35463C] text-xs font-medium px-2.5 py-1.5 min-h-[34px]"
                  >
                    {strings.brainDumpResolve}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDump(item.id)}
                    className="rounded-lg border border-[#DCE2D9] bg-white hover:bg-red-50 text-[#7B8A81] hover:text-red-600 text-xs px-2.5 py-1.5 min-h-[34px]"
                  >
                    {strings.brainDumpDelete}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
