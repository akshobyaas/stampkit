"use client";

import { useState } from "react";
import { RotateCcw, Stamp } from "lucide-react";
import { CARD_TEMPLATES } from "@/lib/templates";
import { LoyaltyCardFlip } from "./LoyaltyCardPreview";

const SHOWCASE_IDS = [
  "roast-ritual-cafe",
  "velvet-scissors-salon",
  "iron-gold-barber",
  "matcha-club-boba",
];

export function HeroCardShowcase() {
  const options = CARD_TEMPLATES.filter((t) => SHOWCASE_IDS.includes(t.id));
  const [activeIdx, setActiveIdx] = useState(0);
  const [side, setSide] = useState<"front" | "back">("front");
  const [stamps, setStamps] = useState(5);

  const active = options[activeIdx] || CARD_TEMPLATES[0];

  const handleAddStamp = () => {
    setSide("front");
    setStamps((prev) =>
      prev >= active.design.stampsRequired ? 0 : prev + 1
    );
  };

  const handleSlotClick = (slotIndex: number) => {
    setSide("front");
    setStamps((prev) => (slotIndex + 1 === prev ? slotIndex : slotIndex + 1));
  };

  return (
    <div className="w-full max-w-xl">
      <div className="border-2 border-ink bg-surface p-5 sm:p-6">
        {/* Industry switch */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Sample business templates">
            {options.map((tpl, idx) => {
              const selected = idx === activeIdx;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveIdx(idx);
                    setStamps(Math.min(5, tpl.design.stampsRequired - 1));
                  }}
                  className={`pressable rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                    selected
                      ? "bg-ink text-white"
                      : "bg-surface-muted text-ink-muted hover:text-ink"
                  }`}
                >
                  {tpl.category.split(" ")[0]}
                </button>
              );
            })}
          </div>
          <span className="hidden sm:inline font-mono text-[11px] font-medium text-ink-muted">
            3.5&quot; × 2&quot;
          </span>
        </div>

        {/* Live flip card with clickable stamp slots */}
        <LoyaltyCardFlip
          design={active.design}
          side={side}
          filledStamps={stamps}
          qrValue={`https://stampkit.app/join/${active.id}`}
          onStampClick={handleSlotClick}
        />

        {/* Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleAddStamp}
            className="pressable inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-dark"
          >
            <Stamp className="h-3.5 w-3.5" />
            {stamps >= active.design.stampsRequired
              ? "Reset sample"
              : "Add stamp"}
            <span className="ml-1 font-mono opacity-90">
              {stamps}/{active.design.stampsRequired}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSide((s) => (s === "front" ? "back" : "front"))}
            className="pressable inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-muted px-3.5 py-2 text-xs font-semibold text-ink hover:bg-line/70"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {side === "front" ? "View QR back" : "View front"}
          </button>
        </div>

        <p className="mt-3 text-xs text-ink-muted">
          Click any slot on the card to test stamping.
        </p>
      </div>
    </div>
  );
}
