import { describe, it, expect, beforeEach, vi } from 'vitest';
import { isSafeUrl, looksLikeUrl, normalizeUrl } from '@/utils/url';
import { evaluateMathExpression, formatBytes } from '@/utils/helpers';
import { buildSearchTargetUrl } from '@/dashboard/SmartSearchBar';
import { computeRemainingSeconds } from '@/widgets/FocusTimerWidget';
import {
  acquireMediaObjectUrl,
  clearAllMedia,
  deleteMediaRecord,
  exportAllMediaAsJson,
  getMediaRecord,
  getMediaStorageUsage,
  importMediaFromJson,
  releaseMediaObjectUrl,
  saveMediaBlob,
} from '@/storage/indexedDb';
import { BUILTIN_THEMES } from '@/themes/presets';
import { WALLPAPER_CATEGORIES, WALLPAPER_LIBRARY, ANIMATED_PRESETS } from '@/wallpapers/library';

describe('URL validation & security sanitization', () => {
  it('blocks unsafe URL schemes', () => {
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(normalizeUrl('javascript:alert(1)')).toBeNull();
    expect(normalizeUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(normalizeUrl('vbscript:msgbox(1)')).toBeNull();
    expect(normalizeUrl('file:///etc/passwd')).toBeNull();
  });

  it('normalizes valid domains and URLs', () => {
    expect(normalizeUrl('github.com')).toBe('https://github.com/');
    expect(normalizeUrl('https://figma.com/files')).toBe('https://figma.com/files');
    expect(looksLikeUrl('docs.google.com/spreadsheets')).toBe(true);
    expect(looksLikeUrl('how to bake sourdough')).toBe(false);
  });
});

describe('Smart Search URL builder', () => {
  it('builds queries for search engines, bangs, and direct URLs', () => {
    expect(buildSearchTargetUrl('react 19', 'google', '')).toBe(
      'https://www.google.com/search?q=react%2019'
    );
    expect(buildSearchTargetUrl('privacy', 'duckduckgo', '')).toBe(
      'https://duckduckgo.com/?q=privacy'
    );
    expect(buildSearchTargetUrl('!yt synthwave', 'google', '')).toBe(
      'https://www.youtube.com/results?search_query=synthwave'
    );
    expect(buildSearchTargetUrl('!gh wxt', 'google', '')).toBe(
      'https://github.com/search?q=wxt'
    );
    expect(buildSearchTargetUrl('example.com', 'google', '')).toBe('https://example.com/');
    expect(
      buildSearchTargetUrl('cats', 'custom', 'https://kagi.com/search?q=%s')
    ).toBe('https://kagi.com/search?q=cats');
  });
});

describe('Safe Math Expression Evaluator (zero eval)', () => {
  it('evaluates arithmetic with operator precedence and parentheses', () => {
    expect(evaluateMathExpression('2 + 3 * 4')).toBe(14);
    expect(evaluateMathExpression('(2 + 3) * 4')).toBe(20);
    expect(evaluateMathExpression('10 ÷ 4')).toBe(2.5);
    expect(evaluateMathExpression('-5 + 12')).toBe(7);
    expect(evaluateMathExpression('2 ^ 8')).toBe(256);
    expect(evaluateMathExpression('10 / 0')).toBeNull();
    expect(evaluateMathExpression('alert(1)')).toBeNull();
  });

  it('formats byte sizes cleanly', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
  });
});

describe('Timestamp-based Focus Timer calculation', () => {
  it('restores exact remaining seconds from persisted endTimestamp', () => {
    const now = 1_700_000_000_000;
    const runningTimer = {
      mode: 'focus' as const,
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      status: 'running' as const,
      endTimestamp: now + 125_000,
      remainingSec: 1500,
      notifyOnComplete: true,
      sessions: [],
    };
    expect(computeRemainingSeconds(runningTimer, now)).toBe(125);
    expect(computeRemainingSeconds(runningTimer, now + 200_000)).toBe(0);
  });
});

describe('IndexedDB Media Storage & Object URL Lifecycle', () => {
  beforeEach(async () => {
    await clearAllMedia();
  });

  it('stores, retrieves, measures, exports, imports, and deletes blobs', async () => {
    const payload = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const blob = new Blob([payload], { type: 'image/png' });
    const saved = await saveMediaBlob({
      kind: 'image',
      name: 'wallpaper.png',
      blob,
      maxSizeMb: 10,
    });

    const fetched = await getMediaRecord(saved.id);
    expect(fetched).not.toBeNull();
    expect(fetched?.name).toBe('wallpaper.png');
    expect(fetched?.size).toBe(payload.byteLength);

    const usage = await getMediaStorageUsage();
    expect(usage.count).toBe(1);
    expect(usage.totalBytes).toBe(payload.byteLength);

    const exported = await exportAllMediaAsJson();
    expect(exported).toHaveLength(1);

    await deleteMediaRecord(saved.id);
    expect(await getMediaRecord(saved.id)).toBeNull();

    await importMediaFromJson(exported);
    const restored = await getMediaRecord(saved.id);
    expect(restored?.name).toBe('wallpaper.png');
  });

  it('enforces configurable upload size limits', async () => {
    const big = new Blob([new Uint8Array(2 * 1024 * 1024)], { type: 'video/mp4' });
    await expect(
      saveMediaBlob({ kind: 'video', name: 'big.mp4', blob: big, maxSizeMb: 1 })
    ).rejects.toThrow(/exceeds/i);
  });

  it('ref-counts object URLs and revokes when last consumer releases', async () => {
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL');
    const saved = await saveMediaBlob({
      kind: 'image',
      name: 'test.png',
      blob: new Blob(['hello'], { type: 'image/png' }),
    });
    const url1 = await acquireMediaObjectUrl(saved.id);
    const url2 = await acquireMediaObjectUrl(saved.id);
    expect(url1).toBeTruthy();
    expect(url1).toBe(url2);

    releaseMediaObjectUrl(saved.id);
    expect(revokeSpy).not.toHaveBeenCalledWith(url1);

    releaseMediaObjectUrl(saved.id);
    expect(revokeSpy).toHaveBeenCalledWith(url1);
  });
});

describe('Built-in Themes, Wallpapers, and Animated Presets catalogs', () => {
  it('provides 18+ distinct themes (including Aurora Flow default), 12 wallpaper categories, and 16 animated presets', () => {
    expect(BUILTIN_THEMES.length).toBeGreaterThanOrEqual(18);
    expect(new Set(BUILTIN_THEMES.map((t) => t.id)).size).toBe(BUILTIN_THEMES.length);
    expect(WALLPAPER_CATEGORIES).toHaveLength(12);
    expect(WALLPAPER_LIBRARY.length).toBeGreaterThanOrEqual(14);
    expect(ANIMATED_PRESETS.length).toBeGreaterThanOrEqual(16);
  });
});
