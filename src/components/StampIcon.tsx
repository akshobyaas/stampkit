"use client";

import type { SVGProps } from "react";
import { type StampIconId } from "@/lib/types";

type SvgShape =
  | { tag: "path"; d: string }
  | { tag: "circle"; cx: number; cy: number; r: number }
  | { tag: "polygon"; points: string };

/**
 * Single source of truth for all 18 stamp icons (24x24 Lucide-compatible paths),
 * shared by both the React preview component and the 300 DPI HTML5 Canvas exporter.
 */
const STAMP_ICON_SHAPES: Record<StampIconId, SvgShape[]> = {
  coffee: [
    { tag: "path", d: "M10 2v2" },
    { tag: "path", d: "M14 2v2" },
    { tag: "path", d: "M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" },
    { tag: "path", d: "M6 2v2" },
  ],
  star: [
    { tag: "polygon", points: "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" },
  ],
  heart: [
    { tag: "path", d: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" },
  ],
  scissors: [
    { tag: "circle", cx: 6, cy: 6, r: 3 },
    { tag: "path", d: "M8.12 8.12 12 12" },
    { tag: "path", d: "M20 4 8.12 15.88" },
    { tag: "circle", cx: 6, cy: 18, r: 3 },
    { tag: "path", d: "M14.8 14.8 20 20" },
  ],
  cake: [
    { tag: "path", d: "m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5" },
    { tag: "path", d: "M16 13v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z" },
    { tag: "path", d: "M7 9V5" },
    { tag: "path", d: "M11 9V5" },
  ],
  car: [
    { tag: "path", d: "M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" },
    { tag: "circle", cx: 7, cy: 17, r: 2 },
    { tag: "path", d: "M9 17h6" },
    { tag: "circle", cx: 17, cy: 17, r: 2 },
  ],
  dumbbell: [
    { tag: "path", d: "M14.4 14.4 9.6 9.6" },
    { tag: "path", d: "M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z" },
    { tag: "path", d: "m21.5 21.5-1.4-1.4" },
    { tag: "path", d: "M3.9 3.9 2.5 2.5" },
    { tag: "path", d: "M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z" },
  ],
  sparkles: [
    { tag: "path", d: "M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" },
  ],
  leaf: [
    { tag: "path", d: "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" },
    { tag: "path", d: "M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" },
  ],
  book: [
    { tag: "path", d: "M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" },
    { tag: "path", d: "M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" },
  ],
  pizza: [
    { tag: "path", d: "M15 11h.01" },
    { tag: "path", d: "M11 15h.01" },
    { tag: "path", d: "M16 16h.01" },
    { tag: "path", d: "m2 16 20 6-6-20A20 20 0 0 0 2 16" },
  ],
  paw: [
    { tag: "circle", cx: 11, cy: 4, r: 2 },
    { tag: "circle", cx: 18, cy: 8, r: 2 },
    { tag: "circle", cx: 20, cy: 16, r: 2 },
    { tag: "path", d: "M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z" },
  ],
  cup: [
    { tag: "path", d: "m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8" },
    { tag: "path", d: "M5 8h14" },
    { tag: "path", d: "M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0" },
    { tag: "path", d: "m12 8 1-6h2" },
  ],
  crown: [
    { tag: "path", d: "M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z" },
    { tag: "path", d: "M5 21h14" },
  ],
  check: [{ tag: "path", d: "M20 6 9 17l-5-5" }],
  flower: [
    { tag: "circle", cx: 12, cy: 12, r: 3 },
    { tag: "path", d: "M12 16.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 1 1 4.5 4.5 4.5 4.5 0 1 1-4.5 4.5" },
  ],
  flame: [
    { tag: "path", d: "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" },
  ],
  ticket: [
    { tag: "path", d: "M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" },
    { tag: "path", d: "M13 5v2" },
    { tag: "path", d: "M13 17v2" },
    { tag: "path", d: "M13 11v2" },
  ],
};

function shapeToSvgMarkup(shape: SvgShape): string {
  if (shape.tag === "path") return `<path d="${shape.d}"/>`;
  if (shape.tag === "circle") {
    return `<circle cx="${shape.cx}" cy="${shape.cy}" r="${shape.r}"/>`;
  }
  return `<polygon points="${shape.points}"/>`;
}

export const STAMP_ICON_SVG_INNER: Record<StampIconId, string> = Object.fromEntries(
  (Object.keys(STAMP_ICON_SHAPES) as StampIconId[]).map((key) => [
    key,
    STAMP_ICON_SHAPES[key].map(shapeToSvgMarkup).join(""),
  ])
) as Record<StampIconId, string>;

export function StampIcon({
  id,
  size = 24,
  strokeWidth = 2,
  ...props
}: {
  id: StampIconId;
  size?: number | string;
} & Omit<SVGProps<SVGSVGElement>, "id">) {
  const shapes = STAMP_ICON_SHAPES[id] || STAMP_ICON_SHAPES.star;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {shapes.map((s, idx) =>
        s.tag === "path" ? (
          <path key={idx} d={s.d} />
        ) : s.tag === "circle" ? (
          <circle key={idx} cx={s.cx} cy={s.cy} r={s.r} />
        ) : (
          <polygon key={idx} points={s.points} />
        )
      )}
    </svg>
  );
}
