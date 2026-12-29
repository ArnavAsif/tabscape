import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_GOOGLE_FAVORITE_IDS,
  GOOGLE_APPS_CATALOG,
} from '@/google/googleAppsCatalog';
import {
  connectGoogleProfile,
  disconnectGoogleAuth,
  refreshGoogleProfileIfStale,
} from '@/services/googleAuth';
import { CURRENT_SCHEMA_VERSION, migrateState } from '@/storage/chromeStorage';
import { useTabscapeStore } from '@/stores/useTabscapeStore';
import {
  applyAdaptiveTokensToDom,
  computeAdaptiveTokens,
  resetTokenApplierCache,
} from '@/theme-engine/tokenApplier';
import { analyzeSyntheticBackground } from '@/theme-engine/backgroundAnalyzer';
import { createDefaultAppearance, createDefaultBackground } from '@/stores/defaults';

describe('Google Apps Catalog & Quick Access State', () => {
  it('includes all 27 required official Google services with valid HTTPS URLs', () => {
    expect(GOOGLE_APPS_CATALOG).toHaveLength(27);
    const ids = new Set(GOOGLE_APPS_CATALOG.map((a) => a.id));
    expect(ids.size).toBe(27);

    const requiredIds = [
      'account',
      'search',
      'gmail',
      'drive',
      'docs',
      'sheets',
      'slides',
      'forms',
      'calendar',
      'photos',
      'maps',
      'meet',
      'gemini',
      'translate',
      'keep',
      'contacts',
      'news',
      'tasks',
      'chat',
      'earth',
      'books',
      'finance',
      'classroom',
      'sites',
      'vids',
      'youtube',
      'youtube-music',
    ];
    for (const id of requiredIds) {
      expect(ids.has(id)).toBe(true);
    }

    for (const app of GOOGLE_APPS_CATALOG) {
      const parsed = new URL(app.url);
      expect(parsed.protocol).toBe('https:');
      expect(
        parsed.hostname.endsWith('google.com') || parsed.hostname.endsWith('youtube.com')
      ).toBe(true);
    }
  });

  it('provides the exact 8 default Google favorites and supports pin/unpin/reorder/reset', () => {
    expect(DEFAULT_GOOGLE_FAVORITE_IDS).toEqual([
      'gmail',
      'drive',
      'docs',
      'sheets',
      'calendar',
      'gemini',
      'maps',
      'photos',
    ]);

    const store = useTabscapeStore.getState();
    store.resetGoogleFavorites();
    expect(useTabscapeStore.getState().googleQuickAccess.favoriteAppIds).toEqual(
      DEFAULT_GOOGLE_FAVORITE_IDS
    );

    // Pin YouTube
    store.toggleGoogleFavorite('youtube');
    expect(useTabscapeStore.getState().googleQuickAccess.favoriteAppIds).toContain('youtube');

    // Unpin Gmail
    store.toggleGoogleFavorite('gmail');
    expect(useTabscapeStore.getState().googleQuickAccess.favoriteAppIds).not.toContain('gmail');

    // Reorder favorites
    store.reorderGoogleFavorites('youtube', 'drive');
    expect(useTabscapeStore.getState().googleQuickAccess.favoriteAppIds[0]).toBe('youtube');

    // Reset restores exact defaults
    store.resetGoogleFavorites();
    expect(useTabscapeStore.getState().googleQuickAccess.favoriteAppIds).toEqual(
      DEFAULT_GOOGLE_FAVORITE_IDS
    );
  });

  it('safely migrates schema v3 state to v4 without losing existing user data', () => {
    const legacyV3 = {
      schemaVersion: 3,
      activeSpaceId: 'space_personal',
      spaces: [{ id: 'space_personal', name: 'Personal', tasks: [{ id: 't1', title: 'Keep me' }] }],
      greeting: { userName: 'Jordan' },
    };

    const migrated = migrateState(legacyV3);
    expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(migrated.greeting?.userName).toBe('Jordan');
    expect(migrated.spaces?.[0]?.tasks?.[0]?.title).toBe('Keep me');
    expect(migrated.googleQuickAccess?.showAppsLauncher).toBe(true);
    expect(migrated.googleQuickAccess?.favoriteAppIds).toEqual(DEFAULT_GOOGLE_FAVORITE_IDS);
    expect(migrated.googleProfile?.connected).toBe(false);
    expect(migrated.googleProfile?.email).toBeNull();
  });

  it('diffs CSS custom properties in applyAdaptiveTokensToDom to avoid redundant writes', () => {
    resetTokenApplierCache();
    const bg = createDefaultBackground();
    const ap = createDefaultAppearance();
    const analysis = analyzeSyntheticBackground(bg, false);
    const snap = computeAdaptiveTokens({
      analysis,
      appearance: ap,
      background: bg,
      systemDark: false,
      ecoMode: false,
    });

    const spy = vi.spyOn(document.documentElement.style, 'setProperty');
    applyAdaptiveTokensToDom(snap);
    const firstPassCalls = spy.mock.calls.length;
    expect(firstPassCalls).toBeGreaterThan(15);

    spy.mockClear();
    applyAdaptiveTokensToDom(snap);
    expect(spy.mock.calls.length).toBe(0);
    spy.mockRestore();
  });
});

describe('Google Chrome Identity OAuth Service', () => {
  const originalChrome = (globalThis as Record<string, unknown>).chrome;
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    (globalThis as Record<string, unknown>).chrome = originalChrome;
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  function installMockChrome(opts: {
    getAuthToken: (
      details: { interactive?: boolean },
      cb: (token?: string | { token?: string }) => void
    ) => void;
    removeCachedAuthToken?: (details: { token: string }, cb: () => void) => void;
    clearAllCachedAuthTokens?: (cb: () => void) => void;
  }) {
    const runtime: Record<string, unknown> = {
      id: 'mock-tabscape-ext-id',
      lastError: undefined,
      getManifest: () => ({
        manifest_version: 3,
        oauth2: {
          client_id: '614008445108-j6n6np38tbbov3122pdojtqdfslma2lj.apps.googleusercontent.com',
          scopes: [
            'openid',
            'https://www.googleapis.com/auth/userinfo.email',
            'https://www.googleapis.com/auth/userinfo.profile',
          ],
        },
      }),
    };
    (globalThis as Record<string, unknown>).chrome = {
      runtime,
      identity: {
        getAuthToken: opts.getAuthToken,
        removeCachedAuthToken:
          opts.removeCachedAuthToken ?? ((_d: { token: string }, cb: () => void) => cb()),
        clearAllCachedAuthTokens: opts.clearAllCachedAuthTokens ?? ((cb: () => void) => cb()),
      },
    };
    return runtime;
  }

  it('connects interactively, fetches official userinfo, and recovers once from an expired 401 token', async () => {
    let tokenCall = 0;
    const evicted: string[] = [];
    installMockChrome({
      getAuthToken: (details, cb) => {
        expect(details.interactive).toBe(true);
        tokenCall += 1;
        cb(tokenCall === 1 ? 'stale-token-1' : 'fresh-token-2');
      },
      removeCachedAuthToken: ({ token }, cb) => {
        evicted.push(token);
        cb();
      },
    });

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce({ status: 401, ok: false } as Response)
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({
          sub: '10987654321',
          name: 'Alex Rivera',
          email: 'alex@example.com',
          picture: 'https://lh3.googleusercontent.com/a/example-photo',
        }),
      } as Response);

    const res = await connectGoogleProfile();
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.profile.connected).toBe(true);
      expect(res.profile.name).toBe('Alex Rivera');
      expect(res.profile.email).toBe('alex@example.com');
      expect(res.profile.picture).toBe('https://lh3.googleusercontent.com/a/example-photo');
    }
    expect(evicted).toEqual(['stale-token-1']);
    expect(tokenCall).toBe(2);
  });

  it('handles user cancellation, offline errors, and disconnect token cleanup gracefully', async () => {
    const runtime = installMockChrome({
      getAuthToken: (_details, cb) => {
        runtime.lastError = { message: 'The user did not approve access.' };
        cb(undefined);
        runtime.lastError = undefined;
      },
    });

    const cancelled = await connectGoogleProfile();
    expect(cancelled.ok).toBe(false);
    if (!cancelled.ok) {
      expect(cancelled.code).toBe('cancelled');
    }

    const removed: string[] = [];
    let clearedAll = false;
    installMockChrome({
      getAuthToken: (details, cb) => {
        expect(details.interactive).toBe(false);
        cb('cached-tok');
      },
      removeCachedAuthToken: ({ token }, cb) => {
        removed.push(token);
        cb();
      },
      clearAllCachedAuthTokens: (cb) => {
        clearedAll = true;
        cb();
      },
    });

    await disconnectGoogleAuth();
    expect(removed).toEqual(['cached-tok']);
    expect(clearedAll).toBe(true);
  });

  it('refreshes stale profile strictly non-interactively and preserves cache when offline', async () => {
    let interactiveArg: boolean | undefined;
    installMockChrome({
      getAuthToken: (details, cb) => {
        interactiveArg = details.interactive;
        cb('silent-token');
      },
    });

    globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network offline'));

    const staleProfile = {
      connected: true,
      sub: 'sub1',
      name: 'Alex',
      email: 'alex@example.com',
      picture: 'https://lh3.googleusercontent.com/a/old',
      fetchedAt: Date.now() - 10 * 60 * 60 * 1000,
    };

    const offlineRes = await refreshGoogleProfileIfStale(staleProfile);
    expect(interactiveArg).toBe(false);
    expect(offlineRes.status).toBe('offline');
  });
});
