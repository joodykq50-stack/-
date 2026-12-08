import React, { useState } from "react";
import { Check, Copy, Loader2, Mic, MicOff, PenLine, Volume2 } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { speakText, useVoiceInput } from "../hooks/useSpeech";
import { PronounTone, WritingMode, WritingTone } from "../types";

interface WritingCompanionCardProps {
  pronounTone: PronounTone;
  onWritingGenerated: (modeLabel: string, preview: string) => void;
}

export const WritingCompanionCard: React.FC<WritingCompanionCardProps> = ({
  pronounTone,
  onWritingGenerated,
}) => {
  const { language, strings } = useLanguage();
  const [mode, setMode] = useState<WritingMode>("email");
  const [tone, setTone] = useState<WritingTone>("friendly");
  const [rawThoughts, setRawThoughts] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const { isListening, unsupported, toggleListening } = useVoiceInput(
    language.code,
    (transcript) => {
      setRawThoughts((prev) => (prev ? `${prev} ${transcript}` : transcript));
    }
  );

  const modes: Array<{ id: WritingMode; icon: string; title: string; desc: string }> = [
    {
      id: "email",
      icon: "📩",
      title: strings.writingModeEmail,
      desc: strings.writingModeEmailDesc,
    },
    {
      id: "organize",
      icon: "🧶",
      title: strings.writingModeOrganize,
      desc: strings.writingModeOrganizeDesc,
    },
    {
      id: "simplify",
      icon: "🔍",
      title: strings.writingModeSimplify,
      desc: strings.writingModeSimplifyDesc,
    },
    {
      id: "start",
      icon: "🚀",
      title: strings.writingModeStart,
      desc: strings.writingModeStartDesc,
    },
  ];

  const tones: Array<{ id: WritingTone; label: string }> = [
    { id: "friendly", label: strings.writingToneFriendly },
    { id: "formal", label: strings.writingToneFormal },
    { id: "concise", label: strings.writingToneConcise },
  ];

  const handleGenerate = async () => {
    const trimmed = rawThoughts.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawThoughts: trimmed,
          mode,
          tone,
          languageName: language.name || language.nativeName,
          languageCode: language.code,
          pronounTone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not generate text.");
      }
      setResult(data.result);
      const selectedModeObj = modes.find((m) => m.id === mode);
      onWritingGenerated(selectedModeObj?.title ?? mode, data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error generating text.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-6 shadow-[0_1px_3px_rgba(28,43,35,0.03)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <PenLine className="w-5 h-5 text-[#46735B]" />
          <h2 className="text-lg font-bold text-[#1F2D25]">{strings.writingTitle}</h2>
        </div>
        <span className="text-xs text-[#7B8A81]">{strings.writingSubtitle}</span>
      </div>

      <p className="text-xs sm:text-sm text-[#5C6B62] leading-relaxed">{strings.writingLead}</p>

      {/* 2x2 Mode Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {modes.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`text-start rounded-2xl p-3.5 border transition-colors min-h-[74px] ${
                active
                  ? "bg-[#EAF1EC] border-[#46735B] text-[#1F2D25]"
                  : "bg-[#F7F8F5] border-[#E4E8E1] text-[#35463C] hover:bg-[#EFF2EC]"
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                <span aria-hidden="true">{m.icon}</span>
                <span>{m.title}</span>
              </div>
              <p className="text-xs text-[#5C6B62] mt-1 leading-relaxed">{m.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Textarea */}
      <textarea
        rows={4}
        value={rawThoughts}
        onChange={(e) => setRawThoughts(e.target.value)}
        placeholder={isListening ? strings.micListening : strings.writingPlaceholder}
        className="w-full rounded-2xl border border-[#DCE2D9] bg-[#FAFBF9] p-4 text-sm text-[#1F2D25] placeholder:text-[#8B9890] focus:outline-none focus:border-[#46735B] focus:bg-white transition-colors resize-y"
      />

      {unsupported && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {strings.micUnsupported}
        </p>
      )}

      {/* Controls: Mic, Tones, Submit */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleListening}
            aria-label={isListening ? strings.micListening : "Voice input"}
            className={`w-10 h-10 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
              isListening
                ? "bg-red-50 border-red-300 text-red-600"
                : "bg-[#F4F6F2] border-[#DCE2D9] text-[#4A5950] hover:bg-[#EAEFEA]"
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {tones.map((t) => {
            const active = tone === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTone(t.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors min-h-[36px] ${
                  active
                    ? "bg-[#46735B] text-white"
                    : "bg-[#F4F6F2] text-[#4A5950] border border-[#E4E8E1] hover:bg-[#EAEFEA]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={loading || !rawThoughts.trim()}
          onClick={handleGenerate}
          className="min-h-[44px] rounded-xl bg-[#46735B] hover:bg-[#3A614C] disabled:opacity-60 text-white font-semibold text-sm px-5 py-2.5 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{strings.writingSubmit}</span>
        </button>
      </div>

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      {/* Result Container */}
      <div className="bg-[#FAFBF9] border border-dashed border-[#DCE2D9] rounded-2xl p-4 sm:p-5 min-h-[110px] flex flex-col justify-center">
        {result ? (
          <div className="space-y-3">
            <div className="text-sm text-[#1F2D25] leading-relaxed whitespace-pre-line">
              {result}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8ECE5]">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#DCE2D9] hover:bg-[#F1F4EF] text-[#1F2D25] text-xs font-medium px-3 py-2 transition-colors min-h-[36px]"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#46735B]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? strings.writingCopied : strings.writingCopy}</span>
              </button>
              <button
                type="button"
                onClick={() => speakText(result, language.code)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#DCE2D9] hover:bg-[#F1F4EF] text-[#1F2D25] text-xs font-medium px-3 py-2 transition-colors min-h-[36px]"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{strings.companionVoiceRead}</span>
              </button>
            </div>
          </div>
        ) : (
          <p className="text-center text-xs sm:text-sm text-[#7B8A81]">{strings.writingResultEmpty}</p>
        )}
      </div>

      <p className="text-center text-xs text-[#7B8A81]">💡 {strings.writingDisclaimer}</p>
    </section>
  );
};
