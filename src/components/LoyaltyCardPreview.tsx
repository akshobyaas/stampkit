"use client";

import { useEffect } from "react";
import { GiftIcon } from "@uv-foundry/icons-react";
import { loadGoogleFontInBrowser } from "@/lib/googleFonts";
import { type ProgramDesign } from "@/lib/types";
import {
  getCardFontStack,
  getCardSizeSpec,
  getProgramGoal,
  getStampGridDimensions,
  hexToRgba,
  isLightColor,
} from "@/lib/utils";
import { CardArtwork } from "./CardArtwork";
import { QrCodeImage } from "./QrCodeImage";
import { StampIcon } from "./StampIcon";

function buildScallopPath(lobes = 12, outerR = 48, innerR = 40): string {
  const cx = 50;
  const cy = 50;
  const pts: string[] = [];
  const total = lobes * 2;
  for (let i = 0; i < total; i++) {
    const angle = (i * Math.PI) / lobes - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  let d = `M ${pts[0]}`;
  for (let i = 0; i < total; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % total];
    const midAngle = ((i + 0.5) * Math.PI) / lobes - Math.PI / 2;
    const cr = i % 2 === 0 ? outerR * 1.03 : innerR * 1.02;
    const mx = (cx + Math.cos(midAngle) * cr).toFixed(1);
    const my = (cy + Math.sin(midAngle) * cr).toFixed(1);
    d += ` Q ${mx},${my} ${next}`;
    void curr;
  }
  return d + " Z";
}

const SCALLOP_SVG_PATH = buildScallopPath(12, 47, 39);
const HEART_SVG_PATH =
  "M12 21.1C11.7 21.1 11.4 21 11.2 20.8C6.6 16.9 2.3 13.1 2.3 8.5C2.3 5.3 4.8 2.9 7.8 2.9C9.5 2.9 11.1 3.7 12 5C12.9 3.7 14.5 2.9 16.2 2.9C19.2 2.9 21.7 5.3 21.7 8.5C21.7 13.1 17.4 16.9 12.8 20.8C12.6 21 12.3 21.1 12 21.1Z";

function getPatternStyle(design: ProgramDesign): React.CSSProperties {
  const tint = hexToRgba(design.primaryColor, 0.09);
  const tintSoft = hexToRgba(design.accentColor, 0.12);
  const ink = isLightColor(design.backgroundColor)
    ? design.primaryColor
    : design.textColor;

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
    case "kraft":
      return {
        backgroundColor: design.backgroundColor,
        backgroundImage: [
          `radial-gradient(${hexToRgba(ink, 0.1)} 0.8px, transparent 0.8px)`,
          `radial-gradient(${hexToRgba("#FFFFFF", 0.25)} 0.9px, transparent 0.9px)`,
          `radial-gradient(${hexToRgba(design.secondaryColor, 0.08)} 1px, transparent 1px)`,
        ].join(", "),
        backgroundSize: "19px 19px, 23px 23px, 13px 13px",
        backgroundPosition: "0 0, 7px 11px, 4px 3px",
      };
    case "barber":
      return {
        backgroundColor: "#FFFFFF",
        backgroundImage: `repeating-linear-gradient(-45deg, ${design.accentColor} 0px, ${design.accentColor} 12px, #FFFFFF 12px, #FFFFFF 22px, ${design.primaryColor} 22px, ${design.primaryColor} 34px, #FFFFFF 34px, #FFFFFF 44px)`,
      };
    case "confetti":
      return {
        backgroundColor: design.backgroundColor,
        backgroundImage: [
          `radial-gradient(${hexToRgba(design.accentColor, 0.26)} 1.6px, transparent 1.6px)`,
          `radial-gradient(${hexToRgba(ink, 0.18)} 1.1px, transparent 1.1px)`,
          `radial-gradient(${hexToRgba(design.secondaryColor, 0.2)} 1.3px, transparent 1.3px)`,
        ].join(", "),
        backgroundSize: "28px 28px, 37px 37px, 43px 43px",
        backgroundPosition: "4px 6px, 16px 19px, 27px 5px",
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
    case "outline":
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

function PatternDecorations({
  design,
  darkBg,
  compact,
}: {
  design: ProgramDesign;
  darkBg: boolean;
  compact: boolean;
}) {
  const ink = darkBg ? design.textColor : design.primaryColor;

  if (design.pattern === "checker") {
    const sq = compact ? 6 : 8;
    const checkerStyle: React.CSSProperties = {
      width: sq * 3,
      height: sq * 3,
      backgroundImage: `linear-gradient(45deg, ${hexToRgba(ink, 0.22)} 25%, transparent 25%), linear-gradient(-45deg, ${hexToRgba(ink, 0.22)} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${hexToRgba(ink, 0.22)} 75%), linear-gradient(-45deg, transparent 75%, ${hexToRgba(ink, 0.22)} 75%)`,
      backgroundSize: `${sq * 2}px ${sq * 2}px`,
      backgroundPosition: `0 0, 0 ${sq}px, ${sq}px -${sq}px, -${sq}px 0px`,
    };
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0"
          style={checkerStyle}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0"
          style={checkerStyle}
        />
      </>
    );
  }

  if (design.pattern === "frame") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[6px] sm:inset-[8px] rounded-xl border"
        style={{ borderColor: hexToRgba(ink, 0.35) }}
      />
    );
  }

  if (design.pattern === "trail") {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 350 200"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M 28 112 C 82 55, 132 162, 185 102 C 238 42, 278 158, 326 98"
          fill="none"
          stroke={hexToRgba(ink, 0.32)}
          strokeWidth="2"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (design.pattern === "barber") {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[9px] sm:inset-[11px] rounded-xl bg-white shadow-sm"
      />
    );
  }

  return null;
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
  useEffect(() => {
    if (design.customFontName) {
      loadGoogleFontInBrowser(design.customFontName);
    }
  }, [design.customFontName]);

  const programType = design.programType || "stamp";
  const isPoints = programType === "points";
  const isPunch = programType === "punch";
  const goal = getProgramGoal(design);
  const { cols } = getStampGridDimensions(design.stampsRequired);
  const shapeClass = getStampShapeClass(design.stampShape);
  const isVectorShape =
    design.stampShape === "scallop" || design.stampShape === "heart";
  const isOutlineShape = design.stampShape === "outline";
  const isBarber = design.pattern === "barber";
  const sizeSpec = getCardSizeSpec(design.cardSize);
  const cardFontFamily = getCardFontStack(design.cardFont, design.customFontName);
  const effectiveBg = isBarber ? "#FFFFFF" : design.backgroundColor;
  const darkBg = !isLightColor(effectiveBg);
  const brandHighlight = darkBg ? design.accentColor : design.primaryColor;
  const inkOnCard = darkBg ? design.textColor : design.primaryColor;
  const textOnCard = isBarber ? design.primaryColor : design.textColor;
  const rewardTextColor =
    darkBg && !isLightColor(design.accentColor) ? textOnCard : brandHighlight;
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
      <div className="absolute inset-0 rounded-2xl ring-2 ring-inset ring-ink/80" />
      <div className="absolute inset-x-[3.5%] inset-y-[5.5%] rounded-xl border border-dashed border-brand" />
      <span className="absolute left-[4%] top-[1.5%] rounded bg-brand px-1 py-0.5 font-mono text-[8px] font-bold text-white">
        SAFE ZONE
      </span>
      <span className="absolute bottom-[1.5%] right-[4%] rounded bg-ink px-1 py-0.5 font-mono text-[8px] font-bold text-white">
        TRIM {sizeSpec.shortLabel}
      </span>
    </div>
  ) : null;

  const innerPad = isBarber
    ? compact
      ? "p-5"
      : "p-6 sm:p-7"
    : compact
      ? "p-3.5"
      : "p-5 sm:p-6";

  if (side === "back") {
    return (
      <div
        className={`relative w-full ${sizeSpec.aspectClass} overflow-hidden rounded-2xl border shadow-[0_12px_35px_-12px_rgba(23,21,19,0.22)] flex flex-col justify-between ${innerPad} ${className}`}
        style={{
          ...getPatternStyle(design),
          borderColor: hexToRgba(design.primaryColor, 0.14),
          color: textOnCard,
          fontFamily: cardFontFamily,
        }}
      >
        <PatternDecorations design={design} darkBg={darkBg} compact={compact} />
        <CardArtwork design={design} side="back" compact={compact} />
        {printGuideOverlay}
        {!isBarber && design.pattern !== "frame" && (
          <div
            className="absolute inset-x-0 top-0 h-1.5"
            style={{
              background: `linear-gradient(90deg, ${design.primaryColor} 0%, ${design.accentColor} 100%)`,
            }}
          />
        )}

        <div className="relative z-10 flex h-full items-stretch gap-4 pt-1">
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
                  className="text-xs font-bold truncate"
                  style={{ color: brandHighlight }}
                >
                  {design.businessName}
                </span>
              </div>
              <h4
                className={`font-extrabold leading-tight tracking-tight ${compact ? "text-sm" : "text-base sm:text-lg"}`}
                style={{ color: textOnCard, fontFamily: cardFontFamily }}
              >
                {design.backHeadline || "Thanks for visiting!"}
              </h4>
            </div>

            <div
              className={`space-y-1 opacity-85 ${compact ? "text-[10px]" : "text-[11px]"}`}
              style={{ color: textOnCard }}
            >
              {design.address && (
                <div className="truncate">{design.address}</div>
              )}
              {design.phone && (
                <div className="truncate tabular-nums">{design.phone}</div>
              )}
              {design.website && (
                <div className="truncate">{design.website}</div>
              )}
              {design.instagram && (
                <div className="truncate">{design.instagram}</div>
              )}
            </div>

            {design.terms && (
              <p
                className={`leading-snug opacity-60 line-clamp-2 ${compact ? "text-[8px]" : "text-[9.5px]"}`}
                style={{ color: textOnCard }}
              >
                {design.terms}
              </p>
            )}
            <p
              className={`opacity-45 font-medium ${compact ? "text-[7px]" : "text-[8px]"}`}
              style={{ color: textOnCard }}
            >
              Made with StampKit
            </p>
          </div>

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
                className="mt-1.5 text-[9.5px] font-semibold text-center"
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
      className={`relative w-full ${sizeSpec.aspectClass} overflow-hidden rounded-2xl border shadow-[0_14px_38px_-12px_rgba(23,21,19,0.24)] flex flex-col justify-between ${innerPad} ${className}`}
      style={{
        ...getPatternStyle(design),
        borderColor: hexToRgba(design.primaryColor, 0.16),
        color: textOnCard,
        fontFamily: cardFontFamily,
      }}
    >
      <PatternDecorations design={design} darkBg={darkBg} compact={compact} />
      <CardArtwork design={design} side="front" compact={compact} />
      {printGuideOverlay}

      {/* Header */}
      <div className="relative z-10 flex items-start justify-between gap-3">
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
              style={{
                backgroundColor: darkBg
                  ? design.secondaryColor
                  : design.primaryColor,
              }}
            >
              <StampIcon
                id={design.logoIcon}
                className={compact ? "h-4 w-4" : "h-5 w-5"}
              />
            </div>
          )}
          <div className="min-w-0">
            <h3
              className={`font-extrabold leading-[1.08] tracking-tight truncate ${compact ? "text-base" : "text-xl sm:text-2xl"}`}
              style={{ color: textOnCard, fontFamily: cardFontFamily }}
            >
              {design.businessName || "Your Business"}
            </h3>
            {design.tagline && (
              <p
                className={`truncate opacity-80 ${compact ? "text-[10px]" : "text-xs"}`}
                style={{ color: textOnCard, fontFamily: cardFontFamily }}
              >
                {design.tagline}
              </p>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full font-bold text-white ${compact ? "px-2 py-0.5 text-[8.5px]" : "px-2.5 py-1 text-[10px]"}`}
          style={{ backgroundColor: design.accentColor }}
        >
          {badgeText}
        </span>
      </div>

      {/* Center: Points Balance Bar OR Stamp / Punch Grid */}
      {isPoints ? (
        <div className="relative z-10 my-auto py-1 space-y-2.5">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div
                className={`font-extrabold leading-none tracking-tight tabular-nums ${compact ? "text-2xl" : "text-3xl sm:text-4xl"}`}
                style={{ color: textOnCard }}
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
                style={{ color: textOnCard }}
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
          className={`relative z-10 grid place-items-center ${compact ? "gap-1.5 my-1" : "gap-2 sm:gap-2.5 my-2"}`}
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: design.stampsRequired }).map((_, idx) => {
            const isFilled = idx < filledStamps;
            const isLast = !isPunch && idx === design.stampsRequired - 1;
            const slotSizeClass = compact
              ? "h-7 w-7 sm:h-8 sm:w-8"
              : "h-9 w-9 sm:h-11 sm:w-11";

            const filledIconColor = isLightColor(design.accentColor)
              ? design.primaryColor
              : "#FFFFFF";

            const inner = isFilled ? (
              <StampIcon
                id={design.stampIcon}
                className={compact ? "h-3 w-3" : "h-4 w-4 sm:h-5 sm:w-5"}
                strokeWidth={2.4}
              />
            ) : isLast && (isOutlineShape || isVectorShape) ? (
              <span
                className={`font-extrabold tracking-tight uppercase ${compact ? "text-[6.5px]" : "text-[8px] sm:text-[9px]"}`}
                style={{
                  color:
                    isOutlineShape && !isFilled
                      ? isLightColor(design.accentColor)
                        ? design.primaryColor
                        : "#FFFFFF"
                      : design.accentColor,
                }}
              >
                FREE
              </span>
            ) : isLast ? (
              <GiftIcon
                corner="sharp"
                size={compact ? 12 : 16}
                style={{ color: design.accentColor }}
              />
            ) : (
              <span
                className={`font-mono font-semibold ${isOutlineShape ? "opacity-45" : "opacity-60"} ${compact ? "text-[8.5px]" : "text-[10.5px]"}`}
                style={{ color: inkOnCard }}
              >
                {idx + 1}
              </span>
            );

            // Vector shapes: scallop seal & heart
            if (isVectorShape) {
              const fillColor = isFilled
                ? design.accentColor
                : isLast
                  ? hexToRgba(design.accentColor, 0.14)
                  : hexToRgba(inkOnCard, darkBg ? 0.12 : 0.065);
              const strokeColor =
                isFilled || isLast
                  ? design.accentColor
                  : hexToRgba(inkOnCard, darkBg ? 0.45 : 0.34);

              const content = (
                <>
                  <svg
                    aria-hidden="true"
                    viewBox={
                      design.stampShape === "scallop"
                        ? "0 0 100 100"
                        : "0 0 24 24"
                    }
                    className="absolute inset-0 h-full w-full"
                  >
                    <path
                      d={
                        design.stampShape === "scallop"
                          ? SCALLOP_SVG_PATH
                          : HEART_SVG_PATH
                      }
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={design.stampShape === "scallop" ? 3.5 : 1.5}
                      strokeDasharray={
                        isFilled || design.stampShape === "scallop"
                          ? undefined
                          : "2 1.8"
                      }
                    />
                  </svg>
                  <span
                    className="relative z-10 flex items-center justify-center"
                    style={{
                      color: isFilled ? filledIconColor : inkOnCard,
                    }}
                  >
                    {inner}
                  </span>
                </>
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
                    className={`pressable relative flex items-center justify-center cursor-pointer ${slotSizeClass} ${isFilled ? "animate-stamp-pop" : ""}`}
                  >
                    {content}
                  </button>
                );
              }
              return (
                <div
                  key={idx}
                  className={`relative flex items-center justify-center ${slotSizeClass} ${isFilled ? "animate-stamp-pop" : ""}`}
                >
                  {content}
                </div>
              );
            }

            // Standard & Outline shapes
            const style: React.CSSProperties = isOutlineShape
              ? {
                  backgroundColor: isFilled
                    ? design.accentColor
                    : isLast
                      ? design.accentColor
                      : hexToRgba(effectiveBg, 0.88),
                  borderColor:
                    isFilled || isLast
                      ? design.accentColor
                      : hexToRgba(inkOnCard, 0.78),
                  borderStyle: "solid",
                  borderWidth: isFilled ? 2 : 1.75,
                  color: isFilled || isLast ? filledIconColor : inkOnCard,
                }
              : {
                  backgroundColor: isFilled
                    ? design.accentColor
                    : hexToRgba(inkOnCard, darkBg ? 0.08 : 0.045),
                  borderColor: isFilled
                    ? design.accentColor
                    : isLast
                      ? design.accentColor
                      : hexToRgba(inkOnCard, darkBg ? 0.35 : 0.25),
                  borderStyle: isFilled ? "solid" : "dashed",
                  color: isFilled ? filledIconColor : inkOnCard,
                };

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
                  className={`pressable relative flex items-center justify-center border-2 cursor-pointer ${shapeClass} ${slotSizeClass} ${isFilled ? "animate-stamp-pop" : ""}`}
                  style={style}
                >
                  {inner}
                </button>
              );
            }

            return (
              <div
                key={idx}
                className={`relative flex items-center justify-center border-2 ${shapeClass} ${slotSizeClass} ${isFilled ? "animate-stamp-pop" : ""}`}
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
        className="relative z-10 flex items-center justify-between gap-2 border-t pt-2"
        style={{ borderColor: hexToRgba(inkOnCard, 0.18) }}
      >
        <div className="min-w-0">
          <div
            className={`font-bold truncate ${compact ? "text-[10.5px]" : "text-xs sm:text-sm"}`}
            style={{ color: rewardTextColor, fontFamily: cardFontFamily }}
          >
            {design.rewardTitle || "Free Reward"}
          </div>
          {design.frontFooterText && (
            <div
              className={`truncate opacity-75 ${compact ? "text-[8.5px]" : "text-[10px]"}`}
              style={{ color: textOnCard }}
            >
              {design.frontFooterText}
            </div>
          )}
        </div>
        <span
          className={`shrink-0 font-mono font-semibold opacity-75 ${compact ? "text-[8.5px]" : "text-[10px]"}`}
          style={{ color: textOnCard }}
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
  const sizeSpec = getCardSizeSpec(design.cardSize);
  return (
    <div className="perspective-1200 w-full">
      <div
        className={`relative w-full ${sizeSpec.aspectClass} preserve-3d transition-transform duration-[450ms] ease-[cubic-bezier(0.23,1,0.32,1)] ${side === "back" ? "rotate-y-180" : ""}`}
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
