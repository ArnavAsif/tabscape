import type { AppearanceSettings, BackgroundSettings } from '@/types';
import {
  analyzeMediaElement,
  type BackgroundAnalysisResult,
} from '@/theme-engine/backgroundAnalyzer';
import {
  applyAdaptiveTokensToDom,
  computeAdaptiveTokens,
  type AdaptiveTokenSnapshot,
} from '@/theme-engine/tokenApplier';

interface VideoAdapterOptions {
  video: HTMLVideoElement;
  background: BackgroundSettings;
  appearance: AppearanceSettings;
  systemDark: boolean;
  ecoMode: boolean;
  sampleIntervalMs?: number;
  onSnapshot?: (snapshot: AdaptiveTokenSnapshot) => void;
}

let interactionPauseUntilMs = 0;

/**
 * Briefly pauses live video frame sampling & procedural canvas redraws during active panel
 * open/close transitions so UI animations get 100% main-thread priority (zero stutter).
 */
export function pauseVideoAnalysisTemporarily(durationMs = 280): void {
  interactionPauseUntilMs = Math.max(interactionPauseUntilMs, Date.now() + durationMs);
}

/** Returns true during a brief UI panel/popover transition window */
export function isInteractionTransitionActive(): boolean {
  return Date.now() < interactionPauseUntilMs;
}

/**
 * Lightweight, non-React video background appearance adapter:
 * - Samples small 64×36 downsampled frames every 1.8s–3s (never per-frame)
 * - Uses EMA smoothing + volatility dampening so rapid scene cuts never flicker text
 * - Updates CSS custom properties directly on :root (zero React re-renders!)
 * - Automatically pauses when tab hidden or video paused, and cleans up on dispose
 */
export class VideoAppearanceAdapter {
  private timer: number | null = null;
  private canvas: HTMLCanvasElement;
  private smoothedHeroLum: number | null = null;
  private smoothedHeroRgb: { r: number; g: number; b: number } | null = null;
  private smoothedHeroLeftRgb: { r: number; g: number; b: number } | null = null;
  private smoothedGlobalLum: number | null = null;
  private recentDeltas: number[] = [];
  private lastScheme: 'light' | 'dark' | undefined;
  private lastHeroLightFg: boolean | undefined;
  private disposed = false;

  constructor(private opts: VideoAdapterOptions) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 64;
    this.canvas.height = 36;
  }

  start(): void {
    if (this.disposed) return;
    this.stop();
    const interval = Math.max(1000, this.opts.sampleIntervalMs ?? (this.opts.ecoMode ? 3200 : 1800));
    // Sample once shortly after start, then at low cadence
    this.sampleNow();
    this.timer = window.setInterval(() => {
      this.sampleNow();
    }, interval);
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  updateOptions(next: Partial<VideoAdapterOptions>): void {
    this.opts = { ...this.opts, ...next };
  }

  sampleNow(): void {
    if (this.disposed) return;
    if (Date.now() < interactionPauseUntilMs) return;
    const { video, background, appearance, systemDark, ecoMode } = this.opts;
    if (
      typeof document !== 'undefined' &&
      document.visibilityState !== 'visible'
    ) {
      return;
    }
    if (video.paused || video.ended || video.readyState < 2) {
      return;
    }

    const raw = analyzeMediaElement(video, background, 'video-live', this.canvas);
    if (!raw) return;

    // Exponential Moving Average smoothing (alpha = 0.32) on BOTH luminance AND RGB prevents abrupt jumps/flicker
    const alpha = 0.32;
    const blendRgb = (
      prev: { r: number; g: number; b: number },
      next: { r: number; g: number; b: number }
    ) => ({
      r: prev.r * (1 - alpha) + next.r * alpha,
      g: prev.g * (1 - alpha) + next.g * alpha,
      b: prev.b * (1 - alpha) + next.b * alpha,
    });

    if (
      this.smoothedGlobalLum === null ||
      this.smoothedHeroLum === null ||
      !this.smoothedHeroRgb ||
      !this.smoothedHeroLeftRgb
    ) {
      this.smoothedGlobalLum = raw.global.luminance;
      this.smoothedHeroLum = raw.heroLeft.luminance;
      this.smoothedHeroRgb = { ...raw.hero.avgRgb };
      this.smoothedHeroLeftRgb = { ...raw.heroLeft.avgRgb };
    } else {
      const delta = Math.abs(raw.heroLeft.luminance - this.smoothedHeroLum);
      this.recentDeltas.push(delta);
      if (this.recentDeltas.length > 4) this.recentDeltas.shift();
      this.smoothedGlobalLum =
        this.smoothedGlobalLum * (1 - alpha) + raw.global.luminance * alpha;
      this.smoothedHeroLum =
        this.smoothedHeroLum * (1 - alpha) + raw.heroLeft.luminance * alpha;
      this.smoothedHeroRgb = blendRgb(this.smoothedHeroRgb, raw.hero.avgRgb);
      this.smoothedHeroLeftRgb = blendRgb(this.smoothedHeroLeftRgb, raw.heroLeft.avgRgb);
    }

    // Detect rapidly changing video scenes -> enable gentle protective contrast instead of flickering
    const avgVolatility =
      this.recentDeltas.length > 0
        ? this.recentDeltas.reduce((a, b) => a + b, 0) / this.recentDeltas.length
        : 0;
    const isVolatile = avgVolatility > 0.14;

    const smoothed: BackgroundAnalysisResult = {
      ...raw,
      global: { ...raw.global, luminance: this.smoothedGlobalLum },
      hero: {
        ...raw.hero,
        avgRgb: this.smoothedHeroRgb,
        luminance: this.smoothedHeroLum,
        stdDev: isVolatile ? Math.max(raw.hero.stdDev, 0.22) : raw.hero.stdDev,
      },
      heroLeft: {
        ...raw.heroLeft,
        avgRgb: this.smoothedHeroLeftRgb,
        luminance: this.smoothedHeroLum,
        stdDev: isVolatile ? Math.max(raw.heroLeft.stdDev, 0.22) : raw.heroLeft.stdDev,
      },
      isDark: this.smoothedGlobalLum < 0.36,
      isMixedContrast: raw.isMixedContrast || isVolatile,
    };

    const snapshot = computeAdaptiveTokens({
      analysis: smoothed,
      appearance,
      background,
      systemDark,
      ecoMode,
      previousScheme: this.lastScheme,
      previousHeroLightFg: this.lastHeroLightFg,
    });
    this.lastScheme = snapshot.scheme;
    this.lastHeroLightFg = snapshot.heroLightFg;
    applyAdaptiveTokensToDom(snapshot);
    this.opts.onSnapshot?.(snapshot);
  }

  dispose(): void {
    this.disposed = true;
    this.stop();
    this.canvas.width = 0;
    this.canvas.height = 0;
  }
}
