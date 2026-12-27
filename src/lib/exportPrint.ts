"use client";

import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { STAMP_ICON_SVG_INNER } from "@/components/StampIcon";
import { ensureGoogleFontLoaded } from "./googleFonts";
import {
  type CardSizeId,
  type CustomerCard,
  type ProgramDesign,
  type StampIconId,
} from "./types";
import {
  getAppBaseUrl,
  getCanvasFontStack,
  getCardSizeSpec,
  getProgramGoal,
  getStampGridDimensions,
  hexToRgba,
  isLightColor,
  slugify,
} from "./utils";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

async function renderIconImage(
  iconId: StampIconId,
  color: string,
  sizePx: number
): Promise<HTMLImageElement> {
  const inner = STAMP_ICON_SVG_INNER[iconId] || STAMP_ICON_SVG_INNER.star;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return loadImage(url);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 0 && ctx.measureText(out + "…").width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + "…";
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) {
    const usedCount = lines.join(" ").split(/\s+/).filter(Boolean).length;
    const remaining = words.slice(usedCount).join(" ");
    lines.push(
      lines.length === maxLines - 1
        ? truncateText(ctx, remaining, maxWidth)
        : line
    );
  }
  return lines;
}

function traceScallopPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  lobes = 12
) {
  const total = lobes * 2;
  ctx.beginPath();
  for (let i = 0; i < total; i++) {
    const a = (i * Math.PI) / lobes - Math.PI / 2;
    const nextA = ((i + 1) * Math.PI) / lobes - Math.PI / 2;
    const midA = ((i + 0.5) * Math.PI) / lobes - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const nr = (i + 1) % 2 === 0 ? outerR : innerR;
    const cr = i % 2 === 0 ? outerR * 1.03 : innerR * 1.02;
    if (i === 0) {
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.quadraticCurveTo(
      cx + Math.cos(midA) * cr,
      cy + Math.sin(midA) * cr,
      cx + Math.cos(nextA) * nr,
      cy + Math.sin(nextA) * nr
    );
  }
  ctx.closePath();
}

function traceHeartPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  const s = size / 24;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(12, 21.1);
  ctx.bezierCurveTo(6.6, 16.9, 2.3, 13.1, 2.3, 8.5);
  ctx.bezierCurveTo(2.3, 5.3, 4.8, 2.9, 7.8, 2.9);
  ctx.bezierCurveTo(9.5, 2.9, 11.1, 3.7, 12, 5);
  ctx.bezierCurveTo(12.9, 3.7, 14.5, 2.9, 16.2, 2.9);
  ctx.bezierCurveTo(19.2, 2.9, 21.7, 5.3, 21.7, 8.5);
  ctx.bezierCurveTo(21.7, 13.1, 17.4, 16.9, 12, 21.1);
  ctx.closePath();
  ctx.restore();
}

function paintCardPattern(
  ctx: CanvasRenderingContext2D,
  design: ProgramDesign,
  w: number,
  h: number
) {
  const isBarber = design.pattern === "barber";
  ctx.fillStyle = isBarber ? "#FFFFFF" : design.backgroundColor;
  ctx.fillRect(0, 0, w, h);

  const ink = isLightColor(isBarber ? "#FFFFFF" : design.backgroundColor)
    ? design.primaryColor
    : design.textColor;
  const tint = hexToRgba(design.primaryColor, 0.09);
  const tintSoft = hexToRgba(design.accentColor, 0.14);

  if (design.pattern === "dots") {
    ctx.fillStyle = tint;
    for (let x = 20; x < w; x += 34) {
      for (let y = 20; y < h; y += 34) {
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (design.pattern === "grid") {
    ctx.strokeStyle = tint;
    ctx.lineWidth = 1.5;
    for (let x = 0; x < w; x += 42) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 42) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else if (design.pattern === "diagonal") {
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2.5;
    for (let i = -h; i < w + h; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - h, h);
      ctx.stroke();
    }
  } else if (design.pattern === "waves") {
    const g1 = ctx.createRadialGradient(w * 0.95, 0, 20, w * 0.95, 0, w * 0.55);
    g1.addColorStop(0, tintSoft);
    g1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    const g2 = ctx.createRadialGradient(0, h, 20, 0, h, w * 0.5);
    g2.addColorStop(0, tint);
    g2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);
  } else if (design.pattern === "gradient") {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, design.backgroundColor);
    g.addColorStop(1, hexToRgba(design.accentColor, 0.22));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (design.pattern === "kraft") {
    ctx.fillStyle = hexToRgba(ink, 0.1);
    for (let x = 12; x < w; x += 38) {
      for (let y = 14; y < h; y += 34) {
        const ox = ((x * 7 + y * 3) % 19) - 9;
        const oy = ((y * 11 + x) % 17) - 8;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = hexToRgba("#FFFFFF", 0.22);
    for (let x = 22; x < w; x += 48) {
      for (let y = 26; y < h; y += 44) {
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (design.pattern === "checker") {
    const sq = 22;
    ctx.fillStyle = hexToRgba(ink, 0.22);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if ((r + c) % 2 === 0) {
          ctx.fillRect(w - sq * 3 + c * sq, r * sq, sq, sq);
          ctx.fillRect(w - sq * 3 + c * sq, h - sq * 3 + r * sq, sq, sq);
        }
      }
    }
  } else if (design.pattern === "barber") {
    const stripe = 30;
    const whiteGap = 24;
    const step = (stripe + whiteGap) * 2;
    ctx.save();
    for (let i = -h; i < w + h + step; i += step) {
      ctx.fillStyle = design.accentColor;
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + stripe, 0);
      ctx.lineTo(i + stripe - h, h);
      ctx.lineTo(i - h, h);
      ctx.closePath();
      ctx.fill();

      const i2 = i + stripe + whiteGap;
      ctx.fillStyle = design.primaryColor;
      ctx.beginPath();
      ctx.moveTo(i2, 0);
      ctx.lineTo(i2 + stripe, 0);
      ctx.lineTo(i2 + stripe - h, h);
      ctx.lineTo(i2 - h, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Crisp white inner panel
    ctx.fillStyle = "#FFFFFF";
    drawRoundedRect(ctx, 28, 28, w - 56, h - 56, 22);
    ctx.fill();
  } else if (design.pattern === "frame") {
    ctx.strokeStyle = hexToRgba(ink, 0.35);
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 20, 20, w - 40, h - 40, 20);
    ctx.stroke();
  } else if (design.pattern === "confetti") {
    const colors = [
      hexToRgba(design.accentColor, 0.28),
      hexToRgba(ink, 0.2),
      hexToRgba(design.secondaryColor, 0.24),
    ];
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = colors[i % colors.length];
      const cx = (i * 173 + 29) % w;
      const cy = (i * 131 + 47) % h;
      ctx.beginPath();
      ctx.arc(cx, cy, (i % 3) + 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (design.pattern === "trail") {
    ctx.save();
    ctx.strokeStyle = hexToRgba(ink, 0.3);
    ctx.lineWidth = 4.5;
    ctx.setLineDash([14, 14]);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(76, 336);
    ctx.bezierCurveTo(246, 165, 396, 486, 555, 306);
    ctx.bezierCurveTo(714, 126, 834, 474, 978, 294);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle stitched inner print border (skipped when barber/frame already frames)
  if (design.pattern !== "barber" && design.pattern !== "frame") {
    ctx.save();
    ctx.strokeStyle = hexToRgba(ink, 0.16);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 7]);
    drawRoundedRect(ctx, 20, 20, w - 40, h - 40, 20);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Renders a 300 DPI business-card face (3.5" x 2" = 1050 x 600 px) as a PNG data URL.
 */
export async function renderCardFaceDataUrl(
  design: ProgramDesign,
  side: "front" | "back",
  qrUrl: string,
  options?: {
    filledStamps?: number;
    border?: boolean;
    cardCode?: string;
    qrCaption?: string;
    forceQrOnBack?: boolean;
    cardSize?: CardSizeId;
  }
): Promise<string> {
  const spec = getCardSizeSpec(options?.cardSize || design.cardSize);
  const W = 1050;
  const H = 600;
  const outW = spec.widthPx;
  const outH = spec.heightPx;
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  await ensureGoogleFontLoaded(design.customFontName);
  const fontStack = getCanvasFontStack(design.cardFont, design.customFontName);
  const monoStack = '"Google Sans", "Space Grotesk", "Segoe UI", sans-serif';
  const programType = design.programType || "stamp";
  const isPoints = programType === "points";
  const isPunch = programType === "punch";
  const goal = getProgramGoal(design);
  const filledCount = options?.filledStamps ?? 0;
  const remaining = Math.max(0, goal - filledCount);

  // Paint full-bleed background pattern at exact output pixel dimensions
  paintCardPattern(ctx, design, outW, outH);

  if (options?.border) {
    ctx.strokeStyle = hexToRgba(design.primaryColor, 0.16);
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, outW - 3, outH - 3);
  }

  // Uniform scale & vertical center for CR80 so circles and QR codes stay strictly square/round
  if (spec.id === "cr80") {
    const scale = Math.min(outW / W, outH / H);
    const offsetX = (outW - W * scale) / 2;
    const offsetY = (outH - H * scale) / 2;
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
  }

  if (side === "front") {
    // Theme corner artwork accents + oversized faint watermark
    const effBg =
      design.pattern === "barber" ? "#FFFFFF" : design.backgroundColor;
    const isDark = !isLightColor(effBg);
    const artInk = isDark ? design.textColor : design.primaryColor;
    ctx.save();
    ctx.fillStyle = hexToRgba(design.accentColor, 0.14);
    ctx.beginPath();
    ctx.arc(W - 44, 24, 138, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(artInk, 0.16);
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(W - 44, 24, 106, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    try {
      const wmImg = await renderIconImage(
        design.logoIcon,
        hexToRgba(artInk, isDark ? 0.08 : 0.055),
        260
      );
      ctx.save();
      ctx.translate(W - 92, H - 86);
      ctx.rotate(-0.2);
      ctx.drawImage(wmImg, -130, -130, 260, 260);
      ctx.restore();
    } catch {
      // ignore watermark render failures
    }

    // Header icon/logo
    const padX = 58;
    const headerY = 50;
    const badgeSize = 86;
    if (design.logoDataUrl) {
      try {
        const logoImg = await loadImage(design.logoDataUrl);
        ctx.save();
        drawRoundedRect(ctx, padX, headerY, badgeSize, badgeSize, 18);
        ctx.clip();
        ctx.drawImage(logoImg, padX, headerY, badgeSize, badgeSize);
        ctx.restore();
      } catch {
        ctx.fillStyle = design.primaryColor;
        drawRoundedRect(ctx, padX, headerY, badgeSize, badgeSize, 18);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = isDark ? design.secondaryColor : design.primaryColor;
      drawRoundedRect(ctx, padX, headerY, badgeSize, badgeSize, 18);
      ctx.fill();
      const iconImg = await renderIconImage(design.logoIcon, "#FFFFFF", 96);
      ctx.drawImage(iconImg, padX + 20, headerY + 20, 46, 46);
    }

    // Brand name & tagline
    const textX = padX + badgeSize + 24;
    ctx.fillStyle = design.textColor;
    ctx.font = `800 42px ${fontStack}`;
    ctx.textBaseline = "top";
    ctx.fillText(truncateText(ctx, design.businessName, 540), textX, headerY + 8);

    if (design.tagline) {
      ctx.fillStyle = hexToRgba(design.textColor, 0.68);
      ctx.font = `500 22px ${fontStack}`;
      ctx.fillText(truncateText(ctx, design.tagline, 540), textX, headerY + 56);
    }

    // Top-right badge pill
    const pillLabel = isPoints
      ? `${design.pointsPerUnit || 10} PTS / ${design.unitLabel || "$1"}`.toUpperCase()
      : isPunch
        ? `${remaining} OF ${goal} LEFT`
        : `${design.stampsRequired} STAMPS`;
    ctx.font = `700 18px ${fontStack}`;
    const pillW = ctx.measureText(pillLabel).width + 38;
    const pillX = W - padX - pillW;
    const pillY = headerY + 18;
    ctx.fillStyle = design.accentColor;
    drawRoundedRect(ctx, pillX, pillY, pillW, 42, 21);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "middle";
    ctx.fillText(pillLabel, pillX + 19, pillY + 21);

    // Center area: Points balance bar OR Stamp/Punch grid
    if (isPoints) {
      const barY = 345;
      const barW = W - padX * 2;
      const pct = Math.min(1, filledCount / Math.max(1, goal));

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = design.textColor;
      ctx.font = `800 96px ${fontStack}`;
      const numStr = String(filledCount);
      ctx.fillText(numStr, padX, 294);
      const numW = ctx.measureText(numStr).width;
      ctx.font = `700 32px ${fontStack}`;
      ctx.fillStyle = hexToRgba(design.textColor, 0.58);
      ctx.fillText("pts", padX + numW + 14, 290);

      ctx.font = `500 24px ${fontStack}`;
      ctx.fillStyle = hexToRgba(design.textColor, 0.72);
      ctx.fillText(
        remaining > 0
          ? `${remaining} pts to unlock ${design.rewardTitle}`
          : "Reward ready to redeem",
        padX,
        328
      );

      ctx.textAlign = "right";
      ctx.font = `700 26px ${monoStack}`;
      ctx.fillStyle = design.primaryColor;
      ctx.fillText(`${Math.round(pct * 100)}%`, W - padX, 326);

      ctx.fillStyle = hexToRgba(design.primaryColor, 0.14);
      drawRoundedRect(ctx, padX, barY, barW, 34, 17);
      ctx.fill();
      if (pct > 0) {
        ctx.fillStyle = design.accentColor;
        drawRoundedRect(ctx, padX, barY, Math.max(34, barW * pct), 34, 17);
        ctx.fill();
      }
    } else {
      const { cols, rows } = getStampGridDimensions(design.stampsRequired);
      const gridTop = 188;
      const gridBottom = 468;
      const gridLeft = padX;
      const gridRight = W - padX;
      const cellW = (gridRight - gridLeft) / cols;
      const cellH = (gridBottom - gridTop) / rows;
      const stampSize = Math.min(cellW * 0.78, cellH * 0.84, 108);

      const isVectorShape =
        design.stampShape === "scallop" || design.stampShape === "heart";
      const isOutlineShape = design.stampShape === "outline";
      const effectiveBg =
        design.pattern === "barber" ? "#FFFFFF" : design.backgroundColor;
      const darkBg = !isLightColor(effectiveBg);
      const inkOnCard = darkBg ? design.textColor : design.primaryColor;
      const filledIconColor = isLightColor(design.accentColor)
        ? design.primaryColor
        : "#FFFFFF";
      const filledIcon = await renderIconImage(
        design.stampIcon,
        filledIconColor,
        96
      );
      const giftSvg =
        '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>';
      const giftImg = await loadImage(
        `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${design.accentColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${giftSvg}</svg>`)}`
      );

      for (let i = 0; i < design.stampsRequired; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const cx = gridLeft + c * cellW + cellW / 2;
        const cy = gridTop + r * cellH + cellH / 2;
        const isFilled = i < filledCount;
        const isLast = !isPunch && i === design.stampsRequired - 1;

        ctx.save();
        if (isOutlineShape) {
          ctx.fillStyle =
            isFilled || isLast
              ? design.accentColor
              : hexToRgba(effectiveBg, 0.88);
          ctx.strokeStyle =
            isFilled || isLast
              ? design.accentColor
              : hexToRgba(inkOnCard, 0.78);
          ctx.lineWidth = isFilled ? 4 : 3.5;
        } else if (isVectorShape) {
          ctx.fillStyle = isFilled
            ? design.accentColor
            : isLast
              ? hexToRgba(design.accentColor, 0.14)
              : hexToRgba(inkOnCard, darkBg ? 0.12 : 0.065);
          ctx.strokeStyle =
            isFilled || isLast
              ? design.accentColor
              : hexToRgba(inkOnCard, darkBg ? 0.45 : 0.34);
          ctx.lineWidth = design.stampShape === "scallop" ? 3.5 : 3;
          if (!isFilled && design.stampShape === "heart") {
            ctx.setLineDash([7, 5]);
          }
        } else {
          ctx.fillStyle = isFilled
            ? design.accentColor
            : hexToRgba(inkOnCard, darkBg ? 0.08 : 0.045);
          ctx.strokeStyle =
            isFilled || isLast
              ? design.accentColor
              : hexToRgba(inkOnCard, darkBg ? 0.35 : 0.28);
          ctx.lineWidth = 4;
          if (!isFilled) ctx.setLineDash([8, 6]);
        }

        if (design.stampShape === "scallop") {
          traceScallopPath(ctx, cx, cy, stampSize * 0.5, stampSize * 0.41, 12);
          ctx.fill();
          ctx.stroke();
        } else if (design.stampShape === "heart") {
          traceHeartPath(ctx, cx, cy, stampSize * 1.02);
          ctx.fill();
          ctx.stroke();
        } else if (
          design.stampShape === "circle" ||
          design.stampShape === "pill" ||
          design.stampShape === "outline"
        ) {
          ctx.beginPath();
          ctx.arc(cx, cy, stampSize / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          if (design.stampShape === "badge") {
            ctx.translate(cx, cy);
            ctx.rotate(0.06);
            ctx.translate(-cx, -cy);
          }
          drawRoundedRect(
            ctx,
            cx - stampSize / 2,
            cy - stampSize / 2,
            stampSize,
            stampSize,
            design.stampShape === "rounded" ? 18 : 12
          );
          ctx.fill();
          ctx.stroke();
        }
        ctx.setLineDash([]);

        if (isFilled) {
          ctx.drawImage(
            filledIcon,
            cx - stampSize * 0.26,
            cy - stampSize * 0.26,
            stampSize * 0.52,
            stampSize * 0.52
          );
        } else if (isLast && (isOutlineShape || isVectorShape)) {
          ctx.fillStyle = isOutlineShape ? filledIconColor : design.accentColor;
          ctx.font = `800 ${Math.round(stampSize * 0.23)}px ${fontStack}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("FREE", cx, cy + 1);
        } else if (isLast) {
          ctx.drawImage(
            giftImg,
            cx - stampSize * 0.25,
            cy - stampSize * 0.25,
            stampSize * 0.5,
            stampSize * 0.5
          );
        } else {
          ctx.fillStyle = hexToRgba(inkOnCard, 0.55);
          ctx.font = `700 ${Math.round(stampSize * 0.3)}px ${monoStack}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(i + 1), cx, cy + 1);
        }
        ctx.restore();
      }
    }

    // Footer separator + reward rule
    ctx.strokeStyle = hexToRgba(design.primaryColor, 0.16);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, 492);
    ctx.lineTo(W - padX, 492);
    ctx.stroke();

    const effectiveBgForFooter =
      design.pattern === "barber" ? "#FFFFFF" : design.backgroundColor;
    const footerDarkBg = !isLightColor(effectiveBgForFooter);
    const footerText =
      design.pattern === "barber" ? design.primaryColor : design.textColor;
    const brandHighlight = footerDarkBg
      ? design.accentColor
      : design.primaryColor;
    const rewardTextColor =
      footerDarkBg && !isLightColor(design.accentColor)
        ? footerText
        : brandHighlight;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = rewardTextColor;
    ctx.font = `800 30px ${fontStack}`;
    ctx.fillText(truncateText(ctx, design.rewardTitle, 760), padX, 508);

    if (design.frontFooterText) {
      ctx.fillStyle = hexToRgba(footerText, 0.78);
      ctx.font = `500 20px ${fontStack}`;
      ctx.fillText(truncateText(ctx, design.frontFooterText, 760), padX, 546);
    }

    ctx.textAlign = "right";
    ctx.fillStyle = hexToRgba(footerText, 0.72);
    ctx.font = `700 22px ${monoStack}`;
    const rightCount = isPoints
      ? `${filledCount}/${goal} PTS`
      : isPunch
        ? `${remaining} LEFT`
        : `${filledCount}/${goal}`;
    ctx.fillText(
      options?.cardCode ? options.cardCode : rightCount,
      W - padX,
      512
    );
    if (options?.cardCode) {
      ctx.font = `600 15px ${monoStack}`;
      ctx.fillStyle = hexToRgba(design.textColor, 0.55);
      ctx.fillText(
        isPoints ? `${goal} PTS GOAL` : isPunch ? `${goal} SESSIONS` : `0/${goal} STAMPS`,
        W - padX,
        544
      );
    }
  } else {
    // BACK SIDE
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, design.primaryColor);
    grad.addColorStop(1, design.accentColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 14);

    const padX = 62;
    const textMaxW = design.includeQrOnBack ? 610 : W - padX * 2;

    // Small brand label
    ctx.fillStyle = design.primaryColor;
    ctx.font = `800 22px ${fontStack}`;
    ctx.textBaseline = "top";
    ctx.fillText(
      truncateText(ctx, design.businessName.toUpperCase(), textMaxW),
      padX,
      62
    );

    ctx.fillStyle = design.textColor;
    ctx.font = `800 44px ${fontStack}`;
    const headlineLines = wrapText(
      ctx,
      design.backHeadline || "Thanks for visiting!",
      textMaxW,
      2
    );
    let y = 104;
    for (const line of headlineLines) {
      ctx.fillText(line, padX, y);
      y += 50;
    }

    // Contact details
    y = Math.max(y + 24, 240);
    ctx.fillStyle = hexToRgba(design.textColor, 0.86);
    ctx.font = `500 22px ${fontStack}`;
    const details = [
      design.address && `📍  ${design.address}`,
      design.phone && `☎  ${design.phone}`,
      design.website && `🌐  ${design.website}`,
      design.instagram && `IG  ${design.instagram}`,
    ].filter(Boolean) as string[];

    for (const line of details) {
      ctx.fillText(truncateText(ctx, line, textMaxW), padX, y);
      y += 38;
    }

    // Terms at bottom
    if (design.terms) {
      ctx.fillStyle = hexToRgba(design.textColor, 0.58);
      ctx.font = `400 17px ${fontStack}`;
      const termLines = wrapText(ctx, design.terms, textMaxW, 3);
      let ty = 468;
      for (const line of termLines) {
        ctx.fillText(line, padX, ty);
        ty += 24;
      }
    }

    // Subtle StampKit credit on free cards (organic growth mark)
    ctx.fillStyle = hexToRgba(design.textColor, 0.45);
    ctx.font = `600 14px ${fontStack}`;
    ctx.fillText("Made with StampKit", padX, 558);

    // QR Code on right
    if (design.includeQrOnBack || options?.forceQrOnBack) {
      const boxSize = 264;
      const boxX = W - padX - boxSize;
      const boxY = 128;
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = hexToRgba(design.primaryColor, 0.16);
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, boxX, boxY, boxSize, boxSize, 24);
      ctx.fill();
      ctx.stroke();

      const qrDataUrl = await QRCode.toDataURL(qrUrl, {
        width: 480,
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: design.primaryColor, light: "#FFFFFF" },
      });
      const qrImg = await loadImage(qrDataUrl);
      ctx.drawImage(qrImg, boxX + 20, boxY + 20, boxSize - 40, boxSize - 40);

      ctx.fillStyle = design.primaryColor;
      ctx.font = `700 17px ${fontStack}`;
      ctx.textAlign = "center";
      ctx.fillText(
        options?.qrCaption || "SCAN FOR DIGITAL CARD",
        boxX + boxSize / 2,
        boxY + boxSize + 20
      );

      if (options?.cardCode) {
        ctx.font = `700 20px ${monoStack}`;
        ctx.fillStyle = design.textColor;
        ctx.fillText(
          options.cardCode,
          boxX + boxSize / 2,
          boxY + boxSize + 48
        );
      }
    }
  }

  if (spec.id === "cr80") {
    ctx.restore();
  }

  return canvas.toDataURL("image/png");
}

function triggerDownload(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function downloadSingleCardPng(
  design: ProgramDesign,
  side: "front" | "back",
  qrUrl: string,
  cardSize?: CardSizeId
) {
  const spec = getCardSizeSpec(cardSize || design.cardSize);
  const dataUrl = await renderCardFaceDataUrl(design, side, qrUrl, {
    border: true,
    cardSize: spec.id,
  });
  triggerDownload(
    dataUrl,
    `${slugify(design.businessName)}-loyalty-card-${side}-${spec.fileSlug}.png`
  );
}

export async function downloadSingleCardPdf(
  design: ProgramDesign,
  qrUrl: string,
  cardSize?: CardSizeId
) {
  const spec = getCardSizeSpec(cardSize || design.cardSize);
  const front = await renderCardFaceDataUrl(design, "front", qrUrl, {
    cardSize: spec.id,
  });
  const back = await renderCardFaceDataUrl(design, "back", qrUrl, {
    cardSize: spec.id,
  });

  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "in",
    format: [spec.widthIn, spec.heightIn],
  });

  pdf.addImage(front, "PNG", 0, 0, spec.widthIn, spec.heightIn);
  pdf.addPage([spec.widthIn, spec.heightIn], "landscape");
  pdf.addImage(back, "PNG", 0, 0, spec.widthIn, spec.heightIn);

  pdf.save(`${slugify(design.businessName)}-single-card-${spec.fileSlug}.pdf`);
}

export interface SheetExportOptions {
  paperSize: "letter" | "a4";
  cardSize?: CardSizeId;
  includeBacks: boolean;
  showCutMarks: boolean;
}

/**
 * Generates a print-ready sheet of 3.5" x 2" visiting cards or CR80 (3.37" x 2.125")
 * ATM/wallet cards with hairline crop/cut marks and mirrored duplex back columns.
 */
export async function downloadCardSheetPdf(
  design: ProgramDesign,
  qrUrl: string,
  options: SheetExportOptions
) {
  const spec = getCardSizeSpec(options.cardSize || design.cardSize);
  const front = await renderCardFaceDataUrl(design, "front", qrUrl, {
    cardSize: spec.id,
  });
  const back = options.includeBacks
    ? await renderCardFaceDataUrl(design, "back", qrUrl, { cardSize: spec.id })
    : null;

  const isLetter = options.paperSize === "letter";
  const pageW = isLetter ? 8.5 : 8.2677; // inches
  const pageH = isLetter ? 11.0 : 11.6929;
  const cols = 2;
  const rows = isLetter ? spec.letterRows : spec.a4Rows;
  const cardW = spec.widthIn;
  const cardH = spec.heightIn;
  const gapX = 0.25;
  const gapY = isLetter ? (spec.id === "cr80" ? 0.22 : 0.125) : 0.28;

  const totalW = cols * cardW + (cols - 1) * gapX;
  const totalH = rows * cardH + (rows - 1) * gapY;
  const startX = (pageW - totalW) / 2;
  const startY = (pageH - totalH) / 2;

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "in",
    format: isLetter ? "letter" : "a4",
  });

  const drawCutMarks = (x: number, y: number) => {
    const len = 0.16;
    const off = 0.04;
    pdf.setDrawColor(145, 140, 132);
    pdf.setLineWidth(0.008);
    // Top-left
    pdf.line(x - off - len, y, x - off, y);
    pdf.line(x, y - off - len, x, y - off);
    // Top-right
    pdf.line(x + cardW + off, y, x + cardW + off + len, y);
    pdf.line(x + cardW, y - off - len, x + cardW, y - off);
    // Bottom-left
    pdf.line(x - off - len, y + cardH, x - off, y + cardH);
    pdf.line(x, y + cardH + off, x, y + cardH + off + len);
    // Bottom-right
    pdf.line(x + cardW + off, y + cardH, x + cardW + off + len, y + cardH);
    pdf.line(x + cardW, y + cardH + off, x + cardW, y + cardH + off + len);
  };

  // Front sheet
  pdf.setFontSize(8);
  pdf.setTextColor(120, 114, 106);
  pdf.text(
    `${design.businessName} — Fronts (${cols * rows}-up, ${spec.shortLabel} / ${spec.mmLabel}, print at 100% scale / Actual Size)`,
    startX,
    Math.max(0.28, startY - 0.22)
  );

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * (cardW + gapX);
      const y = startY + r * (cardH + gapY);
      pdf.addImage(front, "PNG", x, y, cardW, cardH);
      if (options.showCutMarks) drawCutMarks(x, y);
    }
  }

  // Back sheet (mirrored horizontally for duplex long-edge flip)
  if (back) {
    pdf.addPage(isLetter ? "letter" : "a4", "portrait");
    pdf.setFontSize(8);
    pdf.setTextColor(120, 114, 106);
    pdf.text(
      `${design.businessName} — Backs (flip on long edge for duplex printing)`,
      startX,
      Math.max(0.28, startY - 0.22)
    );

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const mirroredCol = cols - 1 - c;
        const x = startX + mirroredCol * (cardW + gapX);
        const y = startY + r * (cardH + gapY);
        pdf.addImage(back, "PNG", x, y, cardW, cardH);
        if (options.showCutMarks) drawCutMarks(x, y);
      }
    }
  }

  pdf.save(
    `${slugify(design.businessName)}-cards-${spec.fileSlug}-${options.paperSize}-${cols * rows}up.pdf`
  );
}

/**
 * Generates multi-page print sheets where EVERY card has its own unique serial
 * code and unique /card/[token] QR code. Back pages are mirrored horizontally so
 * each unique QR aligns behind its matching front when printed duplex (long edge).
 */
export async function downloadBatchCardSheetPdf(
  design: ProgramDesign,
  cards: CustomerCard[],
  options: SheetExportOptions & { batchLabel?: string; baseUrl?: string }
) {
  if (cards.length === 0) throw new Error("Batch has no cards");

  const spec = getCardSizeSpec(options.cardSize || design.cardSize);
  const isLetter = options.paperSize === "letter";
  const pageW = isLetter ? 8.5 : 8.2677;
  const pageH = isLetter ? 11.0 : 11.6929;
  const cols = 2;
  const rows = isLetter ? spec.letterRows : spec.a4Rows;
  const perSheet = cols * rows;
  const cardW = spec.widthIn;
  const cardH = spec.heightIn;
  const gapX = 0.25;
  const gapY = isLetter ? (spec.id === "cr80" ? 0.22 : 0.125) : 0.28;

  const totalW = cols * cardW + (cols - 1) * gapX;
  const totalH = rows * cardH + (rows - 1) * gapY;
  const startX = (pageW - totalW) / 2;
  const startY = (pageH - totalH) / 2;

  const baseUrl = (options.baseUrl || getAppBaseUrl()).replace(/\/$/, "");
  const totalSheets = Math.ceil(cards.length / perSheet);

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "in",
    format: isLetter ? "letter" : "a4",
  });

  const drawCutMarks = (x: number, y: number) => {
    const len = 0.16;
    const off = 0.04;
    pdf.setDrawColor(145, 140, 132);
    pdf.setLineWidth(0.008);
    pdf.line(x - off - len, y, x - off, y);
    pdf.line(x, y - off - len, x, y - off);
    pdf.line(x + cardW + off, y, x + cardW + off + len, y);
    pdf.line(x + cardW, y - off - len, x + cardW, y - off);
    pdf.line(x - off - len, y + cardH, x - off, y + cardH);
    pdf.line(x, y + cardH + off, x, y + cardH + off + len);
    pdf.line(x + cardW + off, y + cardH, x + cardW + off + len, y + cardH);
    pdf.line(x + cardW, y + cardH + off, x + cardW, y + cardH + off + len);
  };

  for (let sheetIdx = 0; sheetIdx < totalSheets; sheetIdx++) {
    const slice = cards.slice(sheetIdx * perSheet, (sheetIdx + 1) * perSheet);
    if (sheetIdx > 0) {
      pdf.addPage(isLetter ? "letter" : "a4", "portrait");
    }

    // Front sheet header
    pdf.setFontSize(8);
    pdf.setTextColor(100, 110, 122);
    pdf.text(
      `${design.businessName} — ${options.batchLabel || "Unique-QR batch"} · Sheet ${sheetIdx + 1}/${totalSheets} Fronts (${slice.length} cards, 100% scale)`,
      startX,
      Math.max(0.28, startY - 0.22)
    );

    const frontFaces: string[] = [];
    const backFaces: string[] = [];

    for (const card of slice) {
      const cardUrl = `${baseUrl}/card/${card.token}`;
      frontFaces.push(
        await renderCardFaceDataUrl(design, "front", cardUrl, {
          filledStamps: card.stamps,
          cardCode: card.shortCode,
          cardSize: spec.id,
        })
      );
      if (options.includeBacks) {
        backFaces.push(
          await renderCardFaceDataUrl(design, "back", cardUrl, {
            cardCode: card.shortCode,
            qrCaption: "SCAN TO CLAIM & TRACK",
            forceQrOnBack: true,
            cardSize: spec.id,
          })
        );
      }
    }

    slice.forEach((_, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = startX + c * (cardW + gapX);
      const y = startY + r * (cardH + gapY);
      pdf.addImage(frontFaces[idx], "PNG", x, y, cardW, cardH);
      if (options.showCutMarks) drawCutMarks(x, y);
    });

    if (options.includeBacks) {
      pdf.addPage(isLetter ? "letter" : "a4", "portrait");
      pdf.setFontSize(8);
      pdf.setTextColor(100, 110, 122);
      pdf.text(
        `${design.businessName} — ${options.batchLabel || "Unique-QR batch"} · Sheet ${sheetIdx + 1}/${totalSheets} Backs (flip on long edge for duplex alignment)`,
        startX,
        Math.max(0.28, startY - 0.22)
      );

      slice.forEach((_, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const mirroredCol = cols - 1 - c;
        const x = startX + mirroredCol * (cardW + gapX);
        const y = startY + r * (cardH + gapY);
        pdf.addImage(backFaces[idx], "PNG", x, y, cardW, cardH);
        if (options.showCutMarks) drawCutMarks(x, y);
      });
    }
  }

  const labelSlug = slugify(options.batchLabel || "unique-batch");
  pdf.save(
    `${slugify(design.businessName)}-${labelSlug}-${spec.fileSlug}-${options.paperSize}-${cards.length}cards.pdf`
  );
}

export function downloadBatchCodesCsv(
  design: ProgramDesign,
  cards: CustomerCard[],
  batchLabel?: string,
  baseUrl?: string
) {
  const origin = (baseUrl || getAppBaseUrl()).replace(/\/$/, "");
  // Defend against spreadsheet formula injection (=, +, -, @, tab, CR)
  const esc = (val: string | number) => {
    const raw = String(val);
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const rows = [
    ["Short Code", "Status", "Customer Name", "Stamps", "Rewards Redeemed", "Card URL"].join(","),
    ...cards.map((c) =>
      [
        esc(c.shortCode),
        esc(c.isClaimed === false ? "Unclaimed" : "Claimed"),
        esc(c.customerName),
        esc(c.stamps),
        esc(c.rewardsRedeemed),
        esc(`${origin}/card/${c.token}`),
      ].join(",")
    ),
  ];
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slugify(design.businessName)}-${slugify(batchLabel || "batch")}-codes.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadMembersCsv(
  design: ProgramDesign,
  cards: CustomerCard[],
  baseUrl?: string
) {
  const origin = (baseUrl || getAppBaseUrl()).replace(/\/$/, "");
  const goal = getProgramGoal(design);
  // Defend against spreadsheet formula injection (=, +, -, @, tab, CR)
  const esc = (val: string | number) => {
    const raw = String(val);
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const rows = [
    [
      "Customer Name",
      "Short Code",
      "Source",
      "Status",
      "Phone",
      "Email",
      "Current Balance",
      "Goal",
      "Lifetime Earned",
      "Rewards Redeemed",
      "Card URL",
      "Joined At",
      "Last Updated",
    ].join(","),
    ...cards.map((c) =>
      [
        esc(c.customerName),
        esc(c.shortCode),
        esc(c.source || "digital"),
        esc(c.isClaimed === false ? "Unclaimed" : "Active"),
        esc(c.customerPhone || ""),
        esc(c.customerEmail || ""),
        esc(c.stamps),
        esc(goal),
        esc(c.lifetimeStamps),
        esc(c.rewardsRedeemed),
        esc(`${origin}/card/${c.token}`),
        esc(c.createdAt),
        esc(c.updatedAt),
      ].join(",")
    ),
  ];
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slugify(design.businessName)}-members.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface PosterExportOptions {
  format: "a4" | "a5" | "tent";
}

function parseHexRgb(
  hex: string,
  fallback: [number, number, number]
): [number, number, number] {
  const raw = (hex || "").replace("#", "").trim();
  const clean =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

/**
 * Generates a print-ready Counter QR Poster (A4 / A5) or folded Table Tent PDF.
 */
export async function downloadCounterPosterPdf(
  design: ProgramDesign,
  qrUrl: string,
  options: PosterExportOptions
) {
  const qrDataUrl = await QRCode.toDataURL(qrUrl, {
    width: 900,
    margin: 2,
    errorCorrectionLevel: "H",
    color: { dark: design.primaryColor, light: "#FFFFFF" },
  });

  const isTent = options.format === "tent";
  const format = options.format === "a5" ? "a5" : "a4";
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format,
  });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const centerX = pageW / 2;

  const drawPosterPanel = (
    topY: number,
    panelH: number,
    inverted: boolean
  ) => {
    const W = pageW;
    const H = panelH;
    const scale = Math.min(W / 210, H / 297);

    // Background
    pdf.saveGraphicsState();
    const [bgR, bgG, bgB] = parseHexRgb(design.backgroundColor, [245, 246, 248]);
    pdf.setFillColor(bgR, bgG, bgB);
    pdf.rect(0, topY, W, H, "F");

    const [prR, prG, prB] = parseHexRgb(design.primaryColor, [17, 24, 39]);
    const [acR, acG, acB] = parseHexRgb(design.accentColor, [29, 78, 216]);

    // Top bar
    pdf.setFillColor(prR, prG, prB);
    pdf.rect(0, topY, W, 10 * scale + 2, "F");
    pdf.setFillColor(acR, acG, acB);
    pdf.rect(0, topY + 10 * scale + 2, W, 3 * scale + 1, "F");

    if (inverted) {
      // For table tent top half, note cut/fold instructions softly at outer edge
      pdf.setFontSize(8);
      pdf.setTextColor(150, 145, 138);
      pdf.text("BACK PANEL — Fold along center dashed line", centerX, topY + H - 6, {
        align: "center",
      });
    }

    let y = topY + H * 0.14;

    // Business Name
    pdf.setTextColor(prR, prG, prB);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(isTent ? 20 : 28 * scale + 6);
    pdf.text(design.businessName.toUpperCase(), centerX, y, { align: "center" });

    y += isTent ? 7 : 10;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(isTent ? 10 : 12 * scale + 2);
    pdf.setTextColor(100, 94, 86);
    pdf.text("LOYALTY REWARDS CLUB", centerX, y, { align: "center" });

    // Reward Headline
    y += isTent ? 12 : 20;
    pdf.setTextColor(acR, acG, acB);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(isTent ? 22 : 32 * scale + 6);
    const titleLines = pdf.splitTextToSize(design.rewardTitle, W * 0.8);
    pdf.text(titleLines, centerX, y, { align: "center" });
    y += titleLines.length * (isTent ? 9 : 13);

    pdf.setTextColor(prR, prG, prB);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(isTent ? 11 : 14 * scale + 2);
    pdf.text(
      `Collect ${design.stampsRequired} stamps to unlock your free reward`,
      centerX,
      y + 2,
      { align: "center" }
    );

    // Big QR card frame
    const qrSize = isTent ? 54 : Math.min(W * 0.48, H * 0.34);
    const boxPad = isTent ? 5 : 8;
    const boxY = y + (isTent ? 9 : 16);
    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(prR, prG, prB);
    pdf.setLineWidth(0.6);
    pdf.roundedRect(
      centerX - qrSize / 2 - boxPad,
      boxY,
      qrSize + boxPad * 2,
      qrSize + boxPad * 2,
      5,
      5,
      "FD"
    );
    pdf.addImage(qrDataUrl, "PNG", centerX - qrSize / 2, boxY + boxPad, qrSize, qrSize);

    // Scan CTA pill
    const pillY = boxY + qrSize + boxPad * 2 + (isTent ? 6 : 10);
    const pillW = isTent ? 74 : 106;
    const pillH = isTent ? 10 : 14;
    pdf.setFillColor(acR, acG, acB);
    pdf.roundedRect(centerX - pillW / 2, pillY, pillW, pillH, pillH / 2, pillH / 2, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(isTent ? 10 : 13);
    pdf.text("SCAN TO JOIN FREE", centerX, pillY + pillH * 0.66, {
      align: "center",
    });

    // 3-step strip
    if (!isTent) {
      const stepsY = pillY + pillH + 22;
      const stepLabels = [
        ["1", "Scan QR Code", "No app needed"],
        ["2", "Collect Stamps", "On every visit"],
        ["3", "Redeem Reward", "Show your pass"],
      ];
      const colW = (W - 36) / 3;
      stepLabels.forEach(([num, title, sub], idx) => {
        const sx = 18 + idx * colW + colW / 2;
        pdf.setFillColor(prR, prG, prB);
        pdf.circle(sx, stepsY, 5.5, "F");
        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(10);
        pdf.setFont("helvetica", "bold");
        pdf.text(num, sx, stepsY + 1.2, { align: "center" });

        pdf.setTextColor(prR, prG, prB);
        pdf.setFontSize(11);
        pdf.text(title, sx, stepsY + 12, { align: "center" });
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.setTextColor(100, 94, 86);
        pdf.text(sub, sx, stepsY + 17.5, { align: "center" });
      });

      // Footer URL
      pdf.setFontSize(8.5);
      pdf.setTextColor(130, 124, 116);
      pdf.text(qrUrl.replace(/^https?:\/\//, ""), centerX, topY + H - 12, {
        align: "center",
      });
    }

    pdf.restoreGraphicsState();
  };

  if (isTent) {
    // Two identical panels stacked vertically for a folded A4 table tent
    drawPosterPanel(0, pageH / 2, true);
    drawPosterPanel(pageH / 2, pageH / 2, false);
    // Dashed center fold guide
    pdf.setDrawColor(140, 134, 126);
    pdf.setLineWidth(0.4);
    pdf.setLineDashPattern([3, 3], 0);
    pdf.line(0, pageH / 2, pageW, pageH / 2);
    pdf.setLineDashPattern([], 0);
  } else {
    drawPosterPanel(0, pageH, false);
  }

  pdf.save(
    `${slugify(design.businessName)}-qr-${options.format}.pdf`
  );
}
