import React, { useState } from "react";
import { Check, Copy, Download, Package } from "lucide-react";
import {
  ORIGINAL_SAATHI_APP_PYTHON,
  ORIGINAL_SAATHI_PYTHON,
  ORIGINAL_SUNA_KOTLIN,
  SUNA_ACTIVITY_MAIN_XML,
  SUNA_ANDROID_MANIFEST,
  SUNA_AUDIO_RING_VIEW_KT,
  SUNA_GITHUB_WORKFLOW,
} from "../data/saathiScript";
import { downloadAndroidProjectZip } from "../utils/androidProjectZip";
import { triggerDownload } from "../utils/snapshot";

type ScriptTarget = "android" | "windows";

export const ScriptView: React.FC = () => {
  const [target, setTarget] = useState<ScriptTarget>("android");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isZipping, setIsZipping] = useState(false);

  const handleDownloadZip = async () => {
    if (isZipping) return;
    setIsZipping(true);
    try {
      await downloadAndroidProjectZip();
    } finally {
      setIsZipping(false);
    }
  };

  const handleCopy = async (content: string, id: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, filename);
    URL.revokeObjectURL(url);
  };

  const isAndroid = target === "android";
  const mainCode = isAndroid ? ORIGINAL_SUNA_KOTLIN : ORIGINAL_SAATHI_PYTHON;
  const mainFile = isAndroid ? "MainActivity.kt" : "saathi.py";
  const mainMime = isAndroid ? "text/plain;charset=utf-8" : "text/x-python;charset=utf-8";

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E0] pb-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#18181B]">
            Native Scripts
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Download and run <span className="font-medium text-[#18181B]">Sona</span> on Android or{" "}
            <span className="font-medium text-[#18181B]">Saathi</span> on Windows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAndroid && (
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={isZipping}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap"
            >
              <Package className="h-3.5 w-3.5" />
              {isZipping ? "Preparing ZIP..." : "Download Project ZIP"}
            </button>
          )}
          <div className="flex items-center gap-1 rounded-lg bg-[#EBEBE6] p-1">
            <button
              type="button"
              onClick={() => setTarget("android")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                isAndroid
                  ? "bg-white text-[#18181B] shadow-xs"
                  : "text-[#52525B] hover:text-[#18181B]"
              }`}
            >
              Android (Sona)
            </button>
            <button
              type="button"
              onClick={() => setTarget("windows")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                !isAndroid
                  ? "bg-white text-[#18181B] shadow-xs"
                  : "text-[#52525B] hover:text-[#18181B]"
              }`}
            >
              Windows (Saathi)
            </button>
          </div>
        </div>
      </div>

      {/* Platform Setup Steps */}
      {isAndroid ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[#E4E4E0] bg-white p-4">
            <p className="text-xs font-semibold text-[#18181B]">01. Download Project ZIP</p>
            <p className="mt-2 text-xs leading-relaxed text-[#52525B]">
              Includes Gradle setup, <span className="font-mono text-[11px] text-[#18181B]">MainActivity.kt</span>,{" "}
              <span className="font-mono text-[11px] text-[#18181B]">SonaAudioRingView.kt</span>, layout, manifest, and APK workflow.
            </p>
          </div>
          <div className="rounded-lg border border-[#E4E4E0] bg-white p-4">
            <p className="text-xs font-semibold text-[#18181B]">02. Build APK on GitHub</p>
            <p className="mt-2 text-xs leading-relaxed text-[#52525B]">
              Extract &amp; push files to a GitHub repo, then open{" "}
              <span className="font-medium text-[#18181B]">Actions → Build APK → Run workflow</span> to get{" "}
              <span className="font-mono text-[11px] text-[#18181B]">app-debug.apk</span>.
            </p>
          </div>
          <div className="rounded-lg border border-[#E4E4E0] bg-white p-4">
            <p className="text-xs font-semibold text-[#18181B]">03. Run on Device</p>
            <p className="mt-2 text-xs leading-relaxed text-[#52525B]">
              Install the APK and say{" "}
              <span className="font-medium text-[#18181B]">"Sona torch on karo"</span>,{" "}
              <span className="font-medium text-[#18181B]">"Sona call ..."</span>, or{" "}
              <span className="font-medium text-[#18181B]">"सोना सब बंद कर दो"</span>.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[#E4E4E0] bg-white p-4">
            <p className="text-xs font-semibold text-[#18181B]">01. Install Dependencies</p>
            <p className="mt-2 break-words font-mono text-[11px] leading-relaxed text-[#52525B]">
              py -m pip install google-genai SpeechRecognition pyaudio edge-tts pygame-ce pyautogui pillow
            </p>
          </div>
          <div className="rounded-lg border border-[#E4E4E0] bg-white p-4">
            <p className="text-xs font-semibold text-[#18181B]">02. Configure Environment</p>
            <p className="mt-2 break-words font-mono text-[11px] leading-relaxed text-[#52525B]">
              setx GEMINI_API_KEY "aapki_key"
            </p>
          </div>
          <div className="rounded-lg border border-[#E4E4E0] bg-white p-4">
            <p className="text-xs font-semibold text-[#18181B]">03. Launch Assistant</p>
            <p className="mt-2 break-words font-mono text-[11px] leading-relaxed text-[#52525B]">
              cd C:\Saathi
              <br />
              py saathi_app.py
              <br />
              py saathi_app.py --text
            </p>
          </div>
        </div>
      )}

      {/* Primary Code Viewer */}
      <div className="mt-6 overflow-hidden rounded-lg border border-[#E4E4E0] bg-[#18181B]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 text-xs text-zinc-300">
          <div className="flex items-center gap-3">
            <span className="font-mono font-medium text-white">{mainFile}</span>
            <span className="text-zinc-500 tabular-nums">{mainCode.split("\n").length} lines</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy(mainCode, mainFile)}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-medium text-zinc-100 hover:bg-white/10 whitespace-nowrap"
            >
              {copiedId === mainFile ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              {copiedId === mainFile ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={() => handleDownload(mainCode, mainFile, mainMime)}
              className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] hover:bg-zinc-200 whitespace-nowrap"
            >
              <Download className="h-3 w-3" />
              Download
            </button>
          </div>
        </div>
        <pre className="max-h-[480px] overflow-auto p-4 font-mono text-[12px] leading-relaxed text-zinc-100">
          <code>{mainCode}</code>
        </pre>
      </div>

      {/* Secondary Companion Files: SonaAudioRingView.kt + activity_main.xml + AndroidManifest.xml + Workflow or saathi_app.py */}
      {isAndroid ? (
        <>
        <div className="mt-5 overflow-hidden rounded-lg border border-[#E4E4E0] bg-[#18181B]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 text-xs text-zinc-300">
            <div className="flex items-center gap-3">
              <span className="font-mono font-medium text-white">SonaAudioRingView.kt</span>
              <span className="text-zinc-500 tabular-nums">
                {SUNA_AUDIO_RING_VIEW_KT.trim().split("\n").length} lines
              </span>
              <span className="text-zinc-400">Circular Audio Visualizer</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(SUNA_AUDIO_RING_VIEW_KT, "SonaAudioRingView.kt")}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-medium text-zinc-100 hover:bg-white/10 whitespace-nowrap"
              >
                {copiedId === "SonaAudioRingView.kt" ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedId === "SonaAudioRingView.kt" ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownload(SUNA_AUDIO_RING_VIEW_KT, "SonaAudioRingView.kt", "text/plain;charset=utf-8")
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] hover:bg-zinc-200 whitespace-nowrap"
              >
                <Download className="h-3 w-3" />
                Download
              </button>
            </div>
          </div>
          <pre className="max-h-[420px] overflow-auto p-4 font-mono text-[12px] leading-relaxed text-zinc-100">
            <code>{SUNA_AUDIO_RING_VIEW_KT}</code>
          </pre>
        </div>

        <div className="mt-5 overflow-hidden rounded-lg border border-[#E4E4E0] bg-[#18181B]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 text-xs text-zinc-300">
            <div className="flex items-center gap-3">
              <span className="font-mono font-medium text-white">activity_main.xml</span>
              <span className="text-zinc-500 tabular-nums">
                {SUNA_ACTIVITY_MAIN_XML.trim().split("\n").length} lines
              </span>
              <span className="text-zinc-400">res/layout/activity_main.xml</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(SUNA_ACTIVITY_MAIN_XML, "activity_main.xml")}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-medium text-zinc-100 hover:bg-white/10 whitespace-nowrap"
              >
                {copiedId === "activity_main.xml" ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedId === "activity_main.xml" ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownload(SUNA_ACTIVITY_MAIN_XML, "activity_main.xml", "application/xml;charset=utf-8")
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] hover:bg-zinc-200 whitespace-nowrap"
              >
                <Download className="h-3 w-3" />
                Download
              </button>
            </div>
          </div>
          <pre className="max-h-[420px] overflow-auto p-4 font-mono text-[12px] leading-relaxed text-zinc-100">
            <code>{SUNA_ACTIVITY_MAIN_XML}</code>
          </pre>
        </div>

        <div className="mt-5 overflow-hidden rounded-lg border border-[#E4E4E0] bg-[#18181B]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 text-xs text-zinc-300">
            <div className="flex items-center gap-3">
              <span className="font-mono font-medium text-white">AndroidManifest.xml</span>
              <span className="text-zinc-500 tabular-nums">
                {SUNA_ANDROID_MANIFEST.trim().split("\n").length} lines
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(SUNA_ANDROID_MANIFEST, "manifest")}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-medium text-zinc-100 hover:bg-white/10 whitespace-nowrap"
              >
                {copiedId === "manifest" ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedId === "manifest" ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownload(SUNA_ANDROID_MANIFEST, "AndroidManifest.xml", "application/xml;charset=utf-8")
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] hover:bg-zinc-200 whitespace-nowrap"
              >
                <Download className="h-3 w-3" />
                Download
              </button>
            </div>
          </div>
          <pre className="overflow-auto p-4 font-mono text-[12px] leading-relaxed text-zinc-100">
            <code>{SUNA_ANDROID_MANIFEST}</code>
          </pre>
        </div>

        <div className="mt-5 overflow-hidden rounded-lg border border-[#E4E4E0] bg-[#18181B]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 text-xs text-zinc-300">
            <div className="flex items-center gap-3">
              <span className="font-mono font-medium text-white">.github/workflows/build-apk.yml</span>
              <span className="text-zinc-500 tabular-nums">
                {SUNA_GITHUB_WORKFLOW.trim().split("\n").length} lines
              </span>
              <span className="text-zinc-400">GitHub Actions</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(SUNA_GITHUB_WORKFLOW, "workflow")}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-medium text-zinc-100 hover:bg-white/10 whitespace-nowrap"
              >
                {copiedId === "workflow" ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedId === "workflow" ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownload(SUNA_GITHUB_WORKFLOW, "build-apk.yml", "text/yaml;charset=utf-8")
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] hover:bg-zinc-200 whitespace-nowrap"
              >
                <Download className="h-3 w-3" />
                Download
              </button>
            </div>
          </div>
          <pre className="overflow-auto p-4 font-mono text-[12px] leading-relaxed text-zinc-100">
            <code>{SUNA_GITHUB_WORKFLOW}</code>
          </pre>
        </div>
        </>
      ) : (
        <div className="mt-5 overflow-hidden rounded-lg border border-[#E4E4E0] bg-[#18181B]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 text-xs text-zinc-300">
            <div className="flex items-center gap-3">
              <span className="font-mono font-medium text-white">saathi_app.py</span>
              <span className="text-zinc-500 tabular-nums">
                {ORIGINAL_SAATHI_APP_PYTHON.trim().split("\n").length} lines
              </span>
              <span className="text-zinc-400">Tkinter Window GUI</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(ORIGINAL_SAATHI_APP_PYTHON, "saathi_app.py")}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-[11px] font-medium text-zinc-100 hover:bg-white/10 whitespace-nowrap"
              >
                {copiedId === "saathi_app.py" ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copiedId === "saathi_app.py" ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDownload(ORIGINAL_SAATHI_APP_PYTHON, "saathi_app.py", "text/x-python;charset=utf-8")
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] hover:bg-zinc-200 whitespace-nowrap"
              >
                <Download className="h-3 w-3" />
                Download
              </button>
            </div>
          </div>
          <pre className="overflow-auto p-4 font-mono text-[12px] leading-relaxed text-zinc-100">
            <code>{ORIGINAL_SAATHI_APP_PYTHON}</code>
          </pre>
        </div>
      )}
    </div>
  );
};
