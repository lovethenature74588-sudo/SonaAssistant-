import React from "react";
import { ArrowUpRight } from "lucide-react";
import { COMMAND_CATALOG } from "../data/saathiScript";

interface CommandsViewProps {
  onRunCommand: (prompt: string) => void;
}

export const CommandsView: React.FC<CommandsViewProps> = ({ onRunCommand }) => {
  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-8">
      <div className="border-b border-[#E4E4E0] pb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#18181B]">
          Voice Commands & Tools
        </h1>
        <p className="mt-1 text-sm text-[#52525B]">
          Every command from Windows <span className="font-mono text-xs text-[#18181B]">saathi.py</span>{" "}
          and Android <span className="font-mono text-xs text-[#18181B]">Suna</span> works here.
          Click any phrase to run it now.
        </p>
      </div>

      <div className="mt-6 divide-y divide-[#E4E4E0] overflow-hidden rounded-lg border border-[#E4E4E0] bg-white">
        {COMMAND_CATALOG.map((cmd, idx) => (
          <div key={cmd.id} className="p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-xs text-[#71717A] tabular-nums">
                  {String(idx + 1).padStart(2, "0")}.
                </span>
                <h2 className="text-base font-semibold text-[#18181B]">{cmd.title}</h2>
              </div>
              <span className="text-xs text-[#71717A]">
                {cmd.platform} · <span className="font-mono">{cmd.toolName}()</span>
              </span>
            </div>

            <p className="mt-1.5 text-sm text-[#52525B]">{cmd.description}</p>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onRunCommand(cmd.hindiPrompt)}
                className="group flex items-center justify-between gap-2 rounded-lg border border-[#E4E4E0] bg-[#FAFAF8] px-3.5 py-2.5 text-left transition-colors hover:border-[#1D4ED8]/40 hover:bg-[#EEF2FF]/60"
              >
                <div className="min-w-0">
                  <span className="block text-[11px] text-[#71717A]">Hindi / Hinglish</span>
                  <span className="mt-0.5 block truncate text-xs font-medium text-[#18181B]">
                    "{cmd.hindiPrompt}"
                  </span>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#71717A] group-hover:text-[#1D4ED8]" />
              </button>

              <button
                type="button"
                onClick={() => onRunCommand(cmd.englishPrompt)}
                className="group flex items-center justify-between gap-2 rounded-lg border border-[#E4E4E0] bg-[#FAFAF8] px-3.5 py-2.5 text-left transition-colors hover:border-[#1D4ED8]/40 hover:bg-[#EEF2FF]/60"
              >
                <div className="min-w-0">
                  <span className="block text-[11px] text-[#71717A]">English</span>
                  <span className="mt-0.5 block truncate text-xs font-medium text-[#18181B]">
                    "{cmd.englishPrompt}"
                  </span>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#71717A] group-hover:text-[#1D4ED8]" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
