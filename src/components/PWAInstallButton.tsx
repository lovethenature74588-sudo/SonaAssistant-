import React, { useState } from "react";
import { Download, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  variant?: "toolbar" | "settings";
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = "toolbar" }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    variant === "settings"
      ? "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap"
      : "inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0";

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        <Download className="h-3.5 w-3.5" />
        <span>{variant === "settings" ? "Install Saathi App" : "Install"}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#E4E4E0] bg-white p-5 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <h3 id="install-guide-title" className="font-display text-lg font-bold text-[#18181B]">
                Install Saathi App
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#52525B] hover:bg-[#F4F4F1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-3 space-y-2 text-sm text-[#52525B]">
                <li>
                  1. Open this app directly in <strong className="text-[#18181B]">Safari</strong>.
                </li>
                <li>
                  2. Tap the <strong className="text-[#18181B]">Share</strong> button in the
                  toolbar.
                </li>
                <li>
                  3. Scroll down and tap{" "}
                  <strong className="text-[#18181B]">Add to Home Screen</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-3 space-y-2 text-sm text-[#52525B]">
                <li>
                  1. Open the shared app URL in <strong className="text-[#18181B]">Chrome</strong>{" "}
                  or <strong className="text-[#18181B]">Edge</strong> (outside preview frame).
                </li>
                <li>
                  2. On Android, tap the browser menu (<strong className="text-[#18181B]">⋮</strong>)
                  and choose <strong className="text-[#18181B]">Install app</strong> or{" "}
                  <strong className="text-[#18181B]">Add to Home screen</strong>.
                </li>
                <li>
                  3. On Desktop, click the <strong className="text-[#18181B]">Install</strong> icon
                  in the address bar.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-[#18181B] py-2.5 text-xs font-semibold text-white hover:bg-[#27272A]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
