import { describe, it, expect } from 'vitest';
import {
  contrastRatio,
  harmonizeAccentColor,
  hexToRgb,
  relativeLuminance,
  resolveRegionReadability,
} from '@/theme-engine/colorMath';
import { analyzePixelBuffer } from '@/theme-engine/backgroundAnalyzer';
import { computeAdaptiveTokens } from '@/theme-engine/tokenApplier';
import { BRAND_ICONS, matchBrandIcon } from '@/icons/BrandIcons';
import { SPACE_ICON_OPTIONS } from '@/icons/SpaceIcons';
import { formatTemperature } from '@/services/weatherService';
import { CURRENT_SCHEMA_VERSION, migrateState } from '@/storage/chromeStorage';
import { createDefaultAppearance, createDefaultBackground, createDefaultState } from '@/stores/defaults';

function makeSolidBuffer(w: number, h: number, hex: string): Uint8ClampedArray {
  const { r, g, b } = hexToRgb(hex);
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    buf[i * 4] = r;
    buf[i * 4 + 1] = g;
    buf[i * 4 + 2] = b;
    buf[i * 4 + 3] = 255;
  }
  return buf;
}

function makeSplitBuffer(w: number, h: number, leftHex: string, rightHex: string): Uint8ClampedArray {
  const left = hexToRgb(leftHex);
  const right = hexToRgb(rightHex);
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = x < w / 2 ? left : right;
      const idx = (y * w + x) * 4;
      buf[idx] = c.r;
      buf[idx + 1] = c.g;
      buf[idx + 2] = c.b;
      buf[idx + 3] = 255;
    }
  }
  return buf;
}

describe('Adaptive Color Math & WCAG Contrast Protection', () => {
  it('computes accurate WCAG 2.1 luminance and contrast ratios', () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBeCloseTo(0, 4);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 4);
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21, 1);
  });

  it('guarantees >= 4.5:1 readable contrast across extreme & mixed backgrounds', () => {
    const cases = [
      { name: 'pure white', hex: '#FFFFFF', std: 0, expectDarkFg: true },
      { name: 'pure black', hex: '#000000', std: 0, expectDarkFg: false },
      { name: 'bright yellow', hex: '#FEF08A', std: 0.02, expectDarkFg: true },
      { name: 'deep blue', hex: '#1E3A8A', std: 0.03, expectDarkFg: false },
      { name: 'saturated red', hex: '#DC2626', std: 0.04, expectDarkFg: false },
      { name: 'mixed contrast sky+mountain', hex: '#7A8390', std: 0.34, expectDarkFg: false },
    ];
    for (const c of cases) {
      const res = resolveRegionReadability(hexToRgb(c.hex), c.std);
      expect(res.contrast, `${c.name} contrast`).toBeGreaterThanOrEqual(4.5);
      if (c.std > 0.2) {
        expect(res.needsScrim).toBe(true);
        expect(res.scrimRgba).not.toBe('transparent');
      }
    }
  });

  it('harmonizes harsh/neutral colors into accessible UI accents', () => {
    for (const hex of ['#FFFF00', '#000000', '#FFFFFF', '#FF0000', '#808080']) {
      for (const dark of [false, true]) {
        const res = harmonizeAccentColor(hexToRgb(hex), dark);
        const fgContrast = contrastRatio(hexToRgb(res.accentFgHex), hexToRgb(res.accentHex));
        expect(fgContrast).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe('Regional Background Pixel Analysis Matrix', () => {
  it('classifies pure white, pure black, bright yellow, deep blue, and split-contrast images accurately', () => {
    const white = analyzePixelBuffer(makeSolidBuffer(64, 36, '#FFFFFF'), 64, 36, 'white');
    expect(white.isDark).toBe(false);
    expect(white.isMixedContrast).toBe(false);

    const black = analyzePixelBuffer(makeSolidBuffer(64, 36, '#000000'), 64, 36, 'black');
    expect(black.isDark).toBe(true);
    expect(black.isMixedContrast).toBe(false);

    const yellow = analyzePixelBuffer(makeSolidBuffer(64, 36, '#FEF08A'), 64, 36, 'yellow');
    expect(yellow.isDark).toBe(false);

    const deepBlue = analyzePixelBuffer(makeSolidBuffer(64, 36, '#1E3A8A'), 64, 36, 'blue');
    expect(deepBlue.isDark).toBe(true);

    const splitLR = analyzePixelBuffer(makeSplitBuffer(64, 36, '#FFFFFF', '#0A0D14'), 64, 36, 'split-lr');
    expect(splitLR.isMixedContrast).toBe(true);
    expect(splitLR.heroLeft.luminance).toBeGreaterThan(0.8);
    expect(splitLR.heroRight.luminance).toBeLessThan(0.05);

    const splitRL = analyzePixelBuffer(makeSplitBuffer(64, 36, '#0A0D14', '#FFFFFF'), 64, 36, 'split-rl');
    expect(splitRL.isMixedContrast).toBe(true);

    // Ensure token applier automatically engages protective hero scrim on split-contrast image
    const tokens = computeAdaptiveTokens({
      analysis: splitLR,
      appearance: createDefaultAppearance(),
      background: createDefaultBackground(),
      systemDark: false,
      ecoMode: false,
    });
    expect(tokens.isMixedContrast).toBe(true);
    expect(tokens.vars['--ts-hero-scrim']).not.toBe('transparent');
    expect(tokens.heroContrast).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Authentic Brand Icon System & Storage v1 -> v2 Migration', () => {
  it('provides 24 recognizable brand SVGs and resolves domains automatically', () => {
    expect(BRAND_ICONS.length).toBeGreaterThanOrEqual(24);
    expect(matchBrandIcon(undefined, 'https://www.youtube.com/watch?v=1')?.key).toBe('youtube');
    expect(matchBrandIcon(undefined, 'https://mail.google.com/mail/u/0/')?.key).toBe('gmail');
    expect(matchBrandIcon(undefined, 'https://open.spotify.com/playlist/1')?.key).toBe('spotify');
    expect(matchBrandIcon(undefined, 'https://x.com/home')?.key).toBe('x');
    expect(matchBrandIcon(undefined, 'https://teams.microsoft.com')?.key).toBe('microsoft');
    expect(matchBrandIcon(undefined, 'https://claude.ai/new')?.key).toBe('claude');
    expect(matchBrandIcon(undefined, 'https://unknown-example-domain.test')).toBeNull();
  });

  it('migrates v1/v2 storage state to v3 without losing user data, replacing emojis and fake default weather', () => {
    const legacyV1 = {
      schemaVersion: 1,
      activeSpaceId: 'space_custom',
      spaces: [
        {
          id: 'space_custom',
          name: 'My Custom Space',
          emoji: '🌈',
          appearance: { themeId: 'color-splash', colorScheme: 'light' },
          shortcuts: [{ id: 'sc_1', title: 'GitHub', url: 'https://github.com' }],
          tasks: [{ id: 't_1', title: 'Keep my task' }],
        },
      ],
      weather: {
        city: 'San Francisco',
        latitude: 37.7749,
        longitude: -122.4194,
        unit: 'C',
        fetchedAt: 0,
      },
    };
    const migrated = migrateState(legacyV1);
    expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(migrated.spaces?.[0]?.name).toBe('My Custom Space');
    expect(migrated.spaces?.[0]?.emoji).toBe('compass');
    expect(migrated.spaces?.[0]?.shortcuts?.[0]?.title).toBe('GitHub');
    expect(migrated.spaces?.[0]?.tasks?.[0]?.title).toBe('Keep my task');
    expect(migrated.spaces?.[0]?.appearance?.appearanceMode).toBe('auto');
    expect(migrated.spaces?.[0]?.appearance?.experienceMode).toBe('immersive');
    expect(migrated.weather?.locationConfigured).toBe(false);
    expect(migrated.weather?.city).toBe('');

    // Verify user-configured Dhaka weather is preserved untouched
    const withRealWeather = migrateState({
      schemaVersion: 2,
      weather: {
        city: 'Dhaka',
        country: 'Bangladesh',
        latitude: 23.8103,
        longitude: 90.4125,
        unit: 'C',
        fetchedAt: Date.now() - 5000,
      },
    });
    expect(withRealWeather.weather?.locationConfigured).toBe(true);
    expect(withRealWeather.weather?.city).toBe('Dhaka');

    // Default state must never ship fake weather or system emojis
    const defaults = createDefaultState();
    expect(defaults.weather.locationConfigured).toBe(false);
    expect(defaults.weather.city).toBe('');
    expect(SPACE_ICON_OPTIONS.length).toBeGreaterThanOrEqual(8);
    expect(formatTemperature(0, 'F')).toBe(32);
    expect(formatTemperature(25, 'C')).toBe(25);
  });
});
