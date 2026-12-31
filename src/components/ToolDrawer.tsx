import React, { useEffect, useRef, useState } from "react";
import {
  AlarmClock,
  Calculator,
  Camera,
  Check,
  Download,
  FileText,
  Flashlight,
  FolderOpen,
  Minus,
  Paintbrush,
  Phone,
  Plus,
  Power,
  RotateCcw,
  Settings,
  Smartphone,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  AlarmItem,
  ContactItem,
  DesktopApp,
  GeminiVoiceName,
  MemoryFact,
  SaathiSettings,
  SavedCapture,
  WakePreset,
} from "../types";
import { triggerDownload } from "../utils/snapshot";
import { PWAInstallButton } from "./PWAInstallButton";

interface ToolDrawerProps {
  activeApp: DesktopApp;
  onSelectApp: (app: DesktopApp) => void;
  notepadText: string;
  onChangeNotepadText: (value: string) => void;
  typingCountdown: number | null;
  pendingTypedText: string | null;
  captures: SavedCapture[];
  onSaveCapture: (capture: SavedCapture) => void;
  onDeleteCapture: (id: string) => void;
  onTakeSnapshot: () => void;
  torchOn: boolean;
  onToggleTorch: (next: boolean) => void;
  alarms: AlarmItem[];
  onAddAlarm: (time: string, label: string) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  contacts: ContactItem[];
  onAddContact: (name: string, phone: string) => void;
  onDeleteContact: (id: string) => void;
  settings: SaathiSettings;
  onUpdateSettings: (patch: Partial<SaathiSettings>) => void;
  memoryFacts: MemoryFact[];
  onOpenMemoryView: () => void;
  onClearChat: () => void;
  onTurnEverythingOff: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const APP_TABS: Array<{ id: DesktopApp; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "phone", label: "Phone", icon: Smartphone },
  { id: "notepad", label: "Notepad", icon: FileText },
  { id: "calculator", label: "Calc", icon: Calculator },
  { id: "paint", label: "Paint", icon: Paintbrush },
  { id: "explorer", label: "Files", icon: FolderOpen },
  { id: "settings", label: "Settings", icon: Settings },
];

const GEMINI_VOICES: Array<{ id: GeminiVoiceName; label: string }> = [
  { id: "Kore", label: "Kore (Warm)" },
  { id: "Zephyr", label: "Zephyr (Bright)" },
  { id: "Puck", label: "Puck (Crisp)" },
  { id: "Charon", label: "Charon (Calm)" },
  { id: "Fenrir", label: "Fenrir (Deep)" },
];

const PAINT_COLORS = ["#18181B", "#1D4ED8", "#0F766E", "#B45309", "#B91C1C", "#FFFFFF"];

export const ToolDrawer: React.FC<ToolDrawerProps> = ({
  activeApp,
  onSelectApp,
  notepadText,
  onChangeNotepadText,
  typingCountdown,
  pendingTypedText,
  captures,
  onSaveCapture,
  onDeleteCapture,
  onTakeSnapshot,
  torchOn,
  onToggleTorch,
  alarms,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  contacts,
  onAddContact,
  onDeleteContact,
  settings,
  onUpdateSettings,
  memoryFacts,
  onOpenMemoryView,
  onClearChat,
  onTurnEverythingOff,
  isOpenMobile,
  onCloseMobile,
}) => {
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 1800);
  };

  return (
    <aside
      className={`${
        isOpenMobile ? "fixed inset-0 z-40 flex bg-black/25 lg:static lg:bg-transparent" : "hidden lg:flex"
      } lg:w-[376px] xl:w-[404px] shrink-0 justify-end`}
    >
      <div className="flex h-full w-full max-w-[404px] flex-col border-l border-[#E4E4E0] bg-white">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#E4E4E0] px-4 py-3">
          <span className="text-sm font-semibold text-[#18181B]">Workspace Tools</span>
          <div className="flex items-center gap-2">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D]">
                <Check className="h-3.5 w-3.5" />
                {savedNotice}
              </span>
            )}
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close tools drawer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#52525B] hover:bg-[#F4F4F1] lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* App Switcher Tabs */}
        <div className="grid grid-cols-6 border-b border-[#E4E4E0] bg-[#FAFAF8] p-1">
          {APP_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeApp === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectApp(tab.id)}
                className={`flex flex-col items-center gap-1 rounded-md px-1 py-2 text-[10px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-white text-[#1D4ED8] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-[#E4E4E0]"
                    : "text-[#52525B] hover:text-[#18181B]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active App Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {activeApp === "phone" && (
            <PhoneTool
              torchOn={torchOn}
              onToggleTorch={onToggleTorch}
              volume={settings.volume}
              onChangeVolume={(v) => onUpdateSettings({ volume: Math.max(0, Math.min(100, v)) })}
              alarms={alarms}
              onAddAlarm={onAddAlarm}
              onToggleAlarm={onToggleAlarm}
              onDeleteAlarm={onDeleteAlarm}
              contacts={contacts}
              onAddContact={onAddContact}
              onDeleteContact={onDeleteContact}
              onTurnEverythingOff={() => {
                onTurnEverythingOff();
                showNotice("Everything stopped");
              }}
            />
          )}

          {activeApp === "notepad" && (
            <NotepadTool
              text={notepadText}
              onChange={onChangeNotepadText}
              typingCountdown={typingCountdown}
              pendingTypedText={pendingTypedText}
              onSaveToExplorer={() => {
                if (!notepadText.trim()) return;
                onSaveCapture({
                  id: `note-${Date.now()}`,
                  name: `note_${new Date().toISOString().slice(11, 19).replace(/:/g, "")}.txt`,
                  type: "note",
                  createdAt: new Date().toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                  }),
                  content: notepadText,
                });
                showNotice("Saved");
              }}
            />
          )}

          {activeApp === "calculator" && <CalculatorTool />}

          {activeApp === "paint" && (
            <PaintTool
              onSaveDrawing={(dataUrl) => {
                onSaveCapture({
                  id: `draw-${Date.now()}`,
                  name: `sketch_${new Date().toISOString().slice(11, 19).replace(/:/g, "")}.png`,
                  type: "drawing",
                  createdAt: new Date().toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                  }),
                  dataUrl,
                });
                showNotice("Saved");
              }}
            />
          )}

          {activeApp === "explorer" && (
            <ExplorerTool
              captures={captures}
              onDeleteCapture={onDeleteCapture}
              onTakeSnapshot={onTakeSnapshot}
              onLoadNote={(content) => {
                onChangeNotepadText(content);
                onSelectApp("notepad");
              }}
            />
          )}

          {activeApp === "settings" && (
            <SettingsTool
              settings={settings}
              onUpdateSettings={onUpdateSettings}
              onClearChat={onClearChat}
            />
          )}
        </div>

        {/* Bottom Memory Snapshot */}
        <div className="border-t border-[#E4E4E0] bg-[#FAFAF8] px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#52525B]">
              Saved Memory · <span className="tabular-nums">{memoryFacts.length}</span> facts
            </span>
            <button
              type="button"
              onClick={() => {
                onOpenMemoryView();
                onCloseMobile();
              }}
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap"
            >
              Manage Memory
            </button>
          </div>
          {memoryFacts.length > 0 && (
            <p className="mt-1.5 truncate text-xs text-[#71717A]">
              Latest: {memoryFacts[memoryFacts.length - 1].text}
            </p>
          )}
        </div>
      </div>
    </aside>
  );
};

/* ---------------- Phone & Device Controls (Suna) ---------------- */
const PhoneTool: React.FC<{
  torchOn: boolean;
  onToggleTorch: (next: boolean) => void;
  volume: number;
  onChangeVolume: (val: number) => void;
  alarms: AlarmItem[];
  onAddAlarm: (time: string, label: string) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  contacts: ContactItem[];
  onAddContact: (name: string, phone: string) => void;
  onDeleteContact: (id: string) => void;
  onTurnEverythingOff: () => void;
}> = ({
  torchOn,
  onToggleTorch,
  volume,
  onChangeVolume,
  alarms,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  contacts,
  onAddContact,
  onDeleteContact,
  onTurnEverythingOff,
}) => {
  const [alarmTime, setAlarmTime] = useState("07:00");
  const [alarmLabel, setAlarmLabel] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const handleAddAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alarmTime) return;
    onAddAlarm(alarmTime, alarmLabel.trim() || "Alarm");
    setAlarmLabel("");
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactPhone.trim()) return;
    onAddContact(contactName.trim(), contactPhone.trim());
    setContactName("");
    setContactPhone("");
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Torch */}
      <div className="rounded-lg border border-[#E4E4E0] bg-[#FAFAF8] p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Flashlight className={`h-4 w-4 ${torchOn ? "text-[#B45309]" : "text-[#52525B]"}`} />
            <div>
              <p className="text-xs font-semibold text-[#18181B]">Torch / Flashlight</p>
              <p className="text-[11px] text-[#71717A]">
                {torchOn ? "Active — screen light or flash ON" : "Off"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onToggleTorch(!torchOn)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              torchOn
                ? "bg-[#B45309] text-white hover:bg-[#92400E]"
                : "bg-[#18181B] text-white hover:bg-[#27272A]"
            }`}
          >
            {torchOn ? "Turn Off" : "Turn On"}
          </button>
        </div>
      </div>

      {/* Volume */}
      <div className="rounded-lg border border-[#E4E4E0] bg-[#FAFAF8] p-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {volume === 0 ? (
              <VolumeX className="h-4 w-4 text-[#71717A]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#1D4ED8]" />
            )}
            <p className="text-xs font-semibold text-[#18181B]">Voice Volume</p>
          </div>
          <span className="font-mono text-xs font-medium text-[#18181B] tabular-nums">
            {volume}%
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeVolume(volume - 15)}
            aria-label="Decrease volume"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#E4E4E0] bg-white text-[#18181B] hover:bg-[#F4F4F1]"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => onChangeVolume(Number(e.target.value))}
            aria-label="Assistant speech volume"
            className="h-1.5 flex-1 cursor-pointer accent-[#1D4ED8]"
          />
          <button
            type="button"
            onClick={() => onChangeVolume(volume + 15)}
            aria-label="Increase volume"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#E4E4E0] bg-white text-[#18181B] hover:bg-[#F4F4F1]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Turn Everything Off */}
      <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Power className="h-4 w-4 shrink-0 text-[#B91C1C]" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#7F1D1D]">Turn Everything Off</p>
              <p className="text-[11px] text-[#991B1B]">
                Stops mic, voice, torch, alarm &amp; mutes volume
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onTurnEverythingOff}
            className="shrink-0 rounded-md bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap"
          >
            Stop All
          </button>
        </div>
      </div>

      {/* Alarms */}
      <div className="rounded-lg border border-[#E4E4E0] bg-white p-3.5">
        <div className="flex items-center gap-2">
          <AlarmClock className="h-4 w-4 text-[#52525B]" />
          <p className="text-xs font-semibold text-[#18181B]">Alarms</p>
        </div>

        <form onSubmit={handleAddAlarm} className="mt-3 flex items-center gap-2">
          <input
            type="time"
            value={alarmTime}
            onChange={(e) => setAlarmTime(e.target.value)}
            className="rounded-md border border-[#E4E4E0] bg-[#FAFAF8] px-2 py-1.5 font-mono text-xs text-[#18181B] focus:border-[#1D4ED8] focus:outline-none"
          />
          <input
            type="text"
            value={alarmLabel}
            onChange={(e) => setAlarmLabel(e.target.value)}
            placeholder="Label"
            className="min-w-0 flex-1 rounded-md border border-[#E4E4E0] bg-[#FAFAF8] px-2.5 py-1.5 text-xs text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1D4ED8] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Add alarm"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </form>

        {alarms.length === 0 ? (
          <p className="mt-3 text-[11px] text-[#71717A]">
            No alarms yet. Try: "Sona subah 7 baje ka alarm laga do"
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#E4E4E0]">
            {alarms.map((alarm) => (
              <li key={alarm.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs font-semibold text-[#18181B] tabular-nums">
                    {alarm.time}
                  </p>
                  <p className="truncate text-[11px] text-[#71717A]">{alarm.label}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="checkbox"
                    checked={alarm.enabled}
                    onChange={() => onToggleAlarm(alarm.id)}
                    aria-label={`Toggle alarm ${alarm.time}`}
                    className="h-4 w-4 rounded border-[#D4D4D0] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <button
                    type="button"
                    onClick={() => onDeleteAlarm(alarm.id)}
                    aria-label={`Delete alarm ${alarm.time}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#71717A] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Contacts & Quick Dial */}
      <div className="rounded-lg border border-[#E4E4E0] bg-white p-3.5">
        <div className="flex items-center gap-2">
          <Phone className="h-4 w-4 text-[#52525B]" />
          <p className="text-xs font-semibold text-[#18181B]">Quick Dial Contacts</p>
        </div>

        <form onSubmit={handleAddContact} className="mt-3 flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Name"
              className="min-w-0 flex-1 rounded-md border border-[#E4E4E0] bg-[#FAFAF8] px-2.5 py-1.5 text-xs text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1D4ED8] focus:outline-none"
            />
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="Phone number"
              className="min-w-0 flex-1 rounded-md border border-[#E4E4E0] bg-[#FAFAF8] px-2.5 py-1.5 font-mono text-xs text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!contactName.trim() || !contactPhone.trim()}
            className="w-full rounded-md border border-[#E4E4E0] bg-[#FAFAF8] py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#EFEFEA] disabled:opacity-40"
          >
            Save Contact
          </button>
        </form>

        {contacts.length > 0 && (
          <ul className="mt-3 divide-y divide-[#E4E4E0]">
            {contacts.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-[#18181B]">{c.name}</p>
                  <p className="truncate font-mono text-[11px] text-[#71717A] tabular-nums">
                    {c.phone}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}
                    className="rounded-md bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] hover:bg-[#E0E7FF]"
                  >
                    Dial
                  </a>
                  <button
                    type="button"
                    onClick={() => onDeleteContact(c.id)}
                    aria-label={`Delete ${c.name}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#71717A] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

/* ---------------- Notepad ---------------- */
const NotepadTool: React.FC<{
  text: string;
  onChange: (value: string) => void;
  typingCountdown: number | null;
  pendingTypedText: string | null;
  onSaveToExplorer: () => void;
}> = ({ text, onChange, typingCountdown, pendingTypedText, onSaveToExplorer }) => {
  const handleDownload = () => {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `saathi_note_${Date.now()}.txt`);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#52525B]">Scratchpad & auto-type target</span>
        <span className="font-mono text-[11px] text-[#71717A] tabular-nums">
          {text.length} chars
        </span>
      </div>

      {typingCountdown !== null && pendingTypedText && (
        <div className="rounded-lg border border-[#1D4ED8]/25 bg-[#1D4ED8]/5 px-3 py-2 text-xs text-[#1D4ED8]">
          Typing in <span className="font-mono font-semibold tabular-nums">{typingCountdown}s</span>...
        </div>
      )}

      <textarea
        value={text}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Type notes here, or say: Sona Notepad mein type karo..."
        className="min-h-[260px] flex-1 resize-none rounded-lg border border-[#E4E4E0] bg-[#FAFAF8] p-3 font-mono text-[13px] leading-relaxed text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onSaveToExplorer}
          disabled={!text.trim()}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#27272A] disabled:opacity-40 whitespace-nowrap"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          Save Note
        </button>
        <button
          type="button"
          onClick={handleDownload}
          disabled={!text.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F4F4F1] disabled:opacity-40 whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          .txt
        </button>
        <button
          type="button"
          onClick={() => onChange("")}
          disabled={!text}
          aria-label="Clear notepad"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E0] bg-white text-[#52525B] hover:bg-[#F4F4F1] hover:text-[#B91C1C] disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

/* ---------------- Calculator ---------------- */
const CalculatorTool: React.FC = () => {
  const [display, setDisplay] = useState("0");
  const [expression, setExpression] = useState("");
  const [resetNext, setResetNext] = useState(false);

  const safeEvaluate = (expr: string): string => {
    const sanitized = expr.replace(/×/g, "*").replace(/÷/g, "/").replace(/[^0-9+\-*/.()% ]/g, "");
    if (!sanitized.trim()) return "0";
    try {
      const result = Function(`"use strict"; return (${sanitized})`)();
      if (typeof result !== "number" || !Number.isFinite(result)) return "Error";
      return String(Math.round(result * 1e10) / 1e10);
    } catch {
      return "Error";
    }
  };

  const handlePress = (key: string) => {
    if (key === "C") {
      setDisplay("0");
      setExpression("");
      setResetNext(false);
      return;
    }
    if (key === "⌫") {
      setDisplay((prev) => (prev.length <= 1 || prev === "Error" ? "0" : prev.slice(0, -1)));
      return;
    }
    if (key === "=") {
      const full = expression ? `${expression} ${display}` : display;
      const out = safeEvaluate(full);
      setExpression("");
      setDisplay(out);
      setResetNext(true);
      return;
    }
    if (["+", "-", "×", "÷"].includes(key)) {
      const nextExpr = expression && !resetNext ? `${expression} ${display} ${key}` : `${display} ${key}`;
      setExpression(nextExpr);
      setResetNext(true);
      return;
    }
    if (key === "%") {
      const num = parseFloat(display);
      if (Number.isFinite(num)) {
        setDisplay(String(num / 100));
        setResetNext(true);
      }
      return;
    }
    setDisplay((prev) => {
      if (resetNext || prev === "0" || prev === "Error") {
        setResetNext(false);
        return key === "." ? "0." : key;
      }
      if (key === "." && prev.includes(".")) return prev;
      return prev + key;
    });
  };

  const buttons = [
    ["C", "⌫", "%", "÷"],
    ["7", "8", "9", "×"],
    ["4", "5", "6", "-"],
    ["1", "2", "3", "+"],
    ["0", ".", "="],
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-lg border border-[#E4E4E0] bg-[#FAFAF8] px-4 py-4 text-right">
        <div className="min-h-[18px] truncate font-mono text-xs text-[#71717A] tabular-nums">
          {expression || "\u00A0"}
        </div>
        <div className="mt-1 truncate font-mono text-3xl font-semibold text-[#18181B] tabular-nums">
          {display}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {buttons.flat().map((btn) => {
          const isOp = ["+", "-", "×", "÷"].includes(btn);
          const isEq = btn === "=";
          const isZero = btn === "0";
          return (
            <button
              key={btn}
              type="button"
              onClick={() => handlePress(btn)}
              className={`flex h-12 items-center justify-center rounded-lg font-mono text-sm font-medium transition-colors ${
                isZero ? "col-span-2" : ""
              } ${
                isEq
                  ? "bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
                  : isOp
                  ? "bg-[#EEF2FF] text-[#1D4ED8] hover:bg-[#E0E7FF]"
                  : "border border-[#E4E4E0] bg-white text-[#18181B] hover:bg-[#F4F4F1]"
              }`}
            >
              {btn}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- Paint ---------------- */
const PaintTool: React.FC<{ onSaveDrawing: (dataUrl: string) => void }> = ({ onSaveDrawing }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [color, setColor] = useState("#18181B");
  const [brushSize, setBrushSize] = useState(4);
  const drawingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getPoint(e);
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSaveDrawing(canvas.toDataURL("image/png"));
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    triggerDownload(canvas.toDataURL("image/png"), `saathi_sketch_${Date.now()}.png`);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {PAINT_COLORS.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setColor(swatch)}
              aria-label={`Select color ${swatch}`}
              className={`h-6 w-6 rounded-full border transition-transform ${
                color === swatch ? "scale-110 border-[#1D4ED8] ring-2 ring-[#1D4ED8]/25" : "border-[#D4D4D0]"
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>
        <select
          value={brushSize}
          onChange={(e) => setBrushSize(Number(e.target.value))}
          aria-label="Brush size"
          className="rounded-md border border-[#E4E4E0] bg-white px-2 py-1 text-xs text-[#18181B]"
        >
          <option value={2}>Fine</option>
          <option value={4}>Medium</option>
          <option value={8}>Bold</option>
          <option value={14}>Marker</option>
        </select>
      </div>

      <canvas
        ref={canvasRef}
        width={600}
        height={460}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-full cursor-crosshair touch-none rounded-lg border border-[#E4E4E0] bg-white"
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-2 text-xs font-medium text-white hover:bg-[#27272A] whitespace-nowrap"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          Save Sketch
        </button>
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F4F4F1] whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          PNG
        </button>
        <button
          type="button"
          onClick={clearCanvas}
          aria-label="Clear canvas"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E0] bg-white text-[#52525B] hover:bg-[#F4F4F1]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

/* ---------------- Explorer ---------------- */
const ExplorerTool: React.FC<{
  captures: SavedCapture[];
  onDeleteCapture: (id: string) => void;
  onTakeSnapshot: () => void;
  onLoadNote: (content: string) => void;
}> = ({ captures, onDeleteCapture, onTakeSnapshot, onLoadNote }) => {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#52525B]">
          Saved files · <span className="tabular-nums">{captures.length}</span>
        </span>
        <button
          type="button"
          onClick={onTakeSnapshot}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#F4F4F1] whitespace-nowrap"
        >
          <Camera className="h-3.5 w-3.5" />
          Snapshot
        </button>
      </div>

      {captures.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D4D4D0] bg-[#FAFAF8] px-4 py-8 text-center">
          <FolderOpen className="mx-auto h-6 w-6 text-[#A1A1AA]" />
          <p className="mt-2 text-xs font-medium text-[#52525B]">No saved files yet</p>
          <p className="mt-1 text-xs text-[#71717A]">
            Save a note, sketch, or ask Sona to take a screenshot.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E4E4E0] rounded-lg border border-[#E4E4E0]">
          {captures.map((item) => (
            <div key={item.id} className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-xs font-medium text-[#18181B]">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#71717A] tabular-nums">
                    {item.type} · {item.createdAt}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {item.dataUrl && (
                    <button
                      type="button"
                      onClick={() => triggerDownload(item.dataUrl!, item.name)}
                      aria-label={`Download ${item.name}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#52525B] hover:bg-[#F4F4F1] hover:text-[#18181B]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {item.type === "note" && item.content && (
                    <button
                      type="button"
                      onClick={() => onLoadNote(item.content!)}
                      className="rounded-md px-2 py-1 text-[11px] font-medium text-[#1D4ED8] hover:bg-[#EEF2FF]"
                    >
                      Open
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteCapture(item.id)}
                    aria-label={`Delete ${item.name}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#71717A] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {item.dataUrl && (
                <img
                  src={item.dataUrl}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="mt-2 w-full rounded border border-[#E4E4E0] object-cover"
                />
              )}
              {item.type === "note" && item.content && (
                <p className="mt-2 line-clamp-2 rounded bg-[#FAFAF8] px-2 py-1.5 font-mono text-[11px] text-[#52525B]">
                  {item.content}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------------- Settings ---------------- */
const SettingsTool: React.FC<{
  settings: SaathiSettings;
  onUpdateSettings: (patch: Partial<SaathiSettings>) => void;
  onClearChat: () => void;
}> = ({ settings, onUpdateSettings, onClearChat }) => {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <label className="block text-xs font-medium text-[#52525B]">Persona Mode</label>
        <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-[#F4F4F1] p-1">
          <button
            type="button"
            onClick={() => onUpdateSettings({ persona: "sona" })}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              settings.persona === "sona"
                ? "bg-white text-[#18181B] shadow-xs"
                : "text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            Sona (Companion)
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ persona: "assistant" })}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              settings.persona === "assistant"
                ? "bg-white text-[#18181B] shadow-xs"
                : "text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            Saathi (Assistant)
          </button>
        </div>
        <p className="mt-1.5 text-[11px] text-[#71717A]">
          {settings.persona === "sona"
            ? "Warm, playful Hinglish companion (feminine verbs, honest AI)."
            : "Brief, task-focused bilingual desktop & phone assistant."}
        </p>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#52525B]">Wake Word Preset</label>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-[#F4F4F1] p-1">
          {(
            [
              { id: "suna", label: "Sona" },
              { id: "both", label: "Both" },
              { id: "saathi", label: "Saathi" },
            ] as Array<{ id: WakePreset; label: string }>
          ).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onUpdateSettings({ wakePreset: preset.id })}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                settings.wakePreset === preset.id
                  ? "bg-white text-[#18181B] shadow-xs"
                  : "text-[#52525B] hover:text-[#18181B]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#52525B]">Recognition Language</label>
        <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-[#F4F4F1] p-1">
          <button
            type="button"
            onClick={() => onUpdateSettings({ language: "hi-IN" })}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              settings.language === "hi-IN"
                ? "bg-white text-[#18181B] shadow-xs"
                : "text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            Hindi + English
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ language: "en-IN" })}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              settings.language === "en-IN"
                ? "bg-white text-[#18181B] shadow-xs"
                : "text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            English (IN)
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-[#52525B]">Spoken Voice Output</label>
        <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-[#F4F4F1] p-1">
          <button
            type="button"
            onClick={() => onUpdateSettings({ voiceEngine: "gemini" })}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              settings.voiceEngine === "gemini"
                ? "bg-white text-[#18181B] shadow-xs"
                : "text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            Gemini Neural
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ voiceEngine: "browser" })}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              settings.voiceEngine === "browser"
                ? "bg-white text-[#18181B] shadow-xs"
                : "text-[#52525B] hover:text-[#18181B]"
            }`}
          >
            Browser Voice
          </button>
        </div>
      </div>

      {settings.voiceEngine === "gemini" && (
        <div>
          <label htmlFor="voice-select" className="block text-xs font-medium text-[#52525B]">
            Voice Tone
          </label>
          <select
            id="voice-select"
            value={settings.geminiVoice}
            onChange={(e) => onUpdateSettings({ geminiVoice: e.target.value as GeminiVoiceName })}
            className="mt-2 w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs text-[#18181B] focus:border-[#1D4ED8] focus:outline-none"
          >
            {GEMINI_VOICES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="divide-y divide-[#E4E4E0] rounded-lg border border-[#E4E4E0]">
        <label className="flex cursor-pointer items-center justify-between px-3 py-3">
          <div>
            <p className="text-xs font-medium text-[#18181B]">Auto-speak replies</p>
            <p className="text-[11px] text-[#71717A]">Read every answer aloud</p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoSpeak}
            onChange={(e) => onUpdateSettings({ autoSpeak: e.target.checked })}
            className="h-4 w-4 rounded border-[#D4D4D0] text-[#1D4ED8] focus:ring-[#1D4ED8]"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between px-3 py-3">
          <div>
            <p className="text-xs font-medium text-[#18181B]">Require wake word</p>
            <p className="text-[11px] text-[#71717A]">Listen for "Sona" or "सोना" first</p>
          </div>
          <input
            type="checkbox"
            checked={settings.wakeWordEnabled}
            onChange={(e) => onUpdateSettings({ wakeWordEnabled: e.target.checked })}
            className="h-4 w-4 rounded border-[#D4D4D0] text-[#1D4ED8] focus:ring-[#1D4ED8]"
          />
        </label>
      </div>

      <div className="pt-1">
        <PWAInstallButton variant="settings" />
      </div>

      <button
        type="button"
        onClick={onClearChat}
        className="w-full rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
      >
        Clear Conversation History
      </button>
    </div>
  );
};
