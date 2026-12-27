import { type CardSizeId, type StampIconId } from "./types";

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || "loyalty-card";
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36);
  return `${prefix}_${time}${rand}`;
}

export function generateToken(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
    const arr = new Uint8Array(12);
    cryptoObj.getRandomValues(arr);
    for (const byte of arr) {
      out += chars[byte % chars.length];
    }
    return out;
  }
  for (let i = 0; i < 12; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function generateShortCode(businessName: string): string {
  const letters = businessName.replace(/[^a-zA-Z]/g, "").toUpperCase();
  const prefix = (letters.slice(0, 3) || "CRD").padEnd(3, "X");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  const expanded =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    return `rgba(23, 21, 19, ${alpha})`;
  }
  const r = parseInt(expanded.slice(0, 2), 16);
  const g = parseInt(expanded.slice(2, 4), 16);
  const b = parseInt(expanded.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function isLightColor(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  const expanded =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) return true;
  const r = parseInt(expanded.slice(0, 2), 16);
  const g = parseInt(expanded.slice(2, 4), 16);
  const b = parseInt(expanded.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const secs = Math.floor(diffMs / 1000);
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function getAppBaseUrl(): string {
  if (typeof window !== "undefined") {
    const envUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (envUrl && envUrl.trim().length > 0) {
      return envUrl.replace(/\/$/, "");
    }
    return window.location.origin;
  }
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
}

export function getStampGridDimensions(count: number): {
  cols: number;
  rows: number;
} {
  if (count <= 4) return { cols: 4, rows: 1 };
  if (count <= 5) return { cols: 5, rows: 1 };
  if (count <= 6) return { cols: 3, rows: 2 };
  if (count <= 8) return { cols: 4, rows: 2 };
  if (count <= 10) return { cols: 5, rows: 2 };
  if (count <= 12) return { cols: 6, rows: 2 };
  return { cols: 5, rows: Math.ceil(count / 5) };
}

export function extractCardTokenFromScan(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  // Match /card/<token> URL
  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const url = new URL(trimmed);
      const parts = url.pathname.split("/").filter(Boolean);
      const cardIdx = parts.indexOf("card");
      if (cardIdx !== -1 && parts[cardIdx + 1]) {
        return parts[cardIdx + 1];
      }
      const codeParam = url.searchParams.get("code");
      if (codeParam) return codeParam;
    }
  } catch {
    // Not a URL, fall through to raw code
  }

  // Match stampkit:<token> format
  if (trimmed.toLowerCase().startsWith("stampkit:")) {
    return trimmed.slice("stampkit:".length).trim();
  }

  return trimmed;
}

export function getProgramGoal(program: {
  programType?: string;
  stampsRequired: number;
  targetPoints?: number;
}): number {
  return program.programType === "points"
    ? program.targetPoints || 100
    : program.stampsRequired;
}

export function getProgramUnitNoun(programType?: string, plural = true): string {
  if (programType === "points") return plural ? "pts" : "pt";
  if (programType === "punch") return plural ? "sessions" : "session";
  return plural ? "stamps" : "stamp";
}

export function getCardFontStack(
  font?: string,
  customFontName?: string | null
): string {
  const custom = (customFontName || "").trim();
  if (custom && /^[A-Za-z0-9 ]{2,60}$/.test(custom)) {
    return `"${custom}", var(--font-space-grotesk), sans-serif`;
  }
  switch (font) {
    case "editorial":
      return 'var(--font-playfair), Georgia, "Times New Roman", serif';
    case "bold":
      return 'var(--font-space-grotesk), "Trebuchet MS", Arial, sans-serif';
    case "poster":
      return 'var(--font-poster), var(--font-space-grotesk), sans-serif';
    case "mono":
      return 'var(--font-google-sans), var(--font-space-grotesk), sans-serif';
    default:
      return 'var(--font-plus-jakarta), sans-serif';
  }
}

export function getCanvasFontStack(
  font?: string,
  customFontName?: string | null
): string {
  const custom = (customFontName || "").trim();
  if (custom && /^[A-Za-z0-9 ]{2,60}$/.test(custom)) {
    return `"${custom}", "Space Grotesk", "Segoe UI", sans-serif`;
  }
  switch (font) {
    case "editorial":
      return '"Playfair Display", Georgia, "Times New Roman", serif';
    case "bold":
      return '"Space Grotesk", "Segoe UI", "Trebuchet MS", sans-serif';
    case "poster":
      return '"Boldonse", "Space Grotesk", "Arial Black", sans-serif';
    case "mono":
      return '"Google Sans", "Space Grotesk", "Segoe UI", sans-serif';
    default:
      return '"Plus Jakarta Sans", "Segoe UI", Arial, sans-serif';
  }
}

export interface CardSizeSpec {
  id: CardSizeId;
  label: string;
  shortLabel: string;
  mmLabel: string;
  widthIn: number;
  heightIn: number;
  widthPx: number;
  heightPx: number;
  aspectClass: string;
  a4Rows: number;
  letterRows: number;
  fileSlug: string;
}

export function getCardSizeSpec(size?: CardSizeId | null): CardSizeSpec {
  if (size === "cr80") {
    return {
      id: "cr80",
      label: "ATM / Wallet (CR80)",
      shortLabel: '3.37" × 2.125"',
      mmLabel: "85.6 × 53.98 mm",
      widthIn: 3.37,
      heightIn: 2.125,
      widthPx: 1011,
      heightPx: 638,
      aspectClass: "aspect-[3370/2125]",
      a4Rows: 4,
      letterRows: 4,
      fileSlug: "cr80-atm",
    };
  }
  return {
    id: "business",
    label: "Visiting Card",
    shortLabel: '3.5" × 2"',
    mmLabel: "88.9 × 50.8 mm",
    widthIn: 3.5,
    heightIn: 2.0,
    widthPx: 1050,
    heightPx: 600,
    aspectClass: "aspect-[7/4]",
    a4Rows: 4,
    letterRows: 5,
    fileSlug: "3.5x2",
  };
}

export const STAMP_ICON_OPTIONS: { id: StampIconId; label: string }[] = [
  { id: "coffee", label: "Coffee" },
  { id: "cup", label: "Boba / Cup" },
  { id: "cake", label: "Bakery" },
  { id: "pizza", label: "Pizza" },
  { id: "scissors", label: "Scissors" },
  { id: "sparkles", label: "Sparkles" },
  { id: "flower", label: "Floral" },
  { id: "dumbbell", label: "Fitness" },
  { id: "car", label: "Car" },
  { id: "paw", label: "Pets" },
  { id: "book", label: "Book" },
  { id: "leaf", label: "Leaf" },
  { id: "star", label: "Star" },
  { id: "heart", label: "Heart" },
  { id: "crown", label: "Crown" },
  { id: "flame", label: "Flame" },
  { id: "ticket", label: "Ticket" },
  { id: "check", label: "Check" },
];
