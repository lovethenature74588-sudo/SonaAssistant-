export type AppView = "assistant" | "memory" | "commands" | "script";

export type AssistantStatus = "idle" | "wake" | "listening" | "processing" | "speaking";

export type DesktopApp = "notepad" | "calculator" | "paint" | "phone" | "explorer" | "settings";

export type VoiceEngine = "gemini" | "browser";

export type GeminiVoiceName = "Kore" | "Zephyr" | "Puck" | "Charon" | "Fenrir";

export type LanguageCode = "hi-IN" | "en-IN";

export type WakePreset = "both" | "saathi" | "suna";

export type AssistantPersona = "sona" | "assistant";

export interface ToolCallRecord {
  id: string;
  name: string;
  args: Record<string, unknown>;
  result: string;
  url?: string;
  app?: DesktopApp | "chrome";
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  toolCalls?: ToolCallRecord[];
  error?: boolean;
}

export interface MemoryFact {
  id: string;
  text: string;
  createdAt: string;
}

export interface SavedCapture {
  id: string;
  name: string;
  type: "screenshot" | "note" | "drawing";
  createdAt: string;
  dataUrl?: string;
  content?: string;
}

export interface AlarmItem {
  id: string;
  time: string; // HH:MM (24-hour)
  label: string;
  enabled: boolean;
  lastTriggeredDate?: string;
}

export interface ContactItem {
  id: string;
  name: string;
  phone: string;
}

export interface SaathiSettings {
  language: LanguageCode;
  voiceEngine: VoiceEngine;
  geminiVoice: GeminiVoiceName;
  autoSpeak: boolean;
  wakeWordEnabled: boolean;
  wakePreset: WakePreset;
  persona: AssistantPersona;
  volume: number; // 0 to 100
  assistantName: string;
}
