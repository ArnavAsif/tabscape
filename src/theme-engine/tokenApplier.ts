import type { AppearanceSettings, BackgroundSettings } from '@/types';
import {
  harmonizeAccentColor,
  hexToRgb,
  resolveRegionReadability,
  rgbaCss,
  rgbToHex,
} from '@/theme-engine/colorMath';
import type { BackgroundAnalysisResult } from '@/theme-engine/backgroundAnalyzer';
import { findThemeById } from '@/themes/presets';

const CACHED_TOKENS_KEY = 'tabscape_cached_tokens_v1';

export interface AdaptiveTokenSnapshot {
  scheme: 'light' | 'dark';
  heroLightFg: boolean;
  isMixedContrast: boolean;
  detectedToneLabel: string;
  extractedAccentHex: string;
  heroContrast: number;
  vars: Record<string, string>;
}

export interface AdaptiveResolveOptions {
  analysis: BackgroundAnalysisResult;
  appearance: AppearanceSettings;
  background: BackgroundSettings;
  systemDark: boolean;
  ecoMode: boolean;
  previousScheme?: 'light' | 'dark';
  previousHeroLightFg?: boolean;
}

/**
 * Computes the complete semantic CSS custom property token map from
 * regional background analysis + user preferences (Auto / Light / Dark + optional manual accent).
 */
export function computeAdaptiveTokens({
  analysis,
  appearance,
  background,
  ecoMode,
  previousHeroLightFg,
}: AdaptiveResolveOptions): AdaptiveTokenSnapshot {
  const mode = appearance.appearanceMode ?? 'dark';
  const activeTheme = findThemeById(appearance.themeId);

  // Independent Appearance Mode:
  // - 'dark'  -> Always dark surfaces regardless of theme preset or wallpaper
  // - 'light' -> Full light surfaces ONLY when explicitly selected by the user
  // - 'auto'  -> Dark-first adaptive: keeps dark interface surfaces globally while
  //              intelligently adapting exposed hero readability, text shadows & local scrims
  const isDark = mode !== 'light';

  // Sample the ACTUAL wallpaper region behind the Clock & Greeting (left-anchored in Immersive Mode)
  const localHeroRegion =
    appearance.clockPosition === 'right'
      ? analysis.heroRight
      : appearance.clockPosition === 'center'
      ? analysis.hero
      : analysis.heroLeft;

  const heroRead = resolveRegionReadability(
    localHeroRegion.avgRgb,
    Math.max(
      localHeroRegion.stdDev,
      Math.abs(analysis.heroLeft.luminance - analysis.heroRight.luminance) * 0.45
    ),
    previousHeroLightFg
  );

  // Accent harmony:
  // - Custom uploaded images/videos extract an adaptive accent from actual pixels (when autoAccent=true)
  // - Built-in themes honor the theme's curated atmosphere accent for full-dashboard cohesion
  const isCustomMedia =
    background.type === 'custom-image' || background.type === 'custom-video';
  const useAutoAccent = appearance.autoAccent !== false;
  const accentSource =
    useAutoAccent && isCustomMedia
      ? analysis.accentCandidate
      : useAutoAccent && activeTheme.appearance.primaryColor
      ? hexToRgb(activeTheme.appearance.primaryColor)
      : useAutoAccent
      ? analysis.accentCandidate
      : hexToRgb(appearance.primaryColor);
  const accent = harmonizeAccentColor(accentSource, isDark);

  const primaryHex = useAutoAccent ? accent.accentHex : appearance.primaryColor;
  const primaryFg = accent.accentFgHex;

  // Theme-tinted surface elevation & opacity scale (gives every theme its own atmospheric UI personality)
  const baseOpacity = Math.max(
    analysis.isMixedContrast ? 0.88 : 0.82,
    Math.min(0.98, appearance.widgetOpacity)
  );

  const darkTint = activeTheme.surfaceTint ?? { r: 18, g: 24, b: 38 };
  const darkTintSecondary = {
    r: Math.min(255, darkTint.r + 8),
    g: Math.min(255, darkTint.g + 9),
    b: Math.min(255, darkTint.b + 12),
  };
  const darkTintElevated = {
    r: Math.min(255, darkTint.r + 5),
    g: Math.min(255, darkTint.g + 6),
    b: Math.min(255, darkTint.b + 8),
  };
  const darkTintNav = {
    r: Math.max(6, darkTint.r - 2),
    g: Math.max(8, darkTint.g - 2),
    b: Math.max(12, darkTint.b - 2),
  };

  const surfPrimary = isDark
    ? rgbaCss(darkTint, baseOpacity)
    : rgbaCss({ r: 255, g: 255, b: 255 }, baseOpacity);
  const surfSecondary = isDark
    ? rgbaCss(darkTintSecondary, Math.min(0.96, baseOpacity + 0.04))
    : rgbaCss({ r: 248, g: 249, b: 252 }, Math.min(0.97, baseOpacity + 0.04));
  const surfElevated = isDark ? rgbToHex(darkTintElevated) : '#FFFFFF';
  const surfSearch = isDark
    ? rgbaCss(darkTintElevated, 0.94)
    : rgbaCss({ r: 255, g: 255, b: 255 }, 0.95);
  const surfNav = isDark
    ? rgbaCss(darkTintNav, 0.86)
    : rgbaCss({ r: 255, g: 255, b: 255 }, 0.88);

  // Tooltips always use crisp high-contrast inverted surfaces
  const tooltipBg = isDark ? '#F8FAFC' : '#161925';
  const tooltipFg = isDark ? '#11131D' : '#F8FAFC';
  const tooltipBorder = isDark ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)';

  const blurVal = ecoMode ? '0px' : `${Math.min(16, appearance.glassBlur)}px`;

  const vars: Record<string, string> = {
    '--ts-fg-primary': isDark ? '#F4F6FA' : '#161926',
    '--ts-fg-secondary': isDark ? '#CBD3E1' : '#43485E',
    '--ts-fg-muted': isDark ? '#9BA7BE' : '#5D657A',
    '--ts-placeholder': isDark ? '#A4B0C6' : '#5D657A',
    '--ts-fg-icon': isDark ? '#DCE3F0' : '#353A4E',
    // Legacy aliases preserved for backward compatibility
    '--ts-text': isDark ? '#F4F6FA' : '#161926',
    '--ts-text-muted': isDark ? '#A1ACC2' : '#585F75',

    // Regional hero tokens (clock, date, greeting — localized to actual clock wallpaper region)
    '--ts-hero-fg': heroRead.fgHex,
    '--ts-hero-fg-muted': heroRead.fgMutedHex,
    '--ts-hero-text-shadow': heroRead.textShadow,
    '--ts-hero-scrim': heroRead.scrimRgba,
    '--ts-hero-scrim-blur': heroRead.needsScrim && !ecoMode ? '8px' : '0px',

    // Surfaces
    '--ts-surface': surfPrimary,
    '--ts-surface-primary': surfPrimary,
    '--ts-surface-secondary': surfSecondary,
    '--ts-surface-solid': surfElevated,
    '--ts-surface-elevated': surfElevated,
    '--ts-widget-surface': surfPrimary,
    '--ts-search-surface': surfSearch,
    '--ts-nav-surface': surfNav,

    // Tooltips
    '--ts-tooltip-bg': tooltipBg,
    '--ts-tooltip-fg': tooltipFg,
    '--ts-tooltip-border': tooltipBorder,

    // Borders & Dividers (theme-tinted for cohesive full-dashboard atmosphere)
    '--ts-border': appearance.highContrast
      ? isDark
        ? 'rgba(248, 250, 252, 0.55)'
        : 'rgba(15, 23, 42, 0.55)'
      : isDark
      ? activeTheme.borderTint ?? 'rgba(255, 255, 255, 0.11)'
      : 'rgba(18, 22, 38, 0.085)',
    '--ts-divider': isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(18, 22, 38, 0.07)',

    // Refined natural shadows (never heavy or artificial)
    '--ts-shadow-soft': isDark
      ? '0 10px 28px -12px rgba(0, 0, 0, 0.52), 0 1px 3px rgba(0, 0, 0, 0.3)'
      : '0 8px 24px -10px rgba(20, 24, 42, 0.10), 0 1px 3px rgba(20, 24, 42, 0.05)',
    '--ts-shadow-elevated': isDark
      ? '0 18px 42px -14px rgba(0, 0, 0, 0.65), 0 4px 12px -4px rgba(0, 0, 0, 0.35)'
      : '0 14px 36px -12px rgba(20, 24, 42, 0.14), 0 3px 10px -4px rgba(20, 24, 42, 0.06)',
    '--ts-shadow-crisp': isDark
      ? '0 2px 0 0 rgba(0, 0, 0, 0.45), 0 6px 16px -6px rgba(0, 0, 0, 0.4)'
      : '0 2px 0 0 rgba(20, 24, 42, 0.07), 0 6px 16px -6px rgba(20, 24, 42, 0.06)',

    // Accent & Primary
    '--ts-primary': primaryHex,
    '--ts-primary-fg': primaryFg,
    '--ts-accent': accent.accentHex,
    '--ts-accent-fg': accent.accentFgHex,
    '--ts-accent-soft': accent.accentSoftRgba,

    // Interactive states
    '--ts-hover-surface': isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(18, 22, 38, 0.055)',
    '--ts-active-surface': isDark ? 'rgba(255, 255, 255, 0.13)' : 'rgba(18, 22, 38, 0.095)',
    '--ts-focus-ring': accent.focusRingHex,
    '--ts-focus-ring-soft': accent.focusRingSoftRgba,

    // Semantic statuses (preserved)
    '--ts-success': isDark ? '#34D399' : '#059669',
    '--ts-warning': isDark ? '#FBBF24' : '#D97706',
    '--ts-error': isDark ? '#FB7185' : '#DC2626',

    // Surface blur
    '--ts-blur': blurVal,
  };

  const detectedToneLabel =
    mode === 'light'
      ? 'Light Mode'
      : mode === 'dark'
      ? 'Dark Mode'
      : analysis.isMixedContrast
      ? 'Auto · Dark-First (Contrast Protected)'
      : 'Auto · Dark-First Adaptive';

  return {
    scheme: isDark ? 'dark' : 'light',
    heroLightFg: heroRead.isDarkRegion,
    isMixedContrast: analysis.isMixedContrast,
    detectedToneLabel,
    extractedAccentHex: accent.accentHex,
    heroContrast: heroRead.contrast,
    vars,
  };
}

let lastAppliedScheme: string | null = null;
let lastAppliedMixed: string | null = null;
let lastAppliedVars: Record<string, string> = {};

/** Reset DOM token diff cache (useful in unit tests) */
export function resetTokenApplierCache(): void {
  lastAppliedScheme = null;
  lastAppliedMixed = null;
  lastAppliedVars = {};
}

/** Apply tokens directly to `:root` using key-level diffing to skip redundant style writes */
export function applyAdaptiveTokensToDom(snapshot: AdaptiveTokenSnapshot): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (lastAppliedScheme !== snapshot.scheme) {
    root.dataset.scheme = snapshot.scheme;
    lastAppliedScheme = snapshot.scheme;
  }
  const mixedStr = snapshot.isMixedContrast ? 'true' : 'false';
  if (lastAppliedMixed !== mixedStr) {
    root.dataset.mixedContrast = mixedStr;
    lastAppliedMixed = mixedStr;
  }
  for (const [k, v] of Object.entries(snapshot.vars)) {
    if (lastAppliedVars[k] !== v) {
      root.style.setProperty(k, v);
      lastAppliedVars[k] = v;
    }
  }
}

export function saveCachedTokenSnapshot(snapshot: AdaptiveTokenSnapshot): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CACHED_TOKENS_KEY, JSON.stringify(snapshot));
    }
  } catch {
    // ignore storage quota errors
  }
}

/** Synchronously restore cached tokens before first React render to eliminate theme flash */
export function restoreCachedTokensSynchronously(): AdaptiveTokenSnapshot | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(CACHED_TOKENS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdaptiveTokenSnapshot;
    if (parsed && parsed.vars && typeof parsed.vars === 'object') {
      applyAdaptiveTokensToDom(parsed);
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}
