import { ShiurAccentTokens, ShiurDefinition } from '../types';

export const BUILT_IN_THEME_HEX: Readonly<Record<string, string>> = {
  lapis: '#1e3a8a',
  cypress: '#14534e',
  burgundy: '#6d213c',
  ochre: '#7c4a15',
};

const DYNAMIC_STYLE_ELEMENT_ID = 'shiuram-dynamic-themes';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

interface Hsl {
  h: number;
  s: number;
  l: number;
}

const SAFE_CSS_COLOR_RE =
  /^(#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}(?:\.\d+)?\s*,\s*\d{1,3}(?:\.\d+)?\s*,\s*\d{1,3}(?:\.\d+)?(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/i;

const TOKEN_CSS_MAP: ReadonlyArray<readonly [keyof ShiurAccentTokens, string]> = [
  ['primary', '--accent-primary'],
  ['hover', '--accent-hover'],
  ['text', '--accent-text'],
  ['textStrong', '--accent-text-strong'],
  ['fill', '--accent-fill'],
  ['border', '--accent-border'],
  ['soft', '--accent-soft'],
  ['softStrong', '--accent-soft-strong'],
  ['surface', '--accent-surface'],
  ['markBg', '--accent-mark-bg'],
  ['flashBg', '--accent-flash-bg'],
  ['onDark', '--accent-on-dark'],
];

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function normalizeHex(raw: string | undefined | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  const shortMatch = /^#([0-9a-f]{3})$/.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  if (/^#[0-9a-f]{6}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function hexToRgb(hex: string): Rgb {
  const num = parseInt(hex.slice(1), 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex({ r, g, b }: Rgb): string {
  const toHex = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case rn:
        h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
        break;
      case gn:
        h = ((bn - rn) / d + 2) / 6;
        break;
      default:
        h = ((rn - gn) / d + 4) / 6;
        break;
    }
  }
  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToRgb({ h, s, l }: Hsl): Rgb {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let rn = 0;
  let gn = 0;
  let bn = 0;
  if (hn < 60) {
    [rn, gn, bn] = [c, x, 0];
  } else if (hn < 120) {
    [rn, gn, bn] = [x, c, 0];
  } else if (hn < 180) {
    [rn, gn, bn] = [0, c, x];
  } else if (hn < 240) {
    [rn, gn, bn] = [0, x, c];
  } else if (hn < 300) {
    [rn, gn, bn] = [x, 0, c];
  } else {
    [rn, gn, bn] = [c, 0, x];
  }

  return {
    r: (rn + m) * 255,
    g: (gn + m) * 255,
    b: (bn + m) * 255,
  };
}

function rgba(rgb: Rgb, alpha: number): string {
  return `rgba(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}, ${alpha})`;
}

export interface ResolvedShiurAccentPalette {
  light: ShiurAccentTokens;
  dark: ShiurAccentTokens;
}

/**
 * Generates an accessible editorial light/dark CSS token palette from a single base hex color,
 * tuned to match the contrast and surface warmth of the built-in shiur palettes.
 */
export function buildPaletteFromSwatch(rawHex: string): ResolvedShiurAccentPalette | null {
  const hex = normalizeHex(rawHex);
  if (!hex) return null;

  const baseRgb = hexToRgb(hex);
  const { h, s, l } = rgbToHsl(baseRgb);
  const isNeutral = s < 8;

  // Light mode: keep primary & text deep enough for crisp contrast on warm paper (#F8F6F1)
  const lightPrimaryL = clamp(l, 22, 38);
  const lightPrimaryS = isNeutral ? s : clamp(s, 28, 72);
  const lightPrimaryRgb = hslToRgb({ h, s: lightPrimaryS, l: lightPrimaryL });
  const lightHoverRgb = hslToRgb({ h, s: lightPrimaryS, l: clamp(lightPrimaryL - 8, 12, 32) });
  const lightTextStrongRgb = hslToRgb({ h, s: lightPrimaryS, l: clamp(lightPrimaryL - 4, 15, 34) });
  const lightSurfaceRgb = hslToRgb({ h, s: isNeutral ? s : clamp(s * 0.55, 16, 44), l: 95 });

  // Bright tint shared by dark-mode text and overlays on dark images
  const tintS = isNeutral ? s : clamp(s + 8, 42, 78);
  const onDarkRgb = hslToRgb({ h, s: tintS, l: 78 });
  const darkTextStrongRgb = hslToRgb({ h, s: tintS, l: 87 });
  const darkFillRgb = hslToRgb({ h, s: tintS, l: 70 });

  // Dark mode buttons: rich mid-tone so white button text stays legible
  const darkPrimaryL = clamp(lightPrimaryL + 9, 31, 44);
  const darkPrimaryRgb = hslToRgb({ h, s: isNeutral ? s : clamp(s, 28, 68), l: darkPrimaryL });
  const darkHoverRgb = hslToRgb({ h, s: isNeutral ? s : clamp(s, 28, 68), l: clamp(darkPrimaryL + 6, 36, 52) });
  const darkSurfaceRgb = hslToRgb({ h, s: isNeutral ? s : clamp(s * 0.65, 22, 46), l: 14 });

  return {
    light: {
      primary: rgbToHex(lightPrimaryRgb),
      hover: rgbToHex(lightHoverRgb),
      text: rgbToHex(lightPrimaryRgb),
      textStrong: rgbToHex(lightTextStrongRgb),
      fill: rgbToHex(lightPrimaryRgb),
      border: rgba(lightPrimaryRgb, 0.45),
      soft: rgba(lightPrimaryRgb, 0.08),
      softStrong: rgba(lightPrimaryRgb, 0.14),
      surface: rgba(lightSurfaceRgb, 0.92),
      markBg: rgba(lightPrimaryRgb, 0.15),
      flashBg: rgba(lightPrimaryRgb, 0.18),
      onDark: rgbToHex(onDarkRgb),
    },
    dark: {
      primary: rgbToHex(darkPrimaryRgb),
      hover: rgbToHex(darkHoverRgb),
      text: rgbToHex(onDarkRgb),
      textStrong: rgbToHex(darkTextStrongRgb),
      fill: rgbToHex(darkFillRgb),
      border: rgba(darkFillRgb, 0.45),
      soft: rgba(darkFillRgb, 0.12),
      softStrong: rgba(darkFillRgb, 0.2),
      surface: rgba(darkSurfaceRgb, 0.88),
      markBg: rgba(onDarkRgb, 0.24),
      flashBg: rgba(darkFillRgb, 0.22),
      onDark: rgbToHex(onDarkRgb),
    },
  };
}

function sanitizeColor(value: string | undefined): string | null {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  return SAFE_CSS_COLOR_RE.test(trimmed) ? trimmed : null;
}

function mergeWithFallback(
  override: Partial<ShiurAccentTokens> | undefined,
  fallback: ShiurAccentTokens
): ShiurAccentTokens {
  const result: ShiurAccentTokens = { ...fallback };
  if (!override) return result;
  for (const [key] of TOKEN_CSS_MAP) {
    const clean = sanitizeColor(override[key]);
    if (clean) {
      result[key] = clean;
    }
  }
  return result;
}

export function resolveShiurPalette(
  shiur: Pick<ShiurDefinition, 'themeKey' | 'accentSwatch' | 'accentPalette'>
): ResolvedShiurAccentPalette | null {
  const base = buildPaletteFromSwatch(shiur.accentSwatch);
  if (!shiur.accentPalette) return base;

  const fallback = base ?? buildPaletteFromSwatch(BUILT_IN_THEME_HEX.lapis)!;
  return {
    light: mergeWithFallback(shiur.accentPalette.light, fallback.light),
    dark: mergeWithFallback(shiur.accentPalette.dark, fallback.dark),
  };
}

export function isUsingBuiltInTheme(
  shiur: Pick<ShiurDefinition, 'themeKey' | 'accentSwatch' | 'accentPalette'>
): boolean {
  if (shiur.accentPalette) return false;
  const key = String(shiur.themeKey ?? '').trim().toLowerCase();
  const canonicalHex = BUILT_IN_THEME_HEX[key];
  if (!canonicalHex) return false;
  const normalized = normalizeHex(shiur.accentSwatch);
  return !normalized || normalized === canonicalHex;
}

function hashString(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function sanitizeAttrKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Returns the `data-shiur-theme` attribute value for a shiur.
 * Built-in themes keep their canonical key (`lapis`, `cypress`, `burgundy`, `ochre`).
 * Any new or overridden theme receives a deterministic dynamic key backed by injected CSS.
 */
export function getShiurThemeAttr(
  shiur: Pick<ShiurDefinition, 'themeKey' | 'accentSwatch' | 'accentPalette'>
): string {
  const safeKey = sanitizeAttrKey(String(shiur.themeKey ?? '')) || 'custom';
  if (isUsingBuiltInTheme(shiur)) {
    return safeKey;
  }
  const signature = JSON.stringify({
    k: safeKey,
    s: normalizeHex(shiur.accentSwatch) ?? '',
    p: shiur.accentPalette ?? null,
  });
  return `dyn-${safeKey}-${hashString(signature)}`;
}

export function getShiurThemeColor(
  shiur: Pick<ShiurDefinition, 'themeKey' | 'accentSwatch' | 'accentPalette'>,
  isDark: boolean,
  shareColor?: string
): string {
  if (isUsingBuiltInTheme(shiur) && shareColor) {
    return shareColor;
  }
  const palette = resolveShiurPalette(shiur);
  if (isDark) {
    if (palette?.dark.surface) {
      const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(palette.dark.surface);
      if (m) {
        return rgbToHex({ r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) });
      }
      return sanitizeColor(palette.dark.surface) ?? '#111317';
    }
    return shareColor ?? '#111317';
  }
  return palette?.light.primary ?? normalizeHex(shiur.accentSwatch) ?? shareColor ?? '#1e3a8a';
}

function serializeTokens(tokens: Partial<ShiurAccentTokens>): string {
  return TOKEN_CSS_MAP.map(([key, cssVar]) => {
    const val = sanitizeColor(tokens[key]);
    return val ? `  ${cssVar}: ${val};` : '';
  })
    .filter(Boolean)
    .join('\n');
}

/**
 * Injects/updates a single stylesheet in <head> defining light & dark CSS custom properties
 * for every dynamic or overridden shiur theme currently in the catalog.
 */
export function syncDynamicShiurThemes(
  shiurim: ReadonlyArray<Pick<ShiurDefinition, 'themeKey' | 'accentSwatch' | 'accentPalette'>>
): void {
  if (typeof document === 'undefined') return;

  const rules = new Map<string, string>();
  for (const shiur of shiurim) {
    if (isUsingBuiltInTheme(shiur)) continue;
    const attr = getShiurThemeAttr(shiur);
    if (rules.has(attr)) continue;
    const palette = resolveShiurPalette(shiur);
    if (!palette) continue;

    const lightDecls = serializeTokens(palette.light);
    const darkDecls = serializeTokens(palette.dark);
    if (!lightDecls || !darkDecls) continue;

    rules.set(
      attr,
      `[data-shiur-theme="${attr}"] {\n${lightDecls}\n}\n.dark [data-shiur-theme="${attr}"] {\n${darkDecls}\n}`
    );
  }

  let styleEl = document.getElementById(DYNAMIC_STYLE_ELEMENT_ID) as HTMLStyleElement | null;
  if (rules.size === 0) {
    if (styleEl) styleEl.remove();
    return;
  }

  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = DYNAMIC_STYLE_ELEMENT_ID;
    document.head.appendChild(styleEl);
  }
  const css = Array.from(rules.values()).join('\n');
  if (styleEl.textContent !== css) {
    styleEl.textContent = css;
  }
}

export function hasShiurThemeChanged(
  a: Pick<ShiurDefinition, 'themeKey' | 'accentSwatch' | 'accentLabel' | 'accentPalette'>,
  b: Pick<ShiurDefinition, 'themeKey' | 'accentSwatch' | 'accentLabel' | 'accentPalette'>
): boolean {
  return (
    String(a.themeKey ?? '') !== String(b.themeKey ?? '') ||
    (normalizeHex(a.accentSwatch) ?? a.accentSwatch ?? '') !==
      (normalizeHex(b.accentSwatch) ?? b.accentSwatch ?? '') ||
    (a.accentLabel ?? '') !== (b.accentLabel ?? '') ||
    JSON.stringify(a.accentPalette ?? null) !== JSON.stringify(b.accentPalette ?? null)
  );
}
