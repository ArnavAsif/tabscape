import type { BackgroundSettings } from '@/types';
import {
  compositeOver,
  hexToRgb,
  relativeLuminance,
  rgbToHsl,
  type RGB,
} from '@/theme-engine/colorMath';
import { WALLPAPER_LIBRARY } from '@/wallpapers/library';

export interface RegionStats {
  avgRgb: RGB;
  luminance: number;
  stdDev: number;
}

export interface BackgroundAnalysisResult {
  cacheKey: string;
  global: RegionStats;
  topNav: RegionStats;
  hero: RegionStats;
  heroLeft: RegionStats;
  heroRight: RegionStats;
  dock: RegionStats;
  widgets: RegionStats;
  accentCandidate: RGB;
  isDark: boolean;
  isMixedContrast: boolean;
  analyzedAt: number;
}

const ANALYSIS_W = 64;
const ANALYSIS_H = 36;
const analysisCache = new Map<string, BackgroundAnalysisResult>();

/** Compute regional statistics from an RGBA pixel buffer of size w × h */
export function analyzePixelBuffer(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  cacheKey: string,
  overlayRgb?: RGB,
  overlayAlpha = 0,
  brightnessPct = 100
): BackgroundAnalysisResult {
  const bScale = Math.max(0.2, brightnessPct / 100);

  const sampleRegion = (
    x0f: number,
    y0f: number,
    x1f: number,
    y1f: number
  ): RegionStats => {
    const x0 = Math.max(0, Math.floor(x0f * w));
    const y0 = Math.max(0, Math.floor(y0f * h));
    const x1 = Math.min(w, Math.ceil(x1f * w));
    const y1 = Math.min(h, Math.ceil(y1f * h));

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let sumLum = 0;
    let sumLumSq = 0;
    let count = 0;

    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const idx = (y * w + x) * 4;
        let rgb: RGB = {
          r: Math.min(255, (data[idx] ?? 240) * bScale),
          g: Math.min(255, (data[idx + 1] ?? 240) * bScale),
          b: Math.min(255, (data[idx + 2] ?? 240) * bScale),
        };
        if (overlayRgb && overlayAlpha > 0) {
          rgb = compositeOver(overlayRgb, overlayAlpha, rgb);
        }
        const lum = relativeLuminance(rgb);
        sumR += rgb.r;
        sumG += rgb.g;
        sumB += rgb.b;
        sumLum += lum;
        sumLumSq += lum * lum;
        count++;
      }
    }

    if (count === 0) {
      return { avgRgb: { r: 245, g: 245, b: 247 }, luminance: 0.9, stdDev: 0 };
    }

    const avgRgb: RGB = {
      r: sumR / count,
      g: sumG / count,
      b: sumB / count,
    };
    const meanLum = sumLum / count;
    const variance = Math.max(0, sumLumSq / count - meanLum * meanLum);
    return {
      avgRgb,
      luminance: meanLum,
      stdDev: Math.sqrt(variance),
    };
  };

  // Quantize chromatic pixels into 12 hue buckets to find a pleasant dominant accent
  const buckets = Array.from({ length: 12 }, () => ({
    score: 0,
    r: 0,
    g: 0,
    b: 0,
    wSum: 0,
  }));

  for (let i = 0; i < data.length; i += 4) {
    let rgb: RGB = {
      r: Math.min(255, (data[i] ?? 0) * bScale),
      g: Math.min(255, (data[i + 1] ?? 0) * bScale),
      b: Math.min(255, (data[i + 2] ?? 0) * bScale),
    };
    if (overlayRgb && overlayAlpha > 0) {
      rgb = compositeOver(overlayRgb, overlayAlpha, rgb);
    }
    const hsl = rgbToHsl(rgb);
    if (hsl.s < 16 || hsl.l < 12 || hsl.l > 90) continue;
    const bucketIdx = Math.floor((hsl.h % 360) / 30) % 12;
    const bkt = buckets[bucketIdx]!;
    // Favor vivid, mid-lightness colors for tasteful accents
    const weight = (hsl.s / 100) * (1 - Math.abs(hsl.l - 52) / 55);
    bkt.score += weight;
    bkt.r += rgb.r * weight;
    bkt.g += rgb.g * weight;
    bkt.b += rgb.b * weight;
    bkt.wSum += weight;
  }

  let bestBucket = buckets[0]!;
  for (const bkt of buckets) {
    if (bkt.score > bestBucket.score) bestBucket = bkt;
  }

  const global = sampleRegion(0, 0, 1, 1);
  const topNav = sampleRegion(0.08, 0, 0.92, 0.12);
  const hero = sampleRegion(0.16, 0.15, 0.84, 0.45);
  const heroLeft = sampleRegion(0.08, 0.15, 0.48, 0.46);
  const heroRight = sampleRegion(0.52, 0.15, 0.92, 0.46);
  const dock = sampleRegion(0.16, 0.78, 0.84, 0.98);
  const widgets = sampleRegion(0.06, 0.48, 0.94, 0.98);

  const accentCandidate: RGB =
    bestBucket.wSum > 0.5
      ? {
          r: bestBucket.r / bestBucket.wSum,
          g: bestBucket.g / bestBucket.wSum,
          b: bestBucket.b / bestBucket.wSum,
        }
      : { r: 99, g: 102, b: 241 }; // Refined indigo fallback for neutral/monochrome backgrounds

  const splitDelta = Math.abs(heroLeft.luminance - heroRight.luminance);
  const isMixedContrast =
    hero.stdDev > 0.18 || global.stdDev > 0.22 || splitDelta > 0.26;
  const isDark = global.luminance < 0.34;

  return {
    cacheKey,
    global,
    topNav,
    hero,
    heroLeft,
    heroRight,
    dock,
    widgets,
    accentCandidate,
    isDark,
    isMixedContrast,
    analyzedAt: Date.now(),
  };
}

/** Synthesize deterministic analysis for solid, gradient, mesh, or animated preset without DOM image decode */
export function analyzeSyntheticBackground(
  bg: BackgroundSettings,
  fallbackIsDark: boolean
): BackgroundAnalysisResult {
  const key = `syn:${bg.type}:${bg.solidColor}:${bg.gradientColors.join(',')}:${bg.animatedPreset}:${bg.wallpaperId}:${bg.brightness}:${bg.overlayColor}:${bg.overlayOpacity}:${fallbackIsDark}`;
  const cached = analysisCache.get(key);
  if (cached) return cached;

  const overlayRgb = hexToRgb(bg.overlayColor);
  const bScale = Math.max(0.2, bg.brightness / 100);

  const adjust = (hex: string): RGB => {
    const raw = hexToRgb(hex);
    const bright: RGB = {
      r: Math.min(255, raw.r * bScale),
      g: Math.min(255, raw.g * bScale),
      b: Math.min(255, raw.b * bScale),
    };
    return bg.overlayOpacity > 0
      ? compositeOver(overlayRgb, bg.overlayOpacity, bright)
      : bright;
  };

  let baseHex = bg.solidColor;
  let accentHex = '#FF6B6B';
  let stdDev = 0.04;

  if (bg.type === 'solid') {
    baseHex = bg.solidColor;
    accentHex = bg.solidColor;
    stdDev = 0;
  } else if (bg.type === 'linear' || bg.type === 'radial' || bg.type === 'mesh') {
    baseHex = bg.gradientColors[0] ?? bg.solidColor;
    accentHex = bg.gradientColors[1] ?? bg.gradientColors[0] ?? '#6366F1';
    stdDev = 0.09;
  } else if (bg.type === 'animated') {
    const presetMap: Record<string, { base: string; accent: string; std: number }> = {
      'midnight-cosmos': { base: '#0B1325', accent: '#8EB8F5', std: 0.08 },
      'aurora-veil': { base: '#061221', accent: '#2DD4BF', std: 0.12 },
      'celestial-orbit': { base: '#080E1E', accent: '#60A5FA', std: 0.09 },
      'eclipse-noir': { base: '#090707', accent: '#F59E0B', std: 0.11 },
      'ocean-abyss': { base: '#041728', accent: '#22D3EE', std: 0.10 },
      'nebula-drift': { base: '#0E081D', accent: '#C084FC', std: 0.11 },
      'tokyo-after-dark': { base: '#110C20', accent: '#38BDF8', std: 0.11 },
      'liquid-obsidian': { base: '#0D1017', accent: '#94A3B8', std: 0.07 },
      'ember-horizon': { base: '#170B0D', accent: '#F97316', std: 0.12 },
      'moonlit-forest': { base: '#07171B', accent: '#34D399', std: 0.09 },
      'prism-flux': { base: '#0B0F1E', accent: '#22D3EE', std: 0.11 },
      'aurora-flow': { base: '#081022', accent: '#38BDF8', std: 0.12 },
      'ocean-drift': { base: '#061321', accent: '#14B8A6', std: 0.11 },
      'velvet-dusk': { base: '#130C1E', accent: '#C084FC', std: 0.11 },
      'graphite-studio': { base: '#101318', accent: '#94A3B8', std: 0.06 },
      'forest-mist': { base: '#081611', accent: '#34D399', std: 0.10 },
      'liquid-shapes': { base: fallbackIsDark ? '#151B2E' : '#FBF7F2', accent: '#E85D5D', std: 0.14 },
      'floating-blobs': { base: fallbackIsDark ? '#0D1724' : '#EFF5F0', accent: '#2D6A4F', std: 0.08 },
      'soft-aurora': { base: '#0A1A29', accent: '#2DD4BF', std: 0.12 },
      'gradient-waves': { base: fallbackIsDark ? '#0E1B30' : '#E3F0FB', accent: '#3B82F6', std: 0.09 },
      'paper-cutout': { base: fallbackIsDark ? '#1E1B18' : '#F7F1E6', accent: '#C25E3E', std: 0.07 },
      'dreamy-clouds': { base: fallbackIsDark ? '#1B1732' : '#F6EEFB', accent: '#8B5CF6', std: 0.07 },
      'ambient-particles': { base: fallbackIsDark ? '#0D1326' : '#F1F5FA', accent: '#60A5FA', std: 0.06 },
      'retro-geometric': { base: fallbackIsDark ? '#1D1824' : '#FDF5E6', accent: '#EA580C', std: 0.13 },
      'organic-flow': { base: fallbackIsDark ? '#13172B' : '#F5F6FB', accent: '#3B82F6', std: 0.13 },
      'minimal-motion': { base: fallbackIsDark ? '#141417' : '#F5F5F4', accent: '#3F3F46', std: 0.03 },
    };
    const info = presetMap[bg.animatedPreset] ?? presetMap['midnight-cosmos']!;
    baseHex = info.base;
    accentHex = info.accent;
    stdDev = info.std;
  } else if (bg.type === 'wallpaper' || bg.type === 'slideshow' || bg.type === 'time-based') {
    const wp = WALLPAPER_LIBRARY.find((w) => w.id === bg.wallpaperId);
    const darkIds = new Set(['wp-nebula-drift', 'wp-obsidian-silk', 'wp-live-aurora']);
    const isWpDark = wp ? darkIds.has(wp.id) || wp.category === 'dark' || wp.category === 'space' : false;
    baseHex = isWpDark ? '#101727' : '#F7F5F0';
    accentHex = isWpDark ? '#60A5FA' : '#E85D5D';
    stdDev = 0.13;
  }

  const avgRgb = adjust(baseHex);
  const lum = relativeLuminance(avgRgb);
  const region: RegionStats = { avgRgb, luminance: lum, stdDev };
  const result: BackgroundAnalysisResult = {
    cacheKey: key,
    global: region,
    topNav: region,
    hero: region,
    heroLeft: region,
    heroRight: region,
    dock: region,
    widgets: region,
    accentCandidate: adjust(accentHex),
    isDark: lum < 0.34,
    isMixedContrast: stdDev > 0.17,
    analyzedAt: Date.now(),
  };

  analysisCache.set(key, result);
  return result;
}

/**
 * Downsamples an HTMLImageElement or HTMLVideoElement onto a tiny 64×36 canvas
 * respecting object-fit, focal position, brightness, and overlay tint.
 */
export function analyzeMediaElement(
  source: HTMLImageElement | HTMLVideoElement,
  bg: BackgroundSettings,
  cacheKey: string,
  reusableCanvas?: HTMLCanvasElement
): BackgroundAnalysisResult | null {
  if (!reusableCanvas) {
    const cached = analysisCache.get(cacheKey);
    if (cached) return cached;
  }

  const srcW =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const srcH =
    source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  if (!srcW || !srcH) return null;

  const canvas = reusableCanvas ?? document.createElement('canvas');
  canvas.width = ANALYSIS_W;
  canvas.height = ANALYSIS_H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.clearRect(0, 0, ANALYSIS_W, ANALYSIS_H);

  // Match cover / contain / fill geometry
  const dstRatio = ANALYSIS_W / ANALYSIS_H;
  const srcRatio = srcW / srcH;
  const fit = bg.type === 'custom-video' ? 'cover' : bg.customImageFit;

  if (fit === 'fill') {
    ctx.drawImage(source, 0, 0, ANALYSIS_W, ANALYSIS_H);
  } else if (fit === 'contain') {
    const scale = Math.min(ANALYSIS_W / srcW, ANALYSIS_H / srcH);
    const dw = srcW * scale;
    const dh = srcH * scale;
    const dx = ((ANALYSIS_W - dw) * bg.customImagePosition.x) / 100;
    const dy = ((ANALYSIS_H - dh) * bg.customImagePosition.y) / 100;
    ctx.fillStyle = bg.solidColor || '#11131A';
    ctx.fillRect(0, 0, ANALYSIS_W, ANALYSIS_H);
    ctx.drawImage(source, dx, dy, dw, dh);
  } else {
    // Cover with focal position
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (srcRatio > dstRatio) {
      sw = srcH * dstRatio;
      sx = ((srcW - sw) * bg.customImagePosition.x) / 100;
    } else {
      sh = srcW / dstRatio;
      sy = ((srcH - sh) * bg.customImagePosition.y) / 100;
    }
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, ANALYSIS_W, ANALYSIS_H);
  }

  try {
    const imgData = ctx.getImageData(0, 0, ANALYSIS_W, ANALYSIS_H);
    const result = analyzePixelBuffer(
      imgData.data,
      ANALYSIS_W,
      ANALYSIS_H,
      cacheKey,
      hexToRgb(bg.overlayColor),
      bg.overlayOpacity,
      bg.brightness
    );
    if (!reusableCanvas) {
      analysisCache.set(cacheKey, result);
    }
    return result;
  } catch {
    return null;
  }
}

export async function analyzeImageUrl(
  url: string,
  bg: BackgroundSettings,
  cacheKey: string
): Promise<BackgroundAnalysisResult | null> {
  const cached = analysisCache.get(cacheKey);
  if (cached) return cached;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const res = analyzeMediaElement(img, bg, cacheKey);
      resolve(res);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function clearAnalysisCache(): void {
  analysisCache.clear();
}
