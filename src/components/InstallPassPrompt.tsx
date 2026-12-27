"use client";

import { useEffect, useState } from "react";
import { CloseIcon, ShareIcon, SmartphoneIcon } from "@uv-foundry/icons-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallPassPrompt({ businessName }: { businessName: string }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIosHint, setIsIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Skip if already running as installed standalone app
    const standalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    if (standalone) return;

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua) && !/crios|fxios/.test(ua);
    if (isIos) {
      queueMicrotask(() => setIsIosHint(true));
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstalled(true);
    }
    setDeferredPrompt(null);
  };

  if (installed || dismissed || (!deferredPrompt && !isIosHint)) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 flex items-start justify-between gap-3 shadow-xs">
      <div className="flex items-start gap-3 min-w-0">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
          {isIosHint ? (
            <ShareIcon corner="sharp" size={16} />
          ) : (
            <SmartphoneIcon corner="sharp" size={16} />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-ink">
            Save {businessName} to your phone
          </p>
          {deferredPrompt ? (
            <p className="mt-0.5 text-[11px] text-ink-muted">
              Add this pass to your home screen for instant counter scanning.
            </p>
          ) : (
            <p className="mt-0.5 text-[11px] text-ink-muted">
              Tap <strong>Share</strong> then <strong>Add to Home Screen</strong>{" "}
              to keep your pass one tap away.
            </p>
          )}
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="pressable mt-2 inline-flex items-center rounded-lg bg-brand px-3 py-1.5 text-[11px] font-bold text-white hover:bg-brand-dark"
            >
              Add to home screen
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss save prompt"
        className="pressable rounded-lg p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
      >
        <CloseIcon corner="sharp" size={14} />
      </button>
    </div>
  );
}
