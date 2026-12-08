import React, { useEffect, useMemo, useState } from "react";
import { ClipboardList, Home, Sprout, User } from "lucide-react";
import { LanguageProvider, useLanguage } from "./i18n/LanguageContext";
import { useLocalStorage } from "./hooks/useLocalStorage";
import {
  ActiveTaskSession,
  BrainDumpItem,
  CompanionMessage,
  HistoryEntry,
  NavTab,
  UserPreferences,
} from "./types";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { InstallModal } from "./components/InstallModal";
import { NowTimeCard } from "./components/NowTimeCard";
import { TaskSplitterCard } from "./components/TaskSplitterCard";
import { FocusTimerCard } from "./components/FocusTimerCard";
import { BrainDumpCard } from "./components/BrainDumpCard";
import { CompanionCard } from "./components/CompanionCard";
import { WritingCompanionCard } from "./components/WritingCompanionCard";
import { CalendarCard } from "./components/CalendarCard";
import { HistoryView } from "./components/HistoryView";
import { AccountView } from "./components/AccountView";

const DEFAULT_PREFS: UserPreferences = {
  displayName: "",
  dailyGoal: 3,
  pronounTone: "feminine",
  calmChimeEnabled: true,
  voiceReadEnabled: false,
  clock24Hour: true,
  showSeconds: false,
};

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)").matches : true
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
}

const FocusSpaceApp: React.FC = () => {
  const { strings } = useLanguage();
  const isDesktop = useIsDesktop();

  const [hasSeenWelcome, setHasSeenWelcome] = useLocalStorage<boolean>(
    "focus_space_welcome_seen_v1",
    false
  );
  const [showWelcome, setShowWelcome] = useState<boolean>(!hasSeenWelcome);

  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [installOpen, setInstallOpen] = useState(false);

  const [stars, setStars] = useLocalStorage<number>("focus_space_stars_v1", 0);
  const [prefs, setPrefs] = useLocalStorage<UserPreferences>(
    "focus_space_prefs_v1",
    DEFAULT_PREFS
  );
  const [activeTask, setActiveTask] = useLocalStorage<ActiveTaskSession | null>(
    "focus_space_active_task_v1",
    null
  );
  const [brainDumps, setBrainDumps] = useLocalStorage<BrainDumpItem[]>(
    "focus_space_brain_dumps_v1",
    []
  );
  const [companionMessages, setCompanionMessages] = useLocalStorage<CompanionMessage[]>(
    "focus_space_companion_msgs_v1",
    []
  );
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>(
    "focus_space_history_v1",
    []
  );
  const [externalTaskDraft, setExternalTaskDraft] = useState("");
  const [externalEventText, setExternalEventText] = useState("");

  const addHistoryEntry = (entry: Omit<HistoryEntry, "id" | "createdAt">) => {
    const newEntry: HistoryEntry = {
      ...entry,
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    };
    setHistory((prev) => [newEntry, ...prev].slice(0, 200));
    if (entry.starsEarned > 0) {
      setStars((prev) => prev + entry.starsEarned);
    }
  };

  // Count tasks completed today
  const todayCompletedCount = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const startMs = todayStart.getTime();
    return history.filter(
      (h) => h.type === "task_completed" && h.createdAt >= startMs
    ).length;
  }, [history]);

  const handleEnterApp = () => {
    setHasSeenWelcome(true);
    setShowWelcome(false);
  };

  const handleMoveDumpToTask = (text: string) => {
    setExternalTaskDraft(text);
    setActiveTab("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSendDumpToCalendar = (text: string) => {
    setExternalEventText(text);
    setActiveTab("home");
    window.setTimeout(() => {
      const target =
        document.getElementById("calendar-card-desktop") ||
        document.getElementById("calendar-card-mobile");
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  };

  const handleResetAllData = () => {
    setStars(0);
    setPrefs(DEFAULT_PREFS);
    setActiveTask(null);
    setBrainDumps([]);
    setCompanionMessages([]);
    setHistory([]);
  };

  if (showWelcome) {
    return <WelcomeScreen onEnter={handleEnterApp} />;
  }

  const navItems: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "home", label: strings.navHome, icon: Home },
    { id: "history", label: strings.navHistory, icon: ClipboardList },
    { id: "account", label: strings.navAccount, icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#1F2D25] flex flex-col">
      {/* Top Bar: Clean 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-[#F6F7F4]/95 backdrop-blur-md border-b border-[#E6EAE4]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Mark & App Title */}
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-start"
          >
            <span className="w-9 h-9 rounded-xl bg-[#46735B] text-white flex items-center justify-center shadow-xs shrink-0">
              <Sprout className="w-5 h-5" />
            </span>
            <span className="text-lg sm:text-xl font-bold text-[#2E5440] tracking-tight font-display">
              {strings.appName}
            </span>
          </button>

          {/* Zone 2: Desktop Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "border-[#46735B] text-[#2E5440] font-semibold"
                      : "border-transparent text-[#5C6B62] hover:text-[#1F2D25]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Star Counter & Install Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF6E6] border border-[#F3DFB6] px-3 py-1.5 text-xs sm:text-sm font-bold text-[#92400E] whitespace-nowrap font-mono-num">
              <span aria-hidden="true">⭐</span>
              <span>{stars}</span>
              <span className="font-sans font-semibold">{strings.starUnit}</span>
            </div>

            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="rounded-full bg-white hover:bg-[#EFF2EC] border border-[#DCE2D9] text-[#35463C] text-xs sm:text-sm font-medium px-3.5 py-1.5 transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
            >
              {strings.installBtn}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 md:pb-10">
        {activeTab === "home" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Primary Column (Tasks, Companion, Writing) */}
            <div className="lg:col-span-7 space-y-5">
              <TaskSplitterCard
                activeTask={activeTask}
                setActiveTask={setActiveTask}
                externalTaskDraft={externalTaskDraft}
                clearExternalTaskDraft={() => setExternalTaskDraft("")}
                todayCompletedCount={todayCompletedCount}
                dailyGoal={prefs.dailyGoal}
                pronounTone={prefs.pronounTone}
                onStepCompleted={(taskTitle, stepText) => {
                  addHistoryEntry({
                    type: "step_completed",
                    title: stepText,
                    detail: taskTitle,
                    starsEarned: 1,
                  });
                }}
                onTaskCompleted={(taskTitle) => {
                  addHistoryEntry({
                    type: "task_completed",
                    title: taskTitle,
                    starsEarned: 2,
                  });
                }}
              />

              {!isDesktop && (
                <div className="space-y-5">
                  <FocusTimerCard
                    calmChimeEnabled={prefs.calmChimeEnabled}
                    setCalmChimeEnabled={(val) =>
                      setPrefs((p) => ({ ...p, calmChimeEnabled: val }))
                    }
                    onSessionComplete={(minutes) => {
                      addHistoryEntry({
                        type: "focus_session",
                        title: `${minutes}m`,
                        starsEarned: 1,
                      });
                    }}
                  />

                  <BrainDumpCard
                    items={brainDumps}
                    onAdd={(text) => {
                      const item: BrainDumpItem = {
                        id: `dump_${Date.now()}`,
                        text,
                        createdAt: Date.now(),
                        resolved: false,
                      };
                      setBrainDumps((prev) => [item, ...prev]);
                      addHistoryEntry({
                        type: "brain_dump",
                        title: text,
                        starsEarned: 0,
                      });
                    }}
                    onToggleResolve={(id) =>
                      setBrainDumps((prev) =>
                        prev.map((d) => (d.id === id ? { ...d, resolved: !d.resolved } : d))
                      )
                    }
                    onDelete={(id) =>
                      setBrainDumps((prev) => prev.filter((d) => d.id !== id))
                    }
                    onMoveToTask={handleMoveDumpToTask}
                    onSendToCalendar={handleSendDumpToCalendar}
                  />

                  <NowTimeCard
                    clock24Hour={prefs.clock24Hour}
                    showSeconds={prefs.showSeconds}
                  />

                  <div id="calendar-card-mobile">
                    <CalendarCard
                      externalEventText={externalEventText}
                      clearExternalEventText={() => setExternalEventText("")}
                      onEventAddedToHistory={(summary, dateStr) => {
                        addHistoryEntry({
                          type: "calendar_event",
                          title: summary,
                          detail: dateStr,
                          starsEarned: 1,
                        });
                      }}
                    />
                  </div>
                </div>
              )}

              <CompanionCard
                messages={companionMessages}
                setMessages={setCompanionMessages}
                voiceReadEnabled={prefs.voiceReadEnabled}
                setVoiceReadEnabled={(val) =>
                  setPrefs((p) => ({ ...p, voiceReadEnabled: val }))
                }
                pronounTone={prefs.pronounTone}
              />

              <WritingCompanionCard
                pronounTone={prefs.pronounTone}
                onWritingGenerated={(modeLabel, preview) => {
                  addHistoryEntry({
                    type: "writing_output",
                    title: modeLabel,
                    detail: preview.slice(0, 120),
                    starsEarned: 0,
                  });
                }}
              />
            </div>

            {/* Desktop Right/Secondary Column (Live Time, Timer, Brain Dump, Calendar) */}
            {isDesktop && (
              <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
                <NowTimeCard
                  clock24Hour={prefs.clock24Hour}
                  showSeconds={prefs.showSeconds}
                />

                <FocusTimerCard
                  calmChimeEnabled={prefs.calmChimeEnabled}
                  setCalmChimeEnabled={(val) =>
                    setPrefs((p) => ({ ...p, calmChimeEnabled: val }))
                  }
                  onSessionComplete={(minutes) => {
                    addHistoryEntry({
                      type: "focus_session",
                      title: `${minutes}m`,
                      starsEarned: 1,
                    });
                  }}
                />

                <BrainDumpCard
                  items={brainDumps}
                  onAdd={(text) => {
                    const item: BrainDumpItem = {
                      id: `dump_${Date.now()}`,
                      text,
                      createdAt: Date.now(),
                      resolved: false,
                    };
                    setBrainDumps((prev) => [item, ...prev]);
                    addHistoryEntry({
                      type: "brain_dump",
                      title: text,
                      starsEarned: 0,
                    });
                  }}
                  onToggleResolve={(id) =>
                    setBrainDumps((prev) =>
                      prev.map((d) => (d.id === id ? { ...d, resolved: !d.resolved } : d))
                    )
                  }
                  onDelete={(id) =>
                    setBrainDumps((prev) => prev.filter((d) => d.id !== id))
                  }
                  onMoveToTask={handleMoveDumpToTask}
                  onSendToCalendar={handleSendDumpToCalendar}
                />

                <div id="calendar-card-desktop">
                  <CalendarCard
                    externalEventText={externalEventText}
                    clearExternalEventText={() => setExternalEventText("")}
                    onEventAddedToHistory={(summary, dateStr) => {
                      addHistoryEntry({
                        type: "calendar_event",
                        title: summary,
                        detail: dateStr,
                        starsEarned: 1,
                      });
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "history" && (
          <HistoryView
            history={history}
            brainDumps={brainDumps}
            onClearHistory={() => setHistory([])}
            onMoveDumpToTask={handleMoveDumpToTask}
            onToggleDumpResolve={(id) =>
              setBrainDumps((prev) =>
                prev.map((d) => (d.id === id ? { ...d, resolved: !d.resolved } : d))
              )
            }
            onDeleteDump={(id) =>
              setBrainDumps((prev) => prev.filter((d) => d.id !== id))
            }
          />
        )}

        {activeTab === "account" && (
          <AccountView
            prefs={prefs}
            setPrefs={setPrefs}
            stars={stars}
            onShowWelcome={() => setShowWelcome(true)}
            onResetAllData={handleResetAllData}
          />
        )}

        {/* Quiet encouraging footer */}
        <footer className="mt-8 text-center text-xs text-[#7B8A81] py-2">
          {prefs.displayName ? `${prefs.displayName} — ` : ""}
          {strings.gentleFooterQuote}
        </footer>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (merged from dark screen, styled for light theme, <= 15% height) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E6EAE4]"
      >
        <div className="grid grid-cols-3 h-[60px] max-w-md mx-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? "text-[#46735B] font-semibold" : "text-[#7B8A81]"
                }`}
              >
                <span
                  className={`px-4 py-1 rounded-full transition-colors ${
                    active ? "bg-[#EAF1EC]" : ""
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <InstallModal open={installOpen} onClose={() => setInstallOpen(false)} />
    </div>
  );
};

export default function App() {
  return (
    <LanguageProvider>
      <FocusSpaceApp />
    </LanguageProvider>
  );
}
