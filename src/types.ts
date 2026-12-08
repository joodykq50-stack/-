export type NavTab = "home" | "history" | "account";

export type PronounTone = "feminine" | "masculine" | "neutral";

export type WritingMode = "email" | "organize" | "simplify" | "start";

export type WritingTone = "friendly" | "formal" | "concise";

export interface ActiveTaskSession {
  id: string;
  taskTitle: string;
  encouragingIntro: string;
  steps: string[];
  currentStepIndex: number;
  completedSteps: string[];
  createdAt: number;
}

export interface BrainDumpItem {
  id: string;
  text: string;
  createdAt: number;
  resolved: boolean;
}

export interface CompanionMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: number;
}

export interface HistoryEntry {
  id: string;
  type: "task_completed" | "step_completed" | "focus_session" | "brain_dump" | "writing_output";
  title: string;
  detail?: string;
  starsEarned: number;
  createdAt: number;
}

export interface UserPreferences {
  displayName: string;
  dailyGoal: number;
  pronounTone: PronounTone;
  calmChimeEnabled: boolean;
  voiceReadEnabled: boolean;
  clock24Hour: boolean;
  showSeconds: boolean;
}
