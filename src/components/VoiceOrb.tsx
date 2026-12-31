import React from "react";
import { Mic, Volume2, Loader2 } from "lucide-react";
import { AssistantStatus } from "../types";

interface VoiceOrbProps {
  status: AssistantStatus;
  level: number; // 0..1 audio amplitude
  onClick: () => void;
  wakeWordEnabled: boolean;
}

const STATUS_META: Record<
  AssistantStatus,
  { label: string; sublabel: string; accentClass: string; ringClass: string }
> = {
  idle: {
    label: "Ready",
    sublabel: "Tap mic or ask in Hindi / English",
    accentClass: "bg-[#18181B] text-white hover:bg-[#27272A]",
    ringClass: "border-[#18181B]/15",
  },
  wake: {
    label: "Waiting for wake word",
    sublabel: 'Say "Sona" or "सोना" aloud',
    accentClass: "bg-[#15803D] text-white hover:bg-[#166534]",
    ringClass: "border-[#15803D]/35",
  },
  listening: {
    label: "Listening",
    sublabel: "Speak your command now",
    accentClass: "bg-[#15803D] text-white hover:bg-[#166534]",
    ringClass: "border-[#15803D]/45",
  },
  processing: {
    label: "Thinking",
    sublabel: "Working on your request",
    accentClass: "bg-[#B45309] text-white hover:bg-[#92400E]",
    ringClass: "border-[#B45309]/35",
  },
  speaking: {
    label: "Speaking",
    sublabel: "Tap to stop audio",
    accentClass: "bg-[#1D4ED8] text-white hover:bg-[#1E40AF]",
    ringClass: "border-[#1D4ED8]/40",
  },
};

export const VoiceOrb: React.FC<VoiceOrbProps> = ({ status, level, onClick, wakeWordEnabled }) => {
  const meta = STATUS_META[status];
  const dynamicScale = status === "listening" ? 1 + Math.min(level * 0.45, 0.35) : 1;
  const sublabel =
    status === "idle" && wakeWordEnabled ? 'Tap mic to wait for "Sona"' : meta.sublabel;

  return (
    <div className="flex flex-col items-center justify-center py-4 select-none">
      <div className="relative flex h-28 w-28 items-center justify-center">
        {/* Outer reactive acoustic rings */}
        <div
          className={`absolute inset-0 rounded-full border transition-transform duration-150 ${meta.ringClass} ${
            status === "idle" ? "animate-orb-breathe" : ""
          }`}
          style={{ transform: `scale(${dynamicScale * 1.06})` }}
          aria-hidden="true"
        />
        {(status === "listening" || status === "speaking") && (
          <div
            className={`animate-orb-ring absolute inset-0 rounded-full border ${meta.ringClass}`}
            aria-hidden="true"
          />
        )}
        <div
          className={`absolute inset-3 rounded-full border transition-transform duration-100 ${meta.ringClass}`}
          style={{ transform: `scale(${dynamicScale})` }}
          aria-hidden="true"
        />

        {/* Core interactive button */}
        <button
          type="button"
          onClick={onClick}
          aria-label={meta.label}
          className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-full shadow-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] ${meta.accentClass}`}
        >
          {status === "processing" ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : status === "speaking" ? (
            <Volume2 className="h-6 w-6" />
          ) : (
            <Mic className="h-6 w-6" />
          )}
        </button>
      </div>

      <div className="mt-2 text-center">
        <p className="text-sm font-semibold text-[#18181B]">{meta.label}</p>
        <p className="mt-0.5 text-xs text-[#71717A]">{sublabel}</p>
      </div>
    </div>
  );
};
