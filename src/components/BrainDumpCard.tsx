import React, { useState } from "react";
import { ArrowUpRight, Brain, CalendarPlus, Check, Trash2 } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { BrainDumpItem } from "../types";

interface BrainDumpCardProps {
  items: BrainDumpItem[];
  onAdd: (text: string) => void;
  onToggleResolve: (id: string) => void;
  onDelete: (id: string) => void;
  onMoveToTask: (text: string) => void;
  onSendToCalendar?: (text: string) => void;
}

export const BrainDumpCard: React.FC<BrainDumpCardProps> = ({
  items,
  onAdd,
  onToggleResolve,
  onDelete,
  onMoveToTask,
  onSendToCalendar,
}) => {
  const { strings } = useLanguage();
  const [input, setInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setInput("");
  };

  const activeItems = items.filter((item) => !item.resolved).slice(0, 6);

  return (
    <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-6 shadow-[0_1px_3px_rgba(28,43,35,0.03)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-[#46735B]" />
          <h2 className="text-lg font-bold text-[#1F2D25]">{strings.brainDumpTitle}</h2>
        </div>
        <span className="text-xs text-[#7B8A81]">{strings.brainDumpSubtitle}</span>
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={strings.brainDumpPlaceholder}
          className="flex-1 min-h-[46px] rounded-xl border border-[#DCE2D9] bg-[#F8FAF7] px-4 py-2.5 text-sm text-[#1F2D25] placeholder:text-[#8B9890] focus:outline-none focus:border-[#46735B] focus:bg-white transition-colors"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="min-h-[46px] rounded-xl bg-[#F4F6F2] hover:bg-[#E7ECE4] disabled:opacity-60 border border-[#DCE2D9] text-[#1F2D25] font-semibold text-sm px-5 py-2.5 transition-colors whitespace-nowrap shrink-0"
        >
          {strings.brainDumpSave}
        </button>
      </form>

      {activeItems.length > 0 && (
        <ul className="space-y-2 pt-1">
          {activeItems.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAF7] border border-[#EAEFEA] rounded-xl px-3.5 py-2.5"
            >
              <span className="text-sm text-[#1F2D25] flex-1 min-w-[160px] break-words">
                {item.text}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onMoveToTask(item.text)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#EAF1EC] hover:bg-[#DCE8DF] text-[#2E5440] text-xs font-medium px-2.5 py-1.5 transition-colors min-h-[32px]"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>{strings.brainDumpMoveToTask}</span>
                </button>
                {onSendToCalendar && (
                  <button
                    type="button"
                    onClick={() => onSendToCalendar(item.text)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#DCE2D9] hover:bg-[#EAF1EC] text-[#2E5440] text-xs font-medium px-2.5 py-1.5 transition-colors min-h-[32px]"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>{strings.brainDumpSendToCalendar}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleResolve(item.id)}
                  title={strings.brainDumpResolve}
                  className="inline-flex items-center justify-center rounded-lg bg-white border border-[#DCE2D9] hover:bg-[#EAF1EC] text-[#46735B] w-8 h-8 transition-colors"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  title={strings.brainDumpDelete}
                  className="inline-flex items-center justify-center rounded-lg bg-white border border-[#DCE2D9] hover:bg-red-50 text-[#7B8A81] hover:text-red-600 w-8 h-8 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
