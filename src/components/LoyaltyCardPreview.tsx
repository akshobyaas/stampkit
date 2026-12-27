"use client";

import { AtSign, Gift, Globe, MapPin, Phone } from "lucide-react";
import { type ProgramDesign } from "@/lib/types";
import {
  getCardFontStack,
  getProgramGoal,
  getStampGridDimensions,
  hexToRgba,
  isLightColor,
} from "@/lib/utils";
import { QrCodeImage } from "./QrCodeImage";
import { StampIcon } from "./StampIcon";

function getPatternStyle(design: ProgramDesign): React.CSSProperties {
  const tint = hexToRgba(design.primaryColor, 0.09);
  const tintSoft = hexToRgba(design.accentColor, 0.11);

  switch (design.pattern) {
    case "dots":
      return {
        backgroundColor: design.backgroundColor,
        backgroundImage: `radial-gradient(${tint} 1.3px, transparent 1.3px)`,
        backgroundSize: "14px 14px",
      };
    case "grid":
      return {
        backgroundColor: design.backgroundColor,
        backgroundImage: `linear-gradient(to right, ${tint} 1px, transparent 1px), linear-gradient(to bottom, ${tint} 1px, transparent 1px)`,
        backgroundSize: "18px 18px",
      };
    case "diagonal":
      return {
        backgroundColor: design.backgroundColor,
        backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 10px, ${tint} 10px, ${tint} 11.5px)`,
      };
    case "waves":
      return {
        backgroundColor: design.backgroundColor,
        backgroundImage: `radial-gradient(circle at 100% 0%, ${tintSoft} 0%, transparent 45%), radial-gradient(circle at 0% 100%, ${tint} 0%, transparent 50%)`,
      };
    case "gradient":
      return {
        background: `linear-gradient(135deg, ${design.backgroundColor} 0%, ${hexToRgba(design.accentColor, 0.18)} 100%)`,
      };
    default:
      return {
        backgroundColor: design.backgroundColor,
      };
  }
}

function getStampShapeClass(shape: ProgramDesign["stampShape"]): string {
  switch (shape) {
    case "circle":
      return "rounded-full";
    case "rounded":
      return "rounded-lg";
    case "badge":
      return "rounded-md rotate-3";
    case "pill":
      return "rounded-full px-1";
    default:
      return "rounded-full";
  }
}

interface LoyaltyCardFaceProps {
  design: ProgramDesign;
  side: "front" | "back";
  filledStamps?: number;
  qrValue?: string;
  compact?: boolean;
  className?: string;
  showPrintGuides?: boolean;
  onStampClick?: (slotIndex: number) => void;
}

export function LoyaltyCardFace({
  design,
  side,
  filledStamps = 0,
  qrValue = "https://stampkit.app/join/demo",
  compact = false,
  className = "",
  showPrintGuides = false,
  onStampClick,
}: LoyaltyCardFaceProps) {
  const programType = design.programType || "stamp";
  const isPoints = programType === "points";
  const isPunch = programType === "punch";
  const goal = getProgramGoal(design);
  const { cols } = getStampGridDimensions(design.stampsRequired);
  const shapeClass = getStampShapeClass(design.stampShape);
  const cardFontFamily = getCardFontStack(design.cardFont);
  const darkBg = !isLightColor(design.backgroundColor);
  const brandHighlight = darkBg ? design.accentColor : design.primaryColor;
  const inkOnCard = darkBg ? design.textColor : design.primaryColor;
  const remaining = Math.max(0, goal - filledStamps);
  const badgeText = isPoints
    ? `${design.pointsPerUnit || 10} pts / ${design.unitLabel || "$1"}`
    : isPunch
      ? `${remaining} of ${goal} left`
      : `${design.stampsRequired} Stamps`;

  const printGuideOverlay = showPrintGuides ? (
    <div
      className="pointer-events-none absolute inset-0 z-20"
      aria-hidden="true"
    >
      {/* Outer trim outline */}
      <div className="absolute inset-0 rounded-2xl ring-2 ring-inset ring-ink/80" />
      {/* Safe-zone margin inside 3.5"x2" card */}
      <div className="absolute inset-x-[3.5%] inset-y-[5.5%] rounded-xl border border-dashed border-brand" />
      <span className="absolute left-[4%] top-[1.5%] rounded bg-brand px-1 py-0.5 font-mono text-[8px] font-bold text-white">
        SAFE ZONE
      </span>
      <span className="absolute bottom-[1.5%] right-[4%] rounded bg-ink px-1 py-0.5 font-mono text-[8px] font-bold text-white">
        TRIM 3.5&quot; × 2&quot;
      </span>
    </div>
  ) : null;

  if (side === "back") {
    return (
      <div
        className={`relative w-full aspect-[7/4] overflow-hidden rounded-2xl border shadow-[0_12px_35px_-12px_rgba(23,21,19,0.22)] flex flex-col justify-between ${compact ? "p-4" : "p-5 sm:p-6"} ${className}`}
        style={{
          ...getPatternStyle(design),
          borderColor: hexToRgba(design.primaryColor, 0.14),
          color: design.textColor,
          fontFamily: cardFontFamily,
        }}
      >
        {printGuideOverlay}
        {/* Top accent stripe */}
        <div
          className="absolute inset-x-0 top-0 h-1.5"
          style={{
            background: `linear-gradient(90deg, ${design.primaryColor} 0%, ${design.accentColor} 100%)`,
          }}
        />

        <div className="flex h-full items-stretch gap-4 pt-1">
          {/* Left column: brand + details */}
          <div className="flex flex-1 flex-col justify-between min-w-0">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                {design.logoDataUrl ? (
                  <img
                    src={design.logoDataUrl}
                    alt={design.businessName}
                    className="h-6 w-6 rounded-md object-cover border border-black/10"
                  />
                ) : (
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-md text-white shrink-0"
                    style={{ backgroundColor: design.primaryColor }}
                  >
                    <StampIcon id={design.logoIcon} className="h-3.5 w-3.5" />
                  </span>
                )}
                <span
                  className="text-xs font-bold uppercase tracking-wider truncate"
                  style={{ color: brandHighlight }}
                >
                  {design.businessName}
                </span>
              </div>
              <h4
                className={`font-extrabold leading-tight tracking-tight ${compact ? "text-sm" : "text-base sm:text-lg"}`}
                style={{ color: design.textColor }}
              >
                {design.backHeadline || "Thanks for visiting!"}
              </h4>
            </div>

            <div
              className={`space-y-1 opacity-85 ${compact ? "text-[10px]" : "text-[11px]"}`}
            >
              {design.address && (
                <div className="flex items-center gap-1.5 truncate">
                  <MapPin className="h-3 w-3 shrink-0 opacity-70" />
                  <span className="truncate">{design.address}</span>
                </div>
              )}
              {design.phone && (
                <div className="flex items-center gap-1.5 truncate">
                  <Phone className="h-3 w-3 shrink-0 opacity-70" />
                  <span className="truncate">{design.phone}</span>
                </div>
              )}
              {design.website && (
                <div className="flex items-center gap-1.5 truncate">
                  <Globe className="h-3 w-3 shrink-0 opacity-70" />
                  <span className="truncate">{design.website}</span>
                </div>
              )}
              {design.instagram && (
                <div className="flex items-center gap-1.5 truncate">
                  <AtSign className="h-3 w-3 shrink-0 opacity-70" />
                  <span className="truncate">{design.instagram}</span>
                </div>
              )}
            </div>

            {design.terms && (
              <p
                className={`leading-snug opacity-60 line-clamp-2 ${compact ? "text-[8px]" : "text-[9.5px]"}`}
              >
                {design.terms}
              </p>
            )}
          </div>

          {/* Right column: optional QR code */}
          {design.includeQrOnBack && (
            <div className="flex flex-col items-center justify-center shrink-0">
              <div
                className="rounded-xl bg-white p-2 shadow-sm border"
                style={{ borderColor: hexToRgba(design.primaryColor, 0.14) }}
              >
                <QrCodeImage
                  value={qrValue}
                  size={compact ? 74 : 92}
                  darkColor={design.primaryColor}
                />
              </div>
              <span
                className="mt-1.5 text-[9px] font-bold uppercase tracking-wider text-center"
                style={{ color: brandHighlight }}
              >
                Scan for digital card
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Front face
  return (
    <div
      className={`relative w-full aspect-[7/4] overflow-hidden rounded-2xl border shadow-[0_14px_38px_-12px_rgba(23,21,19,0.24)] flex flex-col justify-between ${compact ? "p-3.5" : "p-5 sm:p-6"} ${className}`}
      style={{
        ...getPatternStyle(design),
        borderColor: hexToRgba(design.primaryColor, 0.16),
        color: design.textColor,
        fontFamily: cardFontFamily,
      }}
    >
      {printGuideOverlay}
      {/* Decorative corner accent */}
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-15"
        style={{ backgroundColor: design.accentColor }}
      />

      {/* Header */}
      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {design.logoDataUrl ? (
            <img
              src={design.logoDataUrl}
              alt={design.businessName}
              className={`${compact ? "h-8 w-8" : "h-10 w-10"} rounded-xl object-cover border border-black/10 shrink-0`}
            />
          ) : (
            <div
              className={`${compact ? "h-8 w-8 rounded-lg" : "h-10 w-10 rounded-xl"} flex items-center justify-center text-white shadow-sm shrink-0 ${darkBg ? "border border-white/20" : ""}`}
              style={{ backgroundColor: darkBg ? design.secondaryColor : design.primaryColor }}
            >
              <StampIcon
                id={design.logoIcon}
                className={compact ? "h-4 w-4" : "h-5 w-5"}
              />
            </div>
          )}
          <div className="min-w-0">
            <h3
              className={`font-extrabold leading-tight tracking-tight truncate ${compact ? "text-sm" : "text-base sm:text-lg"}`}
              style={{ color: design.textColor }}
            >
              {design.businessName || "Your Business"}
            </h3>
            {design.tagline && (
              <p
                className={`truncate opacity-75 ${compact ? "text-[10px]" : "text-xs"}`}
                style={{ color: design.textColor }}
              >
                {design.tagline}
              </p>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full font-bold uppercase tracking-wider text-white ${compact ? "px-2 py-0.5 text-[8px]" : "px-2.5 py-1 text-[9.5px]"}`}
          style={{ backgroundColor: design.accentColor }}
        >
          {badgeText}
        </span>
      </div>

      {/* Center: Points Balance Bar OR Stamp / Punch Grid */}
      {isPoints ? (
        <div className="relative my-auto py-1 space-y-2.5">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div
                className={`font-extrabold leading-none tracking-tight tabular-nums ${compact ? "text-2xl" : "text-3xl sm:text-4xl"}`}
                style={{ color: design.textColor }}
              >
                {filledStamps}
                <span
                  className={`ml-1.5 font-bold opacity-60 ${compact ? "text-xs" : "text-sm"}`}
                >
                  pts
                </span>
              </div>
              <div
                className={`mt-1 opacity-75 ${compact ? "text-[9px]" : "text-[11px]"}`}
                style={{ color: design.textColor }}
              >
                {remaining > 0
                  ? `${remaining} pts to unlock ${design.rewardTitle}`
                  : "Reward ready to redeem"}
              </div>
            </div>
            <span
              className={`font-mono font-bold opacity-80 ${compact ? "text-[9px]" : "text-xs"}`}
              style={{ color: brandHighlight }}
            >
              {Math.min(100, Math.round((filledStamps / goal) * 100))}%
            </span>
          </div>
          <div
            className={`${compact ? "h-2.5" : "h-3.5"} w-full overflow-hidden rounded-full`}
            style={{ backgroundColor: hexToRgba(inkOnCard, 0.16) }}
          >
            <div
              className="h-full rounded-full transition-[width] duration-200"
              style={{
                width: `${Math.min(100, (filledStamps / goal) * 100)}%`,
                backgroundColor: design.accentColor,
              }}
            />
          </div>
        </div>
      ) : (
        <div
          className={`relative grid place-items-center ${compact ? "gap-1.5 my-1" : "gap-2 sm:gap-2.5 my-2"}`}
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: design.stampsRequired }).map((_, idx) => {
            const isFilled = idx < filledStamps;
            const isLast = !isPunch && idx === design.stampsRequired - 1;
            const style: React.CSSProperties = {
              backgroundColor: isFilled
                ? design.accentColor
                : hexToRgba(inkOnCard, darkBg ? 0.08 : 0.045),
              borderColor: isFilled
                ? design.accentColor
                : isLast
                  ? design.accentColor
                  : hexToRgba(inkOnCard, darkBg ? 0.35 : 0.25),
              borderStyle: isFilled ? "solid" : "dashed",
              color: isFilled ? "#FFFFFF" : inkOnCard,
            };
            const inner = isFilled ? (
              <StampIcon
                id={design.stampIcon}
                className={compact ? "h-3 w-3" : "h-4 w-4 sm:h-5 sm:w-5"}
                strokeWidth={2.4}
              />
            ) : isLast ? (
              <Gift
                className={compact ? "h-3 w-3" : "h-4 w-4"}
                style={{ color: design.accentColor }}
              />
            ) : (
              <span
                className={`font-mono font-semibold opacity-55 ${compact ? "text-[9px]" : "text-[11px]"}`}
              >
                {idx + 1}
              </span>
            );

            if (onStampClick) {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onStampClick(idx)}
                  aria-label={
                    isPunch
                      ? `Session ${idx + 1} ${isFilled ? "used" : "available"}`
                      : isFilled
                        ? `Stamp ${idx + 1} filled. Click to set count to ${idx}.`
                        : `Add stamp ${idx + 1} of ${design.stampsRequired}`
                  }
                  className={`pressable relative flex items-center justify-center border-2 cursor-pointer ${shapeClass} ${compact ? "h-6 w-6 sm:h-7 sm:w-7" : "h-8 w-8 sm:h-10 sm:w-10"} ${isFilled ? "animate-stamp-pop" : ""}`}
                  style={style}
                >
                  {inner}
                </button>
              );
            }

            return (
              <div
                key={idx}
                className={`relative flex items-center justify-center border-2 ${shapeClass} ${compact ? "h-6 w-6 sm:h-7 sm:w-7" : "h-8 w-8 sm:h-10 sm:w-10"} ${isFilled ? "animate-stamp-pop" : ""}`}
                style={style}
              >
                {inner}
              </div>
            );
          })}
        </div>
      )}

      {/* Footer reward callout */}
      <div
        className="relative flex items-center justify-between gap-2 border-t pt-2"
        style={{ borderColor: hexToRgba(inkOnCard, 0.18) }}
      >
        <div className="min-w-0">
          <div
            className={`font-bold truncate ${compact ? "text-[10.5px]" : "text-xs sm:text-sm"}`}
            style={{ color: brandHighlight }}
          >
            {design.rewardTitle || "Free Reward"}
          </div>
          {design.frontFooterText && (
            <div
              className={`truncate opacity-75 ${compact ? "text-[8.5px]" : "text-[10px]"}`}
              style={{ color: design.textColor }}
            >
              {design.frontFooterText}
            </div>
          )}
        </div>
        <span
          className={`shrink-0 font-mono font-semibold opacity-75 ${compact ? "text-[8.5px]" : "text-[10px]"}`}
          style={{ color: design.textColor }}
        >
          {isPoints
            ? `${filledStamps}/${goal} pts`
            : isPunch
              ? `${remaining} left`
              : `${filledStamps}/${goal}`}
        </span>
      </div>
    </div>
  );
}

interface LoyaltyCardFlipProps {
  design: ProgramDesign;
  side: "front" | "back";
  filledStamps?: number;
  qrValue?: string;
  showPrintGuides?: boolean;
  onStampClick?: (slotIndex: number) => void;
}

export function LoyaltyCardFlip({
  design,
  side,
  filledStamps = 0,
  qrValue,
  showPrintGuides = false,
  onStampClick,
}: LoyaltyCardFlipProps) {
  return (
    <div className="perspective-1200 w-full">
      <div
        className={`relative w-full aspect-[7/4] preserve-3d transition-transform duration-[450ms] ease-[cubic-bezier(0.23,1,0.32,1)] ${side === "back" ? "rotate-y-180" : ""}`}
      >
        <div className="absolute inset-0 backface-hidden">
          <LoyaltyCardFace
            design={design}
            side="front"
            filledStamps={filledStamps}
            qrValue={qrValue}
            showPrintGuides={showPrintGuides}
            onStampClick={onStampClick}
          />
        </div>
        <div className="absolute inset-0 backface-hidden rotate-y-180">
          <LoyaltyCardFace
            design={design}
            side="back"
            filledStamps={filledStamps}
            qrValue={qrValue}
            showPrintGuides={showPrintGuides}
          />
        </div>
      </div>
    </div>
  );
}
