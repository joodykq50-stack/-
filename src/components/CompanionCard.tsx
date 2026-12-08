import React, { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, Mic, MicOff, Send } from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { speakText, stopSpeaking, useVoiceInput } from "../hooks/useSpeech";
import { CompanionMessage, PronounTone } from "../types";

interface CompanionCardProps {
  messages: CompanionMessage[];
  setMessages: React.Dispatch<React.SetStateAction<CompanionMessage[]>>;
  voiceReadEnabled: boolean;
  setVoiceReadEnabled: (val: boolean) => void;
  pronounTone: PronounTone;
}

export const CompanionCard: React.FC<CompanionCardProps> = ({
  messages,
  setMessages,
  voiceReadEnabled,
  setVoiceReadEnabled,
  pronounTone,
}) => {
  const { language, strings } = useLanguage();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const { isListening, unsupported, toggleListening } = useVoiceInput(
    language.code,
    (transcript) => {
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    }
  );

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: CompanionMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: Date.now(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: messages.map((m) => ({ role: m.role, text: m.text })),
          userMessage: trimmed,
          languageName: language.name || language.nativeName,
          languageCode: language.code,
          pronounTone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not reach companion.");
      }

      const replyMsg: CompanionMessage = {
        id: `m_${Date.now()}`,
        role: "model",
        text: data.reply,
        timestamp: Date.now(),
      };
      setMessages([...nextMessages, replyMsg]);

      if (voiceReadEnabled) {
        speakText(data.reply, language.code);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error sending message.");
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    stopSpeaking();
    setMessages([]);
    setError(null);
  };

  const starters = [
    { icon: "🧊", label: strings.companionStarterParalysis },
    { icon: "🌪️", label: strings.companionStarterScattered },
    { icon: "💚", label: strings.companionStarterGuilt },
    { icon: "📅", label: strings.companionStarterPlan },
  ];

  return (
    <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-6 shadow-[0_1px_3px_rgba(28,43,35,0.03)] space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-[#46735B]" />
          <h2 className="text-lg font-bold text-[#1F2D25]">{strings.companionTitle}</h2>
        </div>

        <div className="flex items-center gap-4 text-xs sm:text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer text-[#4A5950] select-none min-h-[36px]">
            <input
              type="checkbox"
              checked={voiceReadEnabled}
              onChange={(e) => {
                setVoiceReadEnabled(e.target.checked);
                if (!e.target.checked) stopSpeaking();
              }}
              className="w-4 h-4 rounded accent-[#46735B]"
            />
            <span>{strings.companionVoiceRead}</span>
          </label>

          <button
            type="button"
            onClick={handleNewChat}
            className="text-xs sm:text-sm text-[#4A5950] hover:text-[#1F2D25] underline underline-offset-4 transition-colors min-h-[36px]"
          >
            {strings.companionNewChat}
          </button>
        </div>
      </div>

      {/* Starter Prompt Chips */}
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
        {starters.map((s) => (
          <button
            key={s.label}
            type="button"
            disabled={loading}
            onClick={() => sendMessage(s.label)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E8E1] bg-[#F4F6F2] hover:bg-[#E9EEE6] text-[#35463C] text-xs font-medium px-3.5 py-2 transition-colors min-h-[38px]"
          >
            <span aria-hidden="true">{s.icon}</span>
            <span>{s.label}</span>
          </button>
        ))}
      </div>

      {/* Chat Viewport */}
      <div
        ref={scrollRef}
        className="bg-[#FAFBF9] border border-[#E8ECE5] rounded-2xl p-4 max-h-80 min-h-[190px] overflow-y-auto space-y-3"
      >
        {/* Welcoming message always anchored first */}
        <div className="bg-[#E5ECE6] text-[#1F2D25] rounded-2xl px-4 py-3.5 text-sm leading-relaxed whitespace-pre-line max-w-[92%]">
          {strings.companionWelcomeMsg}
        </div>

        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line max-w-[88%] ${
                m.role === "user"
                  ? "bg-[#46735B] text-white"
                  : "bg-[#E5ECE6] text-[#1F2D25]"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}

        {loading && (
          <div className="inline-flex items-center gap-2 bg-[#E5ECE6] text-[#35463C] rounded-2xl px-4 py-2.5 text-xs">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>{strings.companionThinking}</span>
          </div>
        )}
      </div>

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      {unsupported && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {strings.micUnsupported}
        </p>
      )}

      {/* Input Row */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleListening}
          aria-label={isListening ? strings.micListening : "Voice input"}
          className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
            isListening
              ? "bg-red-50 border-red-300 text-red-600"
              : "bg-[#F4F6F2] border-[#DCE2D9] text-[#4A5950] hover:bg-[#EAEFEA]"
          }`}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isListening ? strings.micListening : strings.companionInputPlaceholder}
          className="flex-1 min-h-[46px] rounded-xl border border-[#DCE2D9] bg-[#F8FAF7] px-4 py-2.5 text-sm text-[#1F2D25] placeholder:text-[#8B9890] focus:outline-none focus:border-[#46735B] focus:bg-white transition-colors"
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="min-h-[46px] rounded-xl bg-[#46735B] hover:bg-[#3A614C] disabled:opacity-60 text-white font-semibold text-sm px-5 py-2.5 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>{strings.companionSend}</span>
        </button>
      </form>
    </section>
  );
};
