"use client";

import { type ProgramDesign } from "@/lib/types";
import { hexToRgba, isLightColor } from "@/lib/utils";
import { StampIcon } from "./StampIcon";

interface CardArtworkProps {
  design: ProgramDesign;
  side: "front" | "back";
  compact?: boolean;
}

/**
 * Layered, theme-aware vector corner illustrations and framing details so
 * every loyalty card feels illustrated and print-worthy — never bare.
 */
export function CardArtwork({ design, side, compact = false }: CardArtworkProps) {
  const isBarber = design.pattern === "barber";
  const effectiveBg = isBarber ? "#FFFFFF" : design.backgroundColor;
  const darkBg = !isLightColor(effectiveBg);
  const ink = darkBg ? design.textColor : design.primaryColor;
  const accent = design.accentColor;

  const lineSoft = hexToRgba(ink, darkBg ? 0.16 : 0.12);
  const lineMid = hexToRgba(ink, darkBg ? 0.24 : 0.18);
  const accentSoft = hexToRgba(accent, darkBg ? 0.22 : 0.14);
  const accentMid = hexToRgba(accent, darkBg ? 0.36 : 0.26);

  const icon = design.logoIcon;
  const isBotanical = icon === "leaf" || icon === "flower";
  const isCafe = icon === "coffee" || icon === "cup";
  const isBeauty = icon === "heart" || icon === "sparkles";
  const isAdventure = icon === "flame" || icon === "car" || design.pattern === "trail";
  const isBakery = icon === "cake" || icon === "pizza";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Subtle inner stitched ticket frame (skipped when barber/frame already frames) */}
      {!isBarber && design.pattern !== "frame" && (
        <div
          className={`absolute rounded-xl border border-dashed ${
            compact ? "inset-[5px]" : "inset-[7px]"
          }`}
          style={{ borderColor: hexToRgba(ink, darkBg ? 0.22 : 0.16) }}
        />
      )}

      {/* Corner ticket notches on left & right middle edge for tactile print feel */}
      {!isBarber && side === "front" && (
        <>
          <span
            className={`absolute -left-2 top-1/2 -translate-y-1/2 rounded-full border ${compact ? "h-4 w-4" : "h-5 w-5"}`}
            style={{
              backgroundColor: "rgba(255,255,255,0.65)",
              borderColor: hexToRgba(ink, 0.2),
            }}
          />
          <span
            className={`absolute -right-2 top-1/2 -translate-y-1/2 rounded-full border ${compact ? "h-4 w-4" : "h-5 w-5"}`}
            style={{
              backgroundColor: "rgba(255,255,255,0.65)",
              borderColor: hexToRgba(ink, 0.2),
            }}
          />
        </>
      )}

      {/* Theme-specific layered corner motifs */}
      {isBotanical && (
        <svg
          viewBox="0 0 360 205"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Top-right botanical olive sprig */}
          <g transform="translate(270,-6)" fill="none" stroke={lineMid} strokeWidth="1.6" strokeLinecap="round">
            <path d="M88 8 C66 28, 42 42, 16 50" />
            <path d="M68 20 C68 6, 56 2, 50 14 C56 22, 62 24, 68 20Z" fill={accentSoft} stroke={lineMid} />
            <path d="M52 32 C42 20, 28 22, 32 34 C38 38, 46 36, 52 32Z" fill={accentSoft} stroke={lineMid} />
            <path d="M62 26 C74 30, 76 44, 62 42 C56 38, 56 30, 62 26Z" fill={lineSoft} stroke={lineMid} />
            <path d="M40 42 C48 48, 46 60, 34 56 C30 50, 34 44, 40 42Z" fill={lineSoft} stroke={lineMid} />
          </g>
          {/* Bottom-left leafy sprig */}
          <g transform="translate(-8,136)" fill="none" stroke={lineMid} strokeWidth="1.6" strokeLinecap="round">
            <path d="M0 64 C22 48, 44 36, 68 28" />
            <path d="M22 48 C18 34, 30 28, 36 40 C32 48, 28 50, 22 48Z" fill={accentSoft} stroke={lineMid} />
            <path d="M36 42 C46 46, 52 58, 38 60 C32 54, 32 46, 36 42Z" fill={lineSoft} stroke={lineMid} />
            <path d="M44 35 C46 22, 60 20, 58 32 C54 36, 48 36, 44 35Z" fill={accentSoft} stroke={lineMid} />
          </g>
          {/* Soft botanical corner arc */}
          <circle cx="348" cy="195" r="46" fill={accentSoft} />
          <circle cx="348" cy="195" r="34" fill="none" stroke={lineSoft} strokeWidth="1.2" strokeDasharray="4 4" />
        </svg>
      )}

      {isCafe && (
        <svg
          viewBox="0 0 360 205"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Floating roasted coffee beans (bottom-left & top-right) */}
          <g fill={accentSoft} stroke={lineMid} strokeWidth="1.5" strokeLinecap="round">
            <g transform="translate(312,48) rotate(-28)">
              <ellipse cx="0" cy="0" rx="11" ry="15" />
              <path d="M0 -13 C-4 -5, 4 5, 0 13" fill="none" />
            </g>
            <g transform="translate(340,78) rotate(32) scale(0.8)">
              <ellipse cx="0" cy="0" rx="11" ry="15" />
              <path d="M0 -13 C-4 -5, 4 5, 0 13" fill="none" />
            </g>
            <g transform="translate(26,172) rotate(24) scale(0.82)">
              <ellipse cx="0" cy="0" rx="11" ry="15" />
              <path d="M0 -13 C-4 -5, 4 5, 0 13" fill="none" />
            </g>
            <g transform="translate(56,192) rotate(-42) scale(0.7)">
              <ellipse cx="0" cy="0" rx="11" ry="15" />
              <path d="M0 -13 C-4 -5, 4 5, 0 13" fill="none" />
            </g>
          </g>
          {/* Subtle espresso cup watermark silhouette bottom-right */}
          <g transform="translate(286,128)" fill="none" stroke={lineSoft} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22 h42 v20 c0 12 -9 20 -21 20 s-21 -8 -21 -20 z" fill={accentSoft} />
            <path d="M54 27 h6 c8 0 8 15 0 15 h-6" />
            <path d="M6 66 h56" />
            <path d="M24 14 c-3 -5 3 -8 0 -13" />
            <path d="M36 14 c-3 -5 3 -8 0 -13" />
          </g>
        </svg>
      )}

      {isBeauty && (
        <svg
          viewBox="0 0 360 205"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Decorative corner ribbon curves */}
          <path d="M276 0 C294 28, 324 38, 360 34 L360 0 Z" fill={accentSoft} />
          <path d="M0 172 C36 168, 66 178, 84 205 L0 205 Z" fill={accentSoft} />
          {/* Playful sparkles */}
          <g fill={accentMid}>
            <path d="M326 48 l2.5 7.5 7.5 2.5 -7.5 2.5 -2.5 7.5 -2.5 -7.5 -7.5 -2.5 7.5 -2.5z" />
            <path d="M298 28 l1.8 5 5 1.8 -5 1.8 -1.8 5 -1.8 -5 -5 -1.8 5 -1.8z" />
            <path d="M34 156 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" />
            <path d="M320 154 l2 5.5 5.5 2 -5.5 2 -2 5.5 -2 -5.5 -5.5 -2 5.5 -2z" />
          </g>
          {/* Scalloped bottom wave accent strip */}
          <path
            d="M0 205 V193 Q15 184 30 193 T60 193 T90 193 T120 193 T150 193 T180 193 T210 193 T240 193 T270 193 T300 193 T330 193 T360 193 V205 Z"
            fill={accentSoft}
          />
        </svg>
      )}

      {isAdventure && (
        <svg
          viewBox="0 0 360 205"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Minimal mountain range silhouette at lower edge */}
          <path
            d="M0 205 L44 166 L80 186 L128 152 L168 182 L216 158 L258 184 L312 146 L360 184 L360 205 Z"
            fill={lineSoft}
          />
          {/* Tiny pine trees */}
          <g fill={lineMid}>
            <path d="M26 176 l7 -16 7 16z M28 166 l5 -11 5 11z" />
            <path d="M332 162 l8 -18 8 18z M335 150 l5 -12 5 12z" />
          </g>
          {/* Compass starburst top-right */}
          <g transform="translate(318,46)" stroke={lineMid} strokeWidth="1.6" fill="none">
            <circle cx="0" cy="0" r="14" strokeDasharray="3 3" />
            <path d="M0 -18 V18 M-18 0 H18" />
          </g>
        </svg>
      )}

      {isBakery && (
        <svg
          viewBox="0 0 360 205"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Soft bakery awning scallops along top right */}
          <path
            d="M210 0 H360 V14 Q345 26 330 14 T300 14 T270 14 T240 14 T210 14 Z"
            fill={accentSoft}
          />
          {/* Cute starburst badge silhouette bottom-right */}
          <g transform="translate(318,164)" fill={accentSoft} stroke={lineMid} strokeWidth="1.4">
            <circle cx="0" cy="0" r="26" />
            <circle cx="0" cy="0" r="20" fill="none" strokeDasharray="3 3" />
          </g>
          {/* Scattered tiny pastry sprinkles */}
          <g fill={accentMid}>
            <rect x="24" y="160" width="9" height="3" rx="1.5" transform="rotate(-24 24 160)" />
            <rect x="46" y="176" width="8" height="3" rx="1.5" transform="rotate(35 46 176)" />
            <rect x="330" y="52" width="9" height="3" rx="1.5" transform="rotate(28 330 52)" />
            <rect x="304" y="68" width="8" height="3" rx="1.5" transform="rotate(-38 304 68)" />
          </g>
        </svg>
      )}

      {!isBotanical && !isCafe && !isBeauty && !isAdventure && !isBakery && (
        <svg
          viewBox="0 0 360 205"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Classic bold editorial starburst & diagonal corner accent */}
          <circle cx="332" cy="24" r="56" fill={accentSoft} />
          <circle
            cx="332"
            cy="24"
            r="42"
            fill="none"
            stroke={lineMid}
            strokeWidth="1.4"
            strokeDasharray="5 4"
          />
          <circle cx="18" cy="192" r="34" fill={lineSoft} />
          {/* Corner editorial brackets */}
          <path
            d="M14 26 V14 H26 M346 26 V14 H334 M14 179 V191 H26 M346 179 V191 H334"
            fill="none"
            stroke={lineMid}
            strokeWidth="1.8"
            strokeLinecap="square"
          />
          {/* Small sparkle accents */}
          <g fill={accentMid}>
            <path d="M312 152 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" />
            <path d="M44 164 l1.5 4.5 4.5 1.5 -4.5 1.5 -1.5 4.5 -1.5 -4.5 -4.5 -1.5 4.5 -1.5z" />
          </g>
        </svg>
      )}

      {/* Oversized faint brand-icon watermark tucked in the lower-right corner */}
      <div
        className={`absolute ${
          compact ? "-bottom-3 -right-3" : "-bottom-4 -right-4"
        } -rotate-12`}
        style={{
          color: ink,
          opacity: darkBg ? 0.08 : 0.055,
        }}
      >
        <StampIcon
          id={icon}
          className={compact ? "h-20 w-20" : "h-28 w-28"}
          strokeWidth={1.5}
        />
      </div>
    </div>
  );
}
