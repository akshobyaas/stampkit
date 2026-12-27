"use client";

import { useMemo, useState } from "react";
import {
  CheckIcon,
  CopyIcon,
  HeartIcon,
  MailIcon,
  QrCodeIcon,
  SmartphoneIcon,
} from "@uv-foundry/icons-react";
import { QrCodeImage } from "@/components/QrCodeImage";

const UPI_ID = "developeraksh@upi";
const PAYEE_NAME = "StampKit";
const AMOUNT_PRESETS: Array<{ label: string; value: number | null }> = [
  { label: "Any", value: null },
  { label: "₹50", value: 50 },
  { label: "₹100", value: 100 },
  { label: "₹250", value: 250 },
  { label: "₹500", value: 500 },
];

export function SupportUpiCard() {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const upiUrl = useMemo(() => {
    const params = new URLSearchParams({
      pa: UPI_ID,
      pn: PAYEE_NAME,
      cu: "INR",
      tn: "Support StampKit",
    });
    if (selectedAmount !== null) {
      params.set("am", String(selectedAmount));
    }
    return `upi://pay?${params.toString()}`;
  }, [selectedAmount]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback for older browsers or restricted clipboard contexts
      const input = document.createElement("textarea");
      input.value = UPI_ID;
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand("copy");
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } finally {
        document.body.removeChild(input);
      }
    }
  };

  return (
    <div className="border-2 border-ink bg-background p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HeartIcon
            variant="solid"
            corner="sharp"
            size={18}
            className="text-brand shrink-0"
          />
          <h2 className="text-sm font-bold text-ink">
            Chip in with UPI
          </h2>
        </div>
        <span className="font-mono text-[11px] font-bold text-ink/60">
          Zero fees · Direct to builder
        </span>
      </div>

      {/* Optional amount selector */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-ink/70">
          Pick an optional amount (updates the QR code automatically):
        </p>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Choose optional support amount"
        >
          {AMOUNT_PRESETS.map((preset) => {
            const active = selectedAmount === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedAmount(preset.value)}
                className={`pressable border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? "border-brand bg-brand text-surface"
                    : "border-ink/30 bg-surface text-ink hover:border-ink"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* QR + UPI ID layout */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-[auto_1fr] sm:items-center border-t border-ink/15 pt-5">
        <div className="mx-auto sm:mx-0 flex flex-col items-center gap-2 border-2 border-ink bg-surface p-3">
          <QrCodeImage
            value={upiUrl}
            size={168}
            darkColor="#141615"
            lightColor="#FFFFFF"
            alt={`UPI QR code for ${UPI_ID}${selectedAmount ? ` (${selectedAmount} INR)` : ""}`}
          />
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink/65">
            <QrCodeIcon corner="sharp" size={12} />
            {selectedAmount ? `Scan to pay ₹${selectedAmount}` : "Scan with any UPI app"}
          </span>
        </div>

        <div className="space-y-4 min-w-0">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/60">
              UPI ID
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <code className="flex-1 truncate border border-ink/25 bg-surface px-3 py-2 font-mono text-sm font-bold text-ink select-all">
                {UPI_ID}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                aria-live="polite"
                className={`pressable inline-flex shrink-0 items-center gap-1.5 border px-3.5 py-2 text-xs font-bold transition-colors ${
                  copied
                    ? "border-ink bg-ink text-surface"
                    : "border-ink bg-surface text-ink hover:bg-ink hover:text-surface"
                }`}
              >
                {copied ? (
                  <>
                    <CheckIcon corner="sharp" size={14} />
                    Copied
                  </>
                ) : (
                  <>
                    <CopyIcon corner="sharp" size={14} />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <a
              href={upiUrl}
              className="pressable inline-flex items-center justify-center gap-2 bg-brand px-5 py-2.5 text-xs font-bold text-surface hover:bg-ink"
            >
              <SmartphoneIcon corner="sharp" size={15} />
              {selectedAmount
                ? `Pay ₹${selectedAmount} via UPI app`
                : "Open in UPI app"}
            </a>
            <a
              href="mailto:mailsfromstampkit@gmail.com?subject=Support%20StampKit"
              className="pressable inline-flex items-center justify-center gap-2 border border-ink/30 bg-surface px-4 py-2.5 text-xs font-bold text-ink hover:border-ink hover:bg-ink hover:text-surface"
            >
              <MailIcon corner="sharp" size={14} />
              Say hello
            </a>
          </div>

          <p className="text-[11px] leading-relaxed text-ink/60">
            Works with Google Pay, PhonePe, Paytm, BHIM, and any UPI app.
            Completely optional — StampKit stays free either way.
          </p>
        </div>
      </div>
    </div>
  );
}
