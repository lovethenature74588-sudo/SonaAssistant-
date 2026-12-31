import React, { useMemo, useRef, useState } from "react";
import { Download, Plus, Search, Trash2, Upload } from "lucide-react";
import { MemoryFact } from "../types";
import { triggerDownload } from "../utils/snapshot";

interface MemoryViewProps {
  facts: MemoryFact[];
  onAddFact: (text: string) => void;
  onDeleteFact: (id: string) => void;
  onImportFacts: (texts: string[]) => void;
  onClearAll: () => void;
}

export const MemoryView: React.FC<MemoryViewProps> = ({
  facts,
  onAddFact,
  onDeleteFact,
  onImportFacts,
  onClearAll,
}) => {
  const [newFact, setNewFact] = useState("");
  const [query, setQuery] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return facts;
    return facts.filter((f) => f.text.toLowerCase().includes(q));
  }, [facts, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newFact.trim();
    if (!cleaned) return;
    onAddFact(cleaned);
    setNewFact("");
  };

  const handleExport = () => {
    const json = JSON.stringify(
      facts.map((f) => f.text),
      null,
      2
    );
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, "saathi_memory.json");
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        setImportError("Expected a JSON array of strings matching saathi_memory.json.");
        return;
      }
      const strings = parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
      onImportFacts(strings);
    } catch {
      setImportError("Could not parse that JSON file.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E0] pb-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#18181B]">
            Saved Memory
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Facts Saathi remembers across conversations, compatible with your desktop{" "}
            <span className="font-mono text-xs text-[#18181B]">saathi_memory.json</span>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-xs font-medium text-[#18181B] hover:bg-[#F4F4F1] whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={facts.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#18181B] px-3 py-2 text-xs font-medium text-white hover:bg-[#27272A] disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export saathi_memory.json
          </button>
        </div>
      </div>

      {importError && (
        <div className="mt-4 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#B91C1C]">
          {importError}
        </div>
      )}

      {/* Add Fact Form */}
      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={newFact}
          onChange={(e) => setNewFact(e.target.value)}
          placeholder='Add a fact (e.g. "Mera naam Abhimanyu hai" or "I prefer Hindi replies")'
          className="flex-1 rounded-lg border border-[#E4E4E0] bg-white px-4 py-2.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1D4ED8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={!newFact.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E40AF] disabled:opacity-40 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Add Fact
        </button>
      </form>

      {/* Search & Meta */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter saved facts..."
            className="w-full rounded-lg border border-[#E4E4E0] bg-white py-2 pl-9 pr-3 text-xs text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-4 text-xs text-[#71717A]">
          <span className="tabular-nums">
            {filtered.length} of {facts.length} facts
          </span>
          {facts.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="font-medium text-[#B91C1C] hover:underline"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Facts List */}
      <div className="mt-4 overflow-hidden rounded-lg border border-[#E4E4E0] bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#52525B]">
              {facts.length === 0 ? "No facts remembered yet" : "No matching facts found"}
            </p>
            <p className="mt-1 text-xs text-[#71717A]">
              Say "Saathi yaad rakhna..." or add a fact above to personalize every reply.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E4E4E0]">
            {filtered.map((fact) => (
              <li
                key={fact.id}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-[#FAFAF8]"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-[#18181B]">{fact.text}</p>
                  <p className="mt-0.5 text-[11px] text-[#71717A] tabular-nums">{fact.createdAt}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteFact(fact.id)}
                  aria-label={`Remove fact: ${fact.text}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#71717A] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
