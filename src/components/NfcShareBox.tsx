"use client";

import { useState, useSyncExternalStore } from "react";
import {
  CheckIcon,
  CopyIcon,
  ShareIcon,
  SmartphoneIcon,
} from "@uv-foundry/icons-react";

interface NfcWriterInstance {
  write: (payload: { records: Array<{ recordType: string; data: string }> }) => Promise<void>;
}

interface NfcWindow extends Window {
  NDEFReader?: new () => NfcWriterInstance;
}

interface NfcShareBoxProps {
  joinUrl: string;
  businessName: string;
  rewardTitle: string;
}

export function NfcShareBox({
  joinUrl,
  businessName,
  rewardTitle,
}: NfcShareBoxProps) {
  const [writing, setWriting] = useState(false);
  const [nfcCopied, setNfcCopied] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const nfcSupported = useSyncExternalStore(
    () => () => {},
    () => typeof window !== "undefined" && "NDEFReader" in window,
    () => false
  );

  const nfcUrl = joinUrl.includes("?")
    ? `${joinUrl}&via=nfc`
    : `${joinUrl}?via=nfc`;
  const waText = encodeURIComponent(
    `Collect stamps at ${businessName} and unlock ${rewardTitle}! Open your free digital loyalty card here: ${joinUrl}`
  );
  const waHref = `https://wa.me/?text=${waText}`;

  const handleCopyNfc = async () => {
    try {
      await navigator.clipboard.writeText(nfcUrl);
      setNfcCopied(true);
      setTimeout(() => setNfcCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleWriteNfc = async () => {
    const NDEFReaderCtor = (window as NfcWindow).NDEFReader;
    if (!NDEFReaderCtor) {
      setStatus("Web NFC requires Chrome on Android.");
      return;
    }
    setWriting(true);
    setStatus("Hold a blank NTAG213/215 sticker near your phone...");
    try {
      const ndef = new NDEFReaderCtor();
      await ndef.write({
        records: [{ recordType: "url", data: nfcUrl }],
      });
      setStatus("NFC tag written! Customers can tap to open your card.");
    } catch {
      setStatus(
        "Could not write NFC tag. Make sure NFC is enabled and the tag is writable."
      );
    } finally {
      setWriting(false);
    }
  };

  return (
    <div className="mt-3 w-full rounded-xl border border-line bg-surface-muted/50 p-3 text-left space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink">
          <SmartphoneIcon corner="sharp" size={13} className="text-brand" />
          Tap-to-join NFC &amp; WhatsApp
        </span>
        <span className="font-mono text-[9.5px] font-bold text-ink-muted">
          Optional
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={handleCopyNfc}
          className="pressable inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-bold text-ink hover:border-ink"
        >
          {nfcCopied ? (
            <CheckIcon corner="sharp" size={12} className="text-brand" />
          ) : (
            <CopyIcon corner="sharp" size={12} />
          )}
          {nfcCopied ? "NFC URL copied" : "Copy NFC URL"}
        </button>

        {nfcSupported && (
          <button
            type="button"
            disabled={writing}
            onClick={handleWriteNfc}
            className="pressable inline-flex items-center gap-1 rounded-lg border border-brand bg-brand px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-ink hover:border-ink disabled:opacity-60"
          >
            <SmartphoneIcon corner="sharp" size={12} />
            {writing ? "Tap tag now..." : "Write NFC tag"}
          </button>
        )}

        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          className="pressable inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-bold text-ink hover:border-ink"
        >
          <ShareIcon corner="sharp" size={12} />
          WhatsApp
        </a>
      </div>

      <p className="text-[10.5px] leading-snug text-ink-muted">
        {status ||
          (nfcSupported
            ? "Tap Write NFC tag to program any ₹15–₹30 NTAG213/215 counter sticker."
            : "Paste the NFC URL into NFC Tools on iOS or Android to make a tap-to-join counter sticker.")}
      </p>
    </div>
  );
}
