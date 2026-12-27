export interface GoogleFontPreset {
  family: string;
  category: "Display" | "Serif" | "Script" | "Rounded" | "Sans";
  vibe: string;
}

/** Curated free Google Fonts matching real-world café, salon, barber & retail cards. */
export const GOOGLE_FONT_PRESETS: GoogleFontPreset[] = [
  { family: "Fraunces", category: "Serif", vibe: "Warm artisanal café" },
  { family: "DM Serif Display", category: "Serif", vibe: "Classic boutique" },
  { family: "Abril Fatface", category: "Display", vibe: "Vintage poster" },
  { family: "Archivo Black", category: "Display", vibe: "Bold street food" },
  { family: "Bebas Neue", category: "Display", vibe: "Barber & gym" },
  { family: "Righteous", category: "Display", vibe: "Retro coffee bar" },
  { family: "Shrikhand", category: "Display", vibe: "Groovy display" },
  { family: "Fredoka", category: "Rounded", vibe: "Playful boba & bakery" },
  { family: "Syne", category: "Sans", vibe: "Modern studio" },
  { family: "Poppins", category: "Sans", vibe: "Clean retail" },
  { family: "Pacifico", category: "Script", vibe: "Retro brush script" },
  { family: "Caveat", category: "Script", vibe: "Handwritten note" },
  { family: "Dancing Script", category: "Script", vibe: "Beauty & floral" },
];

const SAFE_FONT_RE = /^[A-Za-z0-9 ]{2,60}$/;

export function sanitizeGoogleFontName(raw?: string | null): string {
  if (!raw) return "";
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!SAFE_FONT_RE.test(cleaned)) return "";
  return cleaned;
}

export function getGoogleFontHref(fontName: string): string {
  const family = fontName.trim().replace(/\s+/g, "+");
  return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%2B/g, "+")}:wght@400;500;600;700;800&display=swap`;
}

/**
 * Fallback CSS URL covering single-weight display fonts (e.g. Pacifico, Abril Fatface,
 * Shrikhand, Bebas Neue) because Google Fonts v2 returns 400 when requesting unsupported weights.
 */
export function getGoogleFontSafeHref(fontName: string): string {
  const family = fontName.trim().replace(/\s+/g, "+");
  return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%2B/g, "+")}&display=swap`;
}

const loadedFonts = new Set<string>();

/** Injects a Google Fonts stylesheet once into document.head (safe for SSR & repeats). */
export function loadGoogleFontInBrowser(rawName?: string | null): void {
  if (typeof document === "undefined") return;
  const family = sanitizeGoogleFontName(rawName);
  if (!family) return;
  const key = family.toLowerCase();
  if (loadedFonts.has(key)) return;
  loadedFonts.add(key);

  const linkId = `stampkit-gfont-${key.replace(/[^a-z0-9]+/g, "-")}`;
  if (document.getElementById(linkId)) return;

  const link = document.createElement("link");
  link.id = linkId;
  link.rel = "stylesheet";
  link.href = getGoogleFontSafeHref(family);
  document.head.appendChild(link);
}

/** Loads a Google Font and waits briefly for browser font faces before canvas PDF/PNG export. */
export async function ensureGoogleFontLoaded(
  rawName?: string | null,
  timeoutMs = 2800
): Promise<string> {
  const family = sanitizeGoogleFontName(rawName);
  if (!family || typeof document === "undefined") return "";

  loadGoogleFontInBrowser(family);
  if (!document.fonts?.load) return family;

  try {
    await Promise.race([
      Promise.allSettled([
        document.fonts.load(`400 42px "${family}"`),
        document.fonts.load(`700 42px "${family}"`),
      ]),
      new Promise((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  } catch {
    // Graceful fallback if offline or font name does not exist on Google Fonts
  }
  return family;
}
