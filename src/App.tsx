import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlarmClock,
  ArrowUp,
  ExternalLink,
  Flashlight,
  Mic,
  MicOff,
  PanelRight,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  AlarmItem,
  AppView,
  AssistantStatus,
  ChatMessage,
  ContactItem,
  DesktopApp,
  MemoryFact,
  SaathiSettings,
  SavedCapture,
  ToolCallRecord,
} from "./types";
import { EXIT_COMMANDS, STOP_ALL_COMMANDS, getWakeRegex } from "./data/saathiScript";
import { VoiceOrb } from "./components/VoiceOrb";
import { ToolDrawer } from "./components/ToolDrawer";
import { MemoryView } from "./components/MemoryView";
import { CommandsView } from "./components/CommandsView";
import { ScriptView } from "./components/ScriptView";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { createWorkspaceSnapshotDataUrl } from "./utils/snapshot";

/* ---------------- Browser SpeechRecognition Typing ---------------- */
interface BrowserSpeechRecognitionEvent {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface VoiceErrorState {
  title: string;
  message: string;
  steps?: string[];
  showOpenTab?: boolean;
  showRetry?: boolean;
  isPermissionDenied?: boolean;
}

function isInsideIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function buildPermissionDeniedError(): VoiceErrorState {
  const inIframe = isInsideIframe();
  const isAndroid =
    typeof navigator !== "undefined" && /android/i.test(navigator.userAgent);
  const isIOS =
    typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

  if (inIframe) {
    return {
      title: "Microphone blocked in this embedded view",
      message:
        "Preview frames often block Chrome microphone access. Open Sona directly in a new Chrome tab, then allow the mic.",
      showOpenTab: true,
      showRetry: true,
      isPermissionDenied: true,
    };
  }

  if (isAndroid) {
    return {
      title: "Microphone permission denied",
      message: "Chrome needs microphone access to hear your voice. Follow these steps:",
      steps: [
        "Tap the Tune / Lock icon next to the address bar at the top.",
        "Tap Permissions → Microphone → Allow.",
        "If it is still blocked, check Android Settings → Apps → Chrome → Permissions → Microphone → Allow.",
        "Come back here and tap Try Mic Again (or refresh the page).",
      ],
      showRetry: true,
      isPermissionDenied: true,
    };
  }

  if (isIOS) {
    return {
      title: "Microphone permission denied",
      message: "Allow microphone access for this site in Safari/Chrome:",
      steps: [
        "Open iPhone Settings → Safari (or Chrome) → Microphone → Allow.",
        "Tap the AA / Tune icon in the address bar → Website Settings → Microphone → Allow.",
        "Come back and tap Try Mic Again.",
      ],
      showRetry: true,
      isPermissionDenied: true,
    };
  }

  return {
    title: "Microphone permission denied",
    message: "Allow microphone access in your browser site settings and try again:",
    steps: [
      "Click the Tune / Lock icon on the left side of the address bar.",
      "Set Microphone to Allow.",
      "Click Try Mic Again (or reload this tab).",
    ],
    showRetry: true,
    isPermissionDenied: true,
  };
}

/* ---------------- Storage Helpers ---------------- */
const STORAGE_KEYS = {
  memory: "saathi_memory_v1",
  messages: "saathi_messages_v1",
  settings: "sona_settings_v2",
  captures: "saathi_captures_v1",
  notepad: "saathi_notepad_v1",
  alarms: "saathi_alarms_v1",
  contacts: "saathi_contacts_v1",
};

const DEFAULT_SETTINGS: SaathiSettings = {
  language: "hi-IN",
  voiceEngine: "gemini",
  geminiVoice: "Kore",
  autoSpeak: true,
  wakeWordEnabled: true,
  wakePreset: "suna",
  persona: "sona",
  volume: 85,
  assistantName: "Sona",
};

const INITIAL_WELCOME: ChatMessage = {
  id: "welcome-msg",
  role: "assistant",
  text: "Hey! Main Sona hoon, tumhari AI companion. Kaisa raha aaj ka din? Koi kaam ho — torch, alarm, Google search, ya bas baatein karni ho — main sun rahi hoon!",
  timestamp: new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }),
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function playAlarmChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const tones = [659.25, 880, 659.25];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + idx * 0.22 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.22 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.22);
      osc.stop(ctx.currentTime + idx * 0.22 + 0.22);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {
    // Ignore audio context block
  }
}

const STARTER_PROMPTS = [
  "Sona torch on karo",
  "Subah 7 baje ka alarm laga do",
  "Calculator khol do",
  "Google par Jaipur weather search karo",
];

export default function App() {
  const [view, setView] = useState<AppView>("assistant");
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    readStorage<ChatMessage[]>(STORAGE_KEYS.messages, [INITIAL_WELCOME])
  );
  const [memoryFacts, setMemoryFacts] = useState<MemoryFact[]>(() =>
    readStorage<MemoryFact[]>(STORAGE_KEYS.memory, [])
  );
  const [settings, setSettings] = useState<SaathiSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage<Partial<SaathiSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [captures, setCaptures] = useState<SavedCapture[]>(() =>
    readStorage<SavedCapture[]>(STORAGE_KEYS.captures, [])
  );
  const [notepadText, setNotepadText] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.notepad, "")
  );
  const [alarms, setAlarms] = useState<AlarmItem[]>(() =>
    readStorage<AlarmItem[]>(STORAGE_KEYS.alarms, [])
  );
  const [contacts, setContacts] = useState<ContactItem[]>(() =>
    readStorage<ContactItem[]>(STORAGE_KEYS.contacts, [])
  );

  const [activeApp, setActiveApp] = useState<DesktopApp>("phone");
  const [isDrawerOpenMobile, setIsDrawerOpenMobile] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [ringingAlarm, setRingingAlarm] = useState<AlarmItem | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [status, setStatus] = useState<AssistantStatus>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceError, setVoiceError] = useState<VoiceErrorState | null>(null);

  const [typingCountdown, setTypingCountdown] = useState<number | null>(null);
  const [pendingTypedText, setPendingTypedText] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const meterStreamRef = useRef<MediaStream | null>(null);
  const torchTrackRef = useRef<MediaStreamTrack | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const awaitingCommandAfterWakeRef = useRef(false);
  const voiceActiveRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const isBusyRef = useRef(false);
  const isMobileRef = useRef(
    typeof navigator !== "undefined" && /android|iphone|ipad|ipod/i.test(navigator.userAgent)
  );

  const settingsRef = useRef(settings);
  const memoryRef = useRef(memoryFacts);
  const messagesRef = useRef(messages);
  const contactsRef = useRef(contacts);
  const activeAppRef = useRef(activeApp);

  useEffect(() => {
    settingsRef.current = settings;
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    memoryRef.current = memoryFacts;
    localStorage.setItem(STORAGE_KEYS.memory, JSON.stringify(memoryFacts));
  }, [memoryFacts]);

  useEffect(() => {
    messagesRef.current = messages;
    localStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.captures, JSON.stringify(captures));
  }, [captures]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.notepad, JSON.stringify(notepadText));
  }, [notepadText]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.alarms, JSON.stringify(alarms));
  }, [alarms]);

  useEffect(() => {
    contactsRef.current = contacts;
    localStorage.setItem(STORAGE_KEYS.contacts, JSON.stringify(contacts));
  }, [contacts]);

  useEffect(() => {
    activeAppRef.current = activeApp;
  }, [activeApp]);

  // Auto-clear permission error as soon as the user enables microphone in Chrome settings
  useEffect(() => {
    if (!navigator.permissions?.query) return;
    let active = true;
    let permissionStatus: PermissionStatus | null = null;
    navigator.permissions
      .query({ name: "microphone" as PermissionName })
      .then((statusObj) => {
        if (!active) return;
        permissionStatus = statusObj;
        const handleChange = () => {
          if (statusObj.state === "granted") {
            setVoiceError((prev) => (prev?.isPermissionDenied ? null : prev));
          }
        };
        statusObj.addEventListener?.("change", handleChange);
        statusObj.onchange = handleChange;
      })
      .catch(() => {
        // Permissions API not supported for microphone in some browsers
      });
    return () => {
      active = false;
      if (permissionStatus) {
        permissionStatus.onchange = null;
      }
    };
  }, []);

  // Live alarm clock check (every 10 seconds)
  useEffect(() => {
    const checkAlarms = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const todayKey = now.toISOString().slice(0, 10);

      setAlarms((prev) => {
        let triggered: AlarmItem | null = null;
        const next = prev.map((alarm) => {
          if (alarm.enabled && alarm.time === hhmm && alarm.lastTriggeredDate !== todayKey) {
            triggered = alarm;
            return { ...alarm, lastTriggeredDate: todayKey };
          }
          return alarm;
        });
        if (triggered) {
          setRingingAlarm(triggered);
          playAlarmChime();
        }
        return triggered ? next : prev;
      });
    };

    const timer = window.setInterval(checkAlarms, 10000);
    return () => window.clearInterval(timer);
  }, []);

  // Toggle hardware camera torch when supported + screen flashlight state
  const toggleTorch = useCallback(async (next: boolean) => {
    setTorchOn(next);
    if (!next) {
      if (torchTrackRef.current) {
        try {
          await torchTrackRef.current.applyConstraints({
            advanced: [{ torch: false } as MediaTrackConstraintSet],
          });
        } catch {
          // Ignore
        }
        torchTrackRef.current.stop();
        torchTrackRef.current = null;
      }
      return;
    }

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        const track = stream.getVideoTracks()[0];
        if (track) {
          const capabilities = track.getCapabilities?.() as { torch?: boolean } | undefined;
          if (capabilities?.torch) {
            await track.applyConstraints({
              advanced: [{ torch: true } as MediaTrackConstraintSet],
            });
            torchTrackRef.current = track;
          } else {
            track.stop();
          }
        }
      } catch {
        // Screen flashlight overlay serves as reliable fallback
      }
    }
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status, interimTranscript]);

  /* ---------------- Audio Stop & Speech Output ---------------- */
  const unlockAudio = useCallback(() => {
    try {
      if (!audioPlayerRef.current) {
        audioPlayerRef.current = new Audio();
      }
      const el = audioPlayerRef.current;
      el.muted = true;
      el.src =
        "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
      el.play()
        .then(() => {
          el.pause();
          el.muted = false;
        })
        .catch(() => {
          el.muted = false;
        });
    } catch {
      // Ignore unlock failures
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    isSpeakingRef.current = false;
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setStatus((prev) => (prev === "speaking" ? (voiceActiveRef.current ? "wake" : "idle") : prev));
  }, []);

  const speakWithBrowser = useCallback((text: string, lang: string): Promise<void> => {
    return new Promise((resolve) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        resolve();
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase())) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("hi")) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("en-in"));
      if (preferred) utterance.voice = preferred;
      utterance.rate = 1;
      utterance.volume = Math.max(0, Math.min(1, settingsRef.current.volume / 100));
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      window.speechSynthesis.speak(utterance);
    });
  }, []);

  const speak = useCallback(
    async (text: string) => {
      stopSpeaking();
      const currentSettings = settingsRef.current;
      if (currentSettings.volume <= 0) {
        setStatus(voiceActiveRef.current ? (currentSettings.wakeWordEnabled ? "wake" : "listening") : "idle");
        return;
      }
      isSpeakingRef.current = true;
      setStatus("speaking");

      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore
        }
      }

      try {
        if (currentSettings.voiceEngine === "gemini") {
          const resp = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text,
              voice: currentSettings.geminiVoice,
              language: currentSettings.language,
            }),
          });
          if (resp.ok) {
            const data = (await resp.json()) as { audioBase64?: string; mimeType?: string };
            if (data.audioBase64) {
              const played = await new Promise<boolean>((resolve) => {
                if (!audioPlayerRef.current) {
                  audioPlayerRef.current = new Audio();
                }
                const audio = audioPlayerRef.current;
                audio.muted = false;
                audio.src = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
                audio.volume = Math.max(0, Math.min(1, currentSettings.volume / 100));
                audio.onended = () => resolve(true);
                audio.onerror = () => resolve(false);
                audio.play().catch(() => resolve(false));
              });
              if (played) {
                return;
              }
            }
          }
        }
        await speakWithBrowser(text, currentSettings.language);
      } catch {
        await speakWithBrowser(text, currentSettings.language);
      } finally {
        isSpeakingRef.current = false;
        setStatus(
          voiceActiveRef.current
            ? settingsRef.current.wakeWordEnabled && !awaitingCommandAfterWakeRef.current
              ? "wake"
              : "listening"
            : "idle"
        );
      }
    },
    [speakWithBrowser, stopSpeaking]
  );

  /* ---------------- Mic Amplitude Meter ---------------- */
  const stopMicMeter = useCallback(() => {
    if (meterRafRef.current !== null) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (meterStreamRef.current) {
      meterStreamRef.current.getTracks().forEach((t) => t.stop());
      meterStreamRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startMicMeter = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      meterStreamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const buffer = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        if (!meterStreamRef.current) {
          ctx.close().catch(() => {});
          return;
        }
        analyser.getByteFrequencyData(buffer);
        let sum = 0;
        for (let i = 0; i < buffer.length; i += 1) {
          sum += buffer[i];
        }
        const avg = sum / buffer.length / 180;
        setAudioLevel(Math.min(1, avg));
        meterRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Permission handled by SpeechRecognition error callback
    }
  }, []);

  /* ---------------- Snapshot & Auto-Type Effects ---------------- */
  const takeWorkspaceSnapshot = useCallback(() => {
    const dataUrl = createWorkspaceSnapshotDataUrl(
      messagesRef.current,
      memoryRef.current.length,
      activeAppRef.current
    );
    if (!dataUrl) return;
    const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
    const capture: SavedCapture = {
      id: `shot-${Date.now()}`,
      name: `screenshot_${stamp}.png`,
      type: "screenshot",
      createdAt: nowTimeLabel(),
      dataUrl,
    };
    setCaptures((prev) => [capture, ...prev]);
    setActiveApp("explorer");
  }, []);

  const runAutoType = useCallback((textToType: string) => {
    setActiveApp("notepad");
    setPendingTypedText(textToType);
    setTypingCountdown(3);
  }, []);

  useEffect(() => {
    if (typingCountdown === null || !pendingTypedText) return;
    if (typingCountdown > 0) {
      const timer = window.setTimeout(() => setTypingCountdown((c) => (c !== null ? c - 1 : null)), 1000);
      return () => window.clearTimeout(timer);
    }

    // Type character by character into Notepad (matching pyautogui write interval=0.02)
    let index = 0;
    const toType = pendingTypedText;
    setTypingCountdown(null);
    setNotepadText((prev) => (prev ? `${prev}\n` : ""));
    const interval = window.setInterval(() => {
      if (index >= toType.length) {
        window.clearInterval(interval);
        setPendingTypedText(null);
        return;
      }
      const ch = toType[index];
      setNotepadText((prev) => prev + ch);
      index += 1;
    }, 24);

    return () => window.clearInterval(interval);
  }, [typingCountdown, pendingTypedText]);

  /* ---------------- Stop Voice Session ---------------- */
  const stopVoice = useCallback(() => {
    voiceActiveRef.current = false;
    awaitingCommandAfterWakeRef.current = false;
    setVoiceActive(false);
    setInterimTranscript("");
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    stopMicMeter();
    setStatus("idle");
  }, [stopMicMeter]);

  /* ---------------- Turn Everything Off ---------------- */
  const turnEverythingOff = useCallback(() => {
    // Stop microphone
    stopVoice();

    // Stop Sona / Saathi speaking
    stopSpeaking();

    // Mute volume
    setSettings((prev) => ({ ...prev, volume: 0 }));

    // Turn flashlight / torch off
    toggleTorch(false);

    // Dismiss any ringing alarm and clear voice banner
    setRingingAlarm(null);
    setVoiceError(null);
    setInterimTranscript("");

    setMessages((prev) => [
      ...prev,
      {
        id: `stop-${Date.now()}`,
        role: "assistant",
        text: "Everything stopped.",
        timestamp: nowTimeLabel(),
      },
    ]);
  }, [stopSpeaking, stopVoice, toggleTorch]);

  /* ---------------- Send Command to Gemini Server ---------------- */
  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isBusyRef.current) return;

      if (STOP_ALL_COMMANDS.has(trimmed.toLowerCase())) {
        turnEverythingOff();
        return;
      }

      if (EXIT_COMMANDS.has(trimmed.toLowerCase())) {
        stopVoice();
        const byeMsg: ChatMessage = {
          id: `sys-${Date.now()}`,
          role: "assistant",
          text: "Theek hai, phir milenge.",
          timestamp: nowTimeLabel(),
        };
        setMessages((prev) => [...prev, byeMsg]);
        if (settingsRef.current.autoSpeak) {
          await speak(byeMsg.text);
        }
        return;
      }

      isBusyRef.current = true;
      setInputValue("");
      setInterimTranscript("");
      setVoiceError(null);
      setStatus("processing");

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        text: trimmed,
        timestamp: nowTimeLabel(),
      };
      setMessages((prev) => [...prev, userMsg]);

      try {
        const historyPayload = messagesRef.current.slice(-10).map((m) => ({
          role: m.role,
          text: m.text,
        }));

        const resp = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
            memory: memoryRef.current.map((f) => f.text),
            contacts: contactsRef.current.map((c) => ({ name: c.name, phone: c.phone })),
            volume: settingsRef.current.volume,
            language: settingsRef.current.language,
            persona: settingsRef.current.persona,
            localTime: new Date().toLocaleString("en-IN"),
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        });

        const data = (await resp.json()) as {
          reply?: string;
          toolCalls?: ToolCallRecord[];
          addedFacts?: string[];
          openAppTarget?: DesktopApp | "chrome" | null;
          typedText?: string | null;
          triggerScreenshot?: boolean;
          torchState?: boolean | null;
          nextVolume?: number | null;
          newAlarm?: { time: string; label: string } | null;
          error?: string;
        };

        if (!resp.ok) {
          throw new Error(data.error || "Unable to reach Sona server.");
        }

        const assistantText = data.reply || "Ho gaya.";
        const assistantMsg: ChatMessage = {
          id: `asst-${Date.now()}`,
          role: "assistant",
          text: assistantText,
          timestamp: nowTimeLabel(),
          toolCalls: data.toolCalls,
        };
        setMessages((prev) => [...prev, assistantMsg]);

        // Sync memory updates
        if (data.addedFacts && data.addedFacts.length > 0) {
          const timestamp = new Date().toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
          setMemoryFacts((prev) => [
            ...prev,
            ...data.addedFacts!.map((fact, idx) => ({
              id: `mem-${Date.now()}-${idx}`,
              text: fact,
              createdAt: timestamp,
            })),
          ]);
        }

        // Open requested desktop workspace app
        if (data.openAppTarget && data.openAppTarget !== "chrome") {
          setActiveApp(data.openAppTarget);
          if (window.innerWidth < 1024) {
            setIsDrawerOpenMobile(true);
          }
        }

        if (data.typedText) {
          runAutoType(data.typedText);
          if (window.innerWidth < 1024) {
            setIsDrawerOpenMobile(true);
          }
        }

        if (data.triggerScreenshot) {
          window.setTimeout(() => takeWorkspaceSnapshot(), 150);
          if (window.innerWidth < 1024) {
            setIsDrawerOpenMobile(true);
          }
        }

        if (typeof data.torchState === "boolean") {
          toggleTorch(data.torchState);
        }

        if (typeof data.nextVolume === "number") {
          setSettings((prev) => ({ ...prev, volume: data.nextVolume! }));
        }

        if (data.newAlarm) {
          setAlarms((prev) => [
            ...prev,
            {
              id: `alm-${Date.now()}`,
              time: data.newAlarm!.time,
              label: data.newAlarm!.label,
              enabled: true,
            },
          ]);
        }

        if (settingsRef.current.autoSpeak) {
          await speak(assistantText);
        } else {
          setStatus(voiceActiveRef.current ? (settingsRef.current.wakeWordEnabled ? "wake" : "listening") : "idle");
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Something went wrong.";
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            text: message,
            timestamp: nowTimeLabel(),
            error: true,
          },
        ]);
        setStatus(voiceActiveRef.current ? (settingsRef.current.wakeWordEnabled ? "wake" : "listening") : "idle");
      } finally {
        isBusyRef.current = false;
      }
    },
    [runAutoType, speak, stopVoice, takeWorkspaceSnapshot, toggleTorch, turnEverythingOff]
  );

  /* ---------------- Start SpeechRecognition Loop ---------------- */
  const startVoice = useCallback(async () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError({
        title: "Voice recognition not supported",
        message: "This browser does not support voice recognition. Open in Chrome or Edge, or type below.",
        showOpenTab: isInsideIframe(),
      });
      return;
    }

    if (!window.isSecureContext) {
      setVoiceError({
        title: "Secure (HTTPS) link required",
        message: "Chrome only allows microphone access over HTTPS. Open the HTTPS app URL and try again.",
        showOpenTab: true,
      });
      return;
    }

    stopSpeaking();
    unlockAudio();
    setVoiceError(null);

    // Check current mic permission state first and prompt via getUserMedia when needed,
    // releasing tracks immediately so Android SpeechRecognition never loses mic hardware.
    let permState: PermissionState | "unknown" = "unknown";
    if (navigator.permissions?.query) {
      try {
        const perm = await navigator.permissions.query({
          name: "microphone" as PermissionName,
        });
        permState = perm.state;
      } catch {
        permState = "unknown";
      }
    }

    if (permState === "denied") {
      setVoiceError(buildPermissionDeniedError());
      return;
    }

    if (permState !== "granted" && navigator.mediaDevices?.getUserMedia) {
      try {
        const probeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        probeStream.getTracks().forEach((track) => track.stop());
        if (isMobileRef.current) {
          await new Promise((resolve) => window.setTimeout(resolve, 140));
        }
      } catch (err) {
        const errName = err instanceof Error ? err.name : "";
        if (errName === "NotAllowedError" || errName === "PermissionDeniedError" || errName === "SecurityError") {
          setVoiceError(buildPermissionDeniedError());
          return;
        }
        if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
          setVoiceError({
            title: "No microphone found",
            message: "Connect a microphone or headset and tap Try Mic Again.",
            showRetry: true,
          });
          return;
        }
        if (errName === "NotReadableError" || errName === "TrackStartError") {
          setVoiceError({
            title: "Microphone is busy",
            message: "Another app (call, recorder, or video app) is using your mic. Close it and try again.",
            showRetry: true,
          });
          return;
        }
      }
    }

    voiceActiveRef.current = true;
    setVoiceActive(true);
    setStatus(settingsRef.current.wakeWordEnabled ? "wake" : "listening");

    // On mobile Android/iOS, holding an active getUserMedia stream blocks SpeechRecognition
    if (!isMobileRef.current) {
      startMicMeter();
    }

    const startInstance = () => {
      if (!voiceActiveRef.current) return;
      if (isSpeakingRef.current || isBusyRef.current) {
        window.setTimeout(() => {
          if (voiceActiveRef.current) startInstance();
        }, 450);
        return;
      }

      const recognition = new Ctor();
      recognitionRef.current = recognition;
      recognition.lang = settingsRef.current.language;
      recognition.continuous = !isMobileRef.current;
      recognition.interimResults = true;

      recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
        let interim = "";
        let finalChunk = "";
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const transcript = result[0]?.transcript || "";
          if (result.isFinal) {
            finalChunk += `${transcript} `;
          } else {
            interim += transcript;
          }
        }
        setInterimTranscript(interim.trim());

        const heard = finalChunk.trim();
        if (!heard || isBusyRef.current || isSpeakingRef.current) return;

        // Reset buffer cleanly so same final phrase is not processed twice
        try {
          recognition.stop();
        } catch {
          // Ignore
        }

        if (settingsRef.current.wakeWordEnabled && !awaitingCommandAfterWakeRef.current) {
          const match = getWakeRegex(settingsRef.current.wakePreset).exec(heard);
          if (!match) {
            return;
          }
          const command = heard.slice(match.index + match[0].length).trim();
          if (!command) {
            awaitingCommandAfterWakeRef.current = true;
            setStatus("listening");
            if (settingsRef.current.persona === "sona") {
              setMessages((prev) => [
                ...prev,
                {
                  id: `wake-${Date.now()}`,
                  role: "assistant",
                  text: "जी बाबू ❤️ बोलिए, मैं सुन रही हूँ।",
                  timestamp: nowTimeLabel(),
                },
              ]);
              if (settingsRef.current.autoSpeak) {
                speak("जी बाबू, बोलिए, मैं सुन रही हूँ।");
              }
            } else {
              speak("Ji, boliye.");
            }
            return;
          }
          sendMessage(command);
        } else {
          awaitingCommandAfterWakeRef.current = false;
          sendMessage(heard);
        }
      };

      recognition.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
        if (event.error === "not-allowed") {
          setVoiceError(buildPermissionDeniedError());
          stopVoice();
        } else if (event.error === "service-not-allowed") {
          setVoiceError({
            title: "Speech service unavailable",
            message: isInsideIframe()
              ? "Voice recognition is blocked inside this embedded preview. Open Sona directly in a Chrome tab."
              : "Chrome speech recognition service is blocked or disabled on this device. Check Google Voice Typing in Android Settings or open in Chrome.",
            showOpenTab: isInsideIframe(),
            showRetry: true,
          });
          stopVoice();
        } else if (event.error === "audio-capture") {
          setVoiceError({
            title: "Microphone unavailable",
            message: "No working microphone was detected or another app is using it.",
            showRetry: true,
          });
          stopVoice();
        } else if (event.error === "network") {
          setVoiceError({
            title: "Speech network error",
            message: "Voice recognition needs an internet connection. Check your network and try again.",
            showRetry: true,
          });
          stopVoice();
        } else if (event.error !== "no-speech" && event.error !== "aborted") {
          setVoiceError({
            title: "Speech recognition error",
            message: `Could not listen (${event.error}). Try again or type below.`,
            showRetry: true,
          });
        }
      };

      recognition.onend = () => {
        setInterimTranscript("");
        if (voiceActiveRef.current) {
          window.setTimeout(() => {
            if (voiceActiveRef.current) startInstance();
          }, 350);
        }
      };

      try {
        recognition.start();
      } catch {
        // Ignore already-started exception
      }
    };

    startInstance();
  }, [sendMessage, speak, startMicMeter, stopSpeaking, stopVoice, unlockAudio]);

  const handleToggleVoice = () => {
    if (status === "speaking") {
      stopSpeaking();
      return;
    }
    if (voiceActive) {
      stopVoice();
    } else {
      startVoice();
    }
  };

  useEffect(() => {
    return () => {
      stopVoice();
      stopSpeaking();
      if (torchTrackRef.current) {
        torchTrackRef.current.stop();
        torchTrackRef.current = null;
      }
    };
  }, [stopSpeaking, stopVoice]);

  /* ---------------- Handlers ---------------- */
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    unlockAudio();
    sendMessage(inputValue);
  };

  const handleClearChat = () => {
    stopSpeaking();
    setMessages([INITIAL_WELCOME]);
  };

  const handleAddMemory = (text: string) => {
    const timestamp = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    setMemoryFacts((prev) => [
      ...prev,
      { id: `mem-${Date.now()}`, text, createdAt: timestamp },
    ]);
  };

  const handleImportMemory = (texts: string[]) => {
    const timestamp = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    setMemoryFacts((prev) => {
      const existing = new Set(prev.map((p) => p.text.toLowerCase()));
      const additions = texts
        .filter((t) => !existing.has(t.toLowerCase()))
        .map((text, idx) => ({
          id: `imp-${Date.now()}-${idx}`,
          text,
          createdAt: timestamp,
        }));
      return [...prev, ...additions];
    });
  };

  const handleRunCommandFromCatalog = (prompt: string) => {
    setView("assistant");
    window.setTimeout(() => {
      sendMessage(prompt);
    }, 60);
  };

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: "assistant", label: "Assistant" },
    { id: "memory", label: "Memory" },
    { id: "commands", label: "Commands" },
    { id: "script", label: "Scripts" },
  ];

  const wakeLabel =
    settings.wakePreset === "both"
      ? '"Sona" / "Saathi"'
      : settings.wakePreset === "suna"
      ? '"Sona" / "सोना"'
      : '"Saathi"';

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F7F7F5] text-[#18181B]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-8 border-b border-[#E4E4E0] bg-white px-5 sm:px-6">
        <button
          type="button"
          onClick={() => setView("assistant")}
          className="font-display text-lg font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
        >
          Sona
        </button>

        <nav className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? "text-[#18181B]" : "text-[#71717A] hover:text-[#18181B]"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-[#1D4ED8]" />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleToggleVoice}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            voiceActive
              ? "bg-[#B91C1C] text-white hover:bg-[#991B1B]"
              : "bg-[#18181B] text-white hover:bg-[#27272A]"
          }`}
        >
          {voiceActive ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          {voiceActive ? "Stop Voice" : "Start Voice"}
        </button>
      </header>

      {/* Mobile Navigation Strip */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E4E4E0] bg-white px-4 py-2 md:hidden">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setView(item.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
              view === item.id
                ? "bg-[#F4F4F1] text-[#18181B]"
                : "text-[#71717A] hover:text-[#18181B]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      {view === "assistant" ? (
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Primary Assistant Stage */}
          <main className="flex min-w-0 flex-1 flex-col">
            {/* Subtle Workspace Toolbar */}
            <div className="flex items-center justify-between border-b border-[#E4E4E0] bg-[#FAFAF8] px-5 py-2.5 text-xs text-[#52525B]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="truncate font-medium text-[#18181B]">
                  {settings.persona === "sona" ? "Sona" : "Saathi"}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {settings.language === "hi-IN" ? "Hindi + English" : "English (India)"}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {settings.wakeWordEnabled ? `Wake: ${wakeLabel}` : "Direct listening"}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums shrink-0">Vol {settings.volume}%</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <PWAInstallButton variant="toolbar" />
                <button
                  type="button"
                  onClick={() => setSettings((s) => ({ ...s, autoSpeak: !s.autoSpeak }))}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-[#52525B] hover:bg-[#EFEFEA] hover:text-[#18181B] whitespace-nowrap"
                >
                  {settings.autoSpeak ? (
                    <Volume2 className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-[#71717A]" />
                  )}
                  {settings.autoSpeak ? "Speech On" : "Muted"}
                </button>
                <button
                  type="button"
                  onClick={handleClearChat}
                  title="Reset chat"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#52525B] hover:bg-[#EFEFEA] hover:text-[#18181B] whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpenMobile(true)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E0] bg-white px-2.5 py-1 text-xs font-medium text-[#18181B] lg:hidden whitespace-nowrap"
                >
                  <PanelRight className="h-3.5 w-3.5" />
                  Tools
                </button>
              </div>
            </div>

            {/* Scrollable Stage: Orb + Conversation */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6">
              <div className="mx-auto flex w-full max-w-2xl flex-col py-4">
                <VoiceOrb
                  status={status}
                  level={audioLevel}
                  onClick={handleToggleVoice}
                  wakeWordEnabled={settings.wakeWordEnabled}
                />

                {voiceError && (
                  <div className="mb-4 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-xs text-[#991B1B]">
                    <p className="font-semibold text-[#7F1D1D]">{voiceError.title}</p>
                    <p className="mt-1 leading-relaxed">{voiceError.message}</p>
                    {voiceError.steps && voiceError.steps.length > 0 && (
                      <ol className="mt-2.5 list-decimal space-y-1 pl-4 text-[#7F1D1D]">
                        {voiceError.steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {voiceError.showRetry && (
                        <button
                          type="button"
                          onClick={startVoice}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#991B1B] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#7F1D1D]"
                        >
                          <Mic className="h-3.5 w-3.5" />
                          Try Mic Again
                        </button>
                      )}
                      {voiceError.showOpenTab && (
                        <a
                          href={typeof window !== "undefined" ? window.location.href : "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#FCA5A5] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
                        >
                          Open in New Tab
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setVoiceError(null)}
                        className="rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-[#7F1D1D] hover:bg-[#FEE2E2]"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}

                {interimTranscript && (
                  <div className="mb-4 rounded-lg border border-[#E4E4E0] bg-white px-4 py-2.5 text-xs text-[#52525B]">
                    Hearing: <span className="font-medium text-[#18181B]">{interimTranscript}</span>
                  </div>
                )}

                {/* Messages */}
                <div className="flex flex-col gap-4 pb-6">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
                    >
                      <div className="mb-1 flex items-center gap-2 text-[11px] text-[#71717A]">
                        <span className="font-medium text-[#52525B]">
                          {msg.role === "user"
                            ? "Aap"
                            : settings.persona === "sona"
                            ? "Sona"
                            : "Saathi"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{msg.timestamp}</span>
                        {msg.role === "assistant" && !msg.error && (
                          <button
                            type="button"
                            onClick={() => speak(msg.text)}
                            aria-label="Replay reply"
                            className="ml-1 inline-flex items-center text-[#71717A] hover:text-[#1D4ED8]"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <div
                        className={`max-w-[88%] rounded-xl px-4 py-3 text-[15px] leading-relaxed ${
                          msg.role === "user"
                            ? "bg-[#18181B] text-white"
                            : msg.error
                            ? "border border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]"
                            : "border border-[#E4E4E0] bg-white text-[#18181B]"
                        }`}
                      >
                        {msg.text}
                      </div>

                      {/* Tool Execution Results */}
                      {msg.toolCalls && msg.toolCalls.length > 0 && (
                        <div className="mt-2 flex w-full max-w-[88%] flex-col gap-1.5">
                          {msg.toolCalls.map((tool) => (
                            <div
                              key={tool.id}
                              className="flex items-center justify-between gap-3 rounded-lg border border-[#E4E4E0] bg-[#FAFAF8] px-3 py-2 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="font-mono font-medium text-[#1D4ED8]">
                                  {tool.name}
                                </span>
                                <span className="mx-1.5 text-[#A1A1AA]">·</span>
                                <span className="text-[#52525B]">{tool.result}</span>
                              </div>
                              {tool.url && (
                                <a
                                  href={tool.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] ring-1 ring-[#E4E4E0] hover:bg-[#EEF2FF] whitespace-nowrap"
                                >
                                  Open
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              {tool.app && tool.app !== "chrome" && !tool.url && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveApp(tool.app as DesktopApp);
                                    if (window.innerWidth < 1024) setIsDrawerOpenMobile(true);
                                  }}
                                  className="shrink-0 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] ring-1 ring-[#E4E4E0] hover:bg-[#F4F4F1] whitespace-nowrap"
                                >
                                  View
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}

                  {status === "processing" && (
                    <div className="flex items-center gap-2 self-start rounded-xl border border-[#E4E4E0] bg-white px-4 py-3 text-sm text-[#71717A]">
                      <span>
                        {settings.persona === "sona" ? "Soch rahi hoon..." : "Soch raha hoon..."}
                      </span>
                    </div>
                  )}

                  {/* Quick Starter Suggestions when chat is fresh */}
                  {messages.length <= 1 && (
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {STARTER_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendMessage(prompt)}
                          className="rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-left text-xs font-medium text-[#52525B] transition-colors hover:border-[#1D4ED8]/40 hover:text-[#18181B]"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>
              </div>
            </div>

            {/* Bottom Composer */}
            <div className="shrink-0 border-t border-[#E4E4E0] bg-white px-4 py-3 sm:px-6">
              <form
                onSubmit={handleFormSubmit}
                className="mx-auto flex w-full max-w-2xl items-center gap-2"
              >
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  aria-label={voiceActive ? "Stop microphone" : "Start microphone"}
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    voiceActive
                      ? "border-[#15803D] bg-[#15803D] text-white hover:bg-[#166534]"
                      : "border-[#E4E4E0] bg-[#FAFAF8] text-[#18181B] hover:bg-[#EFEFEA]"
                  }`}
                >
                  {voiceActive ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>

                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={
                    settings.persona === "sona"
                      ? "Baat karo Sona se Hinglish ya English mein..."
                      : "Ask Saathi in Hindi or English..."
                  }
                  className="h-11 flex-1 rounded-lg border border-[#E4E4E0] bg-[#FAFAF8] px-4 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={!inputValue.trim() || status === "processing"}
                  aria-label="Send message"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#1D4ED8] text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </form>
            </div>
          </main>

          {/* Contextual Desktop Tools Drawer */}
          <ToolDrawer
            activeApp={activeApp}
            onSelectApp={setActiveApp}
            notepadText={notepadText}
            onChangeNotepadText={setNotepadText}
            typingCountdown={typingCountdown}
            pendingTypedText={pendingTypedText}
            captures={captures}
            onSaveCapture={(cap) => setCaptures((prev) => [cap, ...prev])}
            onDeleteCapture={(id) => setCaptures((prev) => prev.filter((c) => c.id !== id))}
            onTakeSnapshot={takeWorkspaceSnapshot}
            torchOn={torchOn}
            onToggleTorch={toggleTorch}
            alarms={alarms}
            onAddAlarm={(time, label) =>
              setAlarms((prev) => [
                ...prev,
                { id: `alm-${Date.now()}`, time, label, enabled: true },
              ])
            }
            onToggleAlarm={(id) =>
              setAlarms((prev) =>
                prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
              )
            }
            onDeleteAlarm={(id) => setAlarms((prev) => prev.filter((a) => a.id !== id))}
            contacts={contacts}
            onAddContact={(name, phone) =>
              setContacts((prev) => [...prev, { id: `cnt-${Date.now()}`, name, phone }])
            }
            onDeleteContact={(id) => setContacts((prev) => prev.filter((c) => c.id !== id))}
            settings={settings}
            onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
            memoryFacts={memoryFacts}
            onOpenMemoryView={() => setView("memory")}
            onClearChat={handleClearChat}
            onTurnEverythingOff={turnEverythingOff}
            isOpenMobile={isDrawerOpenMobile}
            onCloseMobile={() => setIsDrawerOpenMobile(false)}
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {view === "memory" && (
            <MemoryView
              facts={memoryFacts}
              onAddFact={handleAddMemory}
              onDeleteFact={(id) => setMemoryFacts((prev) => prev.filter((f) => f.id !== id))}
              onImportFacts={handleImportMemory}
              onClearAll={() => setMemoryFacts([])}
            />
          )}
          {view === "commands" && <CommandsView onRunCommand={handleRunCommandFromCatalog} />}
          {view === "script" && <ScriptView />}
        </div>
      )}

      {/* Full-Screen Torch Overlay */}
      {torchOn && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white">
          <Flashlight className="h-12 w-12 text-[#B45309]" />
          <p className="mt-4 font-display text-2xl font-bold text-[#18181B]">Torch Active</p>
          <p className="mt-1 text-sm text-[#52525B]">
            Screen flashlight is on. Camera flash also enabled if your device supports it.
          </p>
          <button
            type="button"
            onClick={() => toggleTorch(false)}
            className="mt-6 rounded-lg bg-[#18181B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#27272A]"
          >
            Turn Off Torch
          </button>
        </div>
      )}

      {/* Live Alarm Ringing Banner */}
      {ringingAlarm && (
        <div className="fixed inset-x-0 bottom-6 z-50 mx-auto flex max-w-md items-center justify-between gap-4 rounded-xl border border-[#1D4ED8] bg-white px-5 py-4 shadow-lg">
          <div className="flex items-center gap-3">
            <AlarmClock className="h-6 w-6 text-[#1D4ED8]" />
            <div>
              <p className="font-mono text-base font-bold text-[#18181B] tabular-nums">
                {ringingAlarm.time}
              </p>
              <p className="text-xs text-[#52525B]">{ringingAlarm.label}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRingingAlarm(null)}
            className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
          >
            Dismiss
          </button>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
