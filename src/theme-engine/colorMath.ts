export interface RGB {
  r: number; // 0..255
  g: number; // 0..255
  b: number; // 0..255
}

export interface HSL {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0]! + clean[0]!, 16),
      g: parseInt(clean[1]! + clean[1]!, 16),
      b: parseInt(clean[2]! + clean[2]!, 16),
    };
  }
  if (clean.length >= 6) {
    return {
      r: parseInt(clean.slice(0, 2), 16) || 0,
      g: parseInt(clean.slice(2, 4), 16) || 0,
      b: parseInt(clean.slice(4, 6), 16) || 0,
    };
  }
  return { r: 245, g: 245, b: 247 };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbaCss({ r, g, b }: RGB, alpha: number): string {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Number(clamp(alpha, 0, 1).toFixed(3))})`;
}

/** WCAG 2.1 sRGB relative luminance (0 = pure black, 1 = pure white) */
export function relativeLuminance({ r, g, b }: RGB): number {
  const lin = (c: number) => {
    const s = clamp(c, 0, 255) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG 2.1 contrast ratio between two RGB colors (1..21) */
export function contrastRatio(c1: RGB, c2: RGB): number {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Alpha-composite a translucent foreground over an opaque background RGB */
export function compositeOver(fg: RGB, alpha: number, bg: RGB): RGB {
  const a = clamp(alpha, 0, 1);
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
  };
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 60) {
    rp = c; gp = x;
  } else if (hn < 120) {
    rp = x; gp = c;
  } else if (hn < 180) {
    gp = c; bp = x;
  } else if (hn < 240) {
    gp = x; bp = c;
  } else if (hn < 300) {
    rp = x; bp = c;
  } else {
    rp = c; bp = x;
  }
  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

const DARK_INK: RGB = { r: 20, g: 22, b: 34 };
const LIGHT_INK: RGB = { r: 248, g: 250, b: 252 };

/**
 * Picks optimal dark or light foreground meeting WCAG AA contrast,
 * and computes a local protective scrim opacity if the background region is mixed or borderline.
 */
export function resolveRegionReadability(
  avgBg: RGB,
  luminanceStdDev: number,
  preferredLightFg?: boolean
): {
  isDarkRegion: boolean;
  fgHex: string;
  fgMutedHex: string;
  textShadow: string;
  scrimRgba: string;
  needsScrim: boolean;
  contrast: number;
} {
  const crLight = contrastRatio(LIGHT_INK, avgBg);
  const crDark = contrastRatio(DARK_INK, avgBg);

  // Respect hysteresis preference only when truly borderline (within 0.65 contrast delta)
  let useLightFg: boolean;
  if (preferredLightFg !== undefined && Math.abs(crLight - crDark) < 0.65) {
    useLightFg = preferredLightFg;
  } else {
    useLightFg = crLight >= crDark;
  }

  const chosenFg = useLightFg ? LIGHT_INK : DARK_INK;
  const rawContrast = useLightFg ? crLight : crDark;

  // Complex/high-variance wallpapers (anime art, bright sky + dark foreground) get
  // crisp localized text shadows plus a gentle translucent scrim only when genuinely required
  const isComplex = luminanceStdDev > 0.17;
  const needsScrim = rawContrast < 4.6 || isComplex;

  let scrimOpacity = 0;
  if (needsScrim) {
    // Keep scrim subtle & translucent (capped at 0.38 so it never looks like an opaque box)
    const scrimBase: RGB = useLightFg ? { r: 8, g: 11, b: 20 } : { r: 252, g: 253, b: 255 };
    for (let a = 0.16; a <= 0.38; a += 0.04) {
      const comp = compositeOver(scrimBase, a, avgBg);
      scrimOpacity = a;
      if (contrastRatio(chosenFg, comp) >= 5.0 && (!isComplex || a >= 0.24)) {
        break;
      }
    }
  }

  const scrimBase: RGB = useLightFg ? { r: 8, g: 11, b: 20 } : { r: 252, g: 253, b: 255 };
  const effectiveBg = scrimOpacity > 0 ? compositeOver(scrimBase, scrimOpacity, avgBg) : avgBg;
  const finalContrast = contrastRatio(chosenFg, effectiveBg);

  // Adaptive multi-layer text shadow preserves wallpaper art while guaranteeing effortless legibility
  const textShadow = useLightFg
    ? isComplex || rawContrast < 6.5
      ? '0 2px 22px rgba(4, 8, 20, 0.58), 0 1px 4px rgba(4, 8, 20, 0.65)'
      : '0 2px 16px rgba(4, 8, 20, 0.34), 0 1px 2px rgba(4, 8, 20, 0.28)'
    : isComplex || rawContrast < 6.5
    ? '0 2px 20px rgba(255, 255, 255, 0.78), 0 1px 3px rgba(255, 255, 255, 0.72)'
    : '0 1px 14px rgba(255, 255, 255, 0.52), 0 1px 2px rgba(255, 255, 255, 0.42)';

  return {
    isDarkRegion: useLightFg,
    fgHex: useLightFg ? '#F8FAFC' : '#111524',
    fgMutedHex: useLightFg ? 'rgba(241, 245, 249, 0.86)' : 'rgba(24, 28, 46, 0.80)',
    textShadow,
    scrimRgba: scrimOpacity > 0 ? rgbaCss(scrimBase, scrimOpacity) : 'transparent',
    needsScrim,
    contrast: Number(finalContrast.toFixed(2)),
  };
}

/**
 * Harmonizes a raw extracted wallpaper color into a tasteful, accessible UI accent color
 * with guaranteed readable accent foreground (white or deep ink) and safe saturation/lightness.
 */
export function harmonizeAccentColor(
  candidate: RGB,
  isDarkTheme: boolean
): {
  accentHex: string;
  accentFgHex: string;
  accentSoftRgba: string;
  focusRingHex: string;
  focusRingSoftRgba: string;
} {
  const hsl = rgbToHsl(candidate);
  // If candidate is near-grayscale (neutral wallpaper), choose a refined slate-indigo accent
  const hue = hsl.s < 10 ? 226 : hsl.h;
  const sat = hsl.s < 10 ? (isDarkTheme ? 68 : 62) : clamp(hsl.s, 46, 76);
  // Keep lightness balanced so accent pops cleanly on surface without looking neon or muddy
  let light = isDarkTheme ? clamp(hsl.l, 58, 70) : clamp(hsl.l, 40, 52);

  let rgb = hslToRgb({ h: hue, s: sat, l: light });
  const surfaceBg: RGB = isDarkTheme ? { r: 20, g: 25, b: 38 } : { r: 255, g: 255, b: 255 };

  // Ensure >= 3.2:1 contrast of accent control against surface
  for (let step = 0; step < 8 && contrastRatio(rgb, surfaceBg) < 3.4; step++) {
    light = isDarkTheme ? Math.min(80, light + 3) : Math.max(30, light - 3);
    rgb = hslToRgb({ h: hue, s: sat, l: light });
  }

  // Pick accent foreground (white vs dark ink) with highest WCAG contrast (target >= 4.5:1)
  const crWhite = contrastRatio({ r: 255, g: 255, b: 255 }, rgb);
  const crInk = contrastRatio(DARK_INK, rgb);
  let accentFgHex = crWhite >= crInk ? '#FFFFFF' : '#11131D';

  // If white text is preferred but slightly below 4.5:1 on light mode, darken accent slightly
  if (!isDarkTheme && crWhite >= crInk && crWhite < 4.5) {
    for (let step = 0; step < 6 && contrastRatio({ r: 255, g: 255, b: 255 }, rgb) < 4.5; step++) {
      light = Math.max(30, light - 2.5);
      rgb = hslToRgb({ h: hue, s: sat, l: light });
    }
    accentFgHex =
      contrastRatio({ r: 255, g: 255, b: 255 }, rgb) >= contrastRatio(DARK_INK, rgb)
        ? '#FFFFFF'
        : '#11131D';
  }

  const accentHex = rgbToHex(rgb);
  return {
    accentHex,
    accentFgHex,
    accentSoftRgba: rgbaCss(rgb, isDarkTheme ? 0.22 : 0.14),
    focusRingHex: accentHex,
    focusRingSoftRgba: rgbaCss(rgb, isDarkTheme ? 0.28 : 0.2),
  };
}
