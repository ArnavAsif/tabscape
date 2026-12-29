import { describe, expect, it } from 'vitest';
import {
  buildChromeBookmarkIndex,
  buildHierarchicalDashboardImport,
  getChromeBreadcrumbs,
  searchChromeBookmarkIndex,
} from '@/services/chromeBookmarks';
import { CURRENT_SCHEMA_VERSION, migrateState } from '@/storage/chromeStorage';
import { BUILTIN_THEMES, getThemePreviewCss } from '@/themes/presets';
import { isLiveCanvasPreset } from '@/animations/liveScenes';
import { createDefaultAppearance, createDefaultBackground, createDefaultState } from '@/stores/defaults';
import { useTabscapeStore } from '@/stores/useTabscapeStore';
import { analyzeSyntheticBackground } from '@/theme-engine/backgroundAnalyzer';
import { computeAdaptiveTokens } from '@/theme-engine/tokenApplier';

const MOCK_CHROME_TREE = [
  {
    id: '0',
    title: '',
    syncing: false,
    children: [
      {
        id: '1',
        parentId: '0',
        title: 'Bookmarks Bar',
        syncing: false,
        children: [
          { id: '10', parentId: '1', title: 'YouTube', url: 'https://www.youtube.com', index: 0, syncing: false },
          { id: '11', parentId: '1', title: 'Shopify', url: 'https://www.shopify.com', index: 1, syncing: false },
          {
            id: '12',
            parentId: '1',
            title: 'AI Tools',
            index: 2,
            syncing: false,
            children: [
              { id: '120', parentId: '12', title: 'Claude', url: 'https://claude.ai', index: 0, syncing: false },
              {
                id: '121',
                parentId: '12',
                title: 'Nested Empty',
                index: 1,
                syncing: false,
                children: [],
              },
            ],
          },
          {
            id: '13',
            parentId: '1',
            title: 'UI Components',
            index: 3,
            syncing: false,
            children: [
              {
                id: '130',
                parentId: '13',
                title: 'Animation',
                index: 0,
                syncing: false,
                children: [
                  {
                    id: '1300',
                    parentId: '130',
                    title: 'React Bits',
                    url: 'https://reactbits.dev',
                    index: 0,
                    syncing: false,
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: '2',
        parentId: '0',
        title: 'Other Bookmarks',
        syncing: false,
        children: [
          { id: '20', parentId: '2', title: 'MDN', url: 'https://developer.mozilla.org', index: 0, syncing: false },
        ],
      },
    ],
  },
] as chrome.bookmarks.BookmarkTreeNode[];

describe('Hierarchical Chrome Bookmarks & Safe Import', () => {
  it('preserves full original hierarchy, standalone links, nested folders, and empty folders without flattening', () => {
    const idx = buildChromeBookmarkIndex(MOCK_CHROME_TREE);
    expect(idx.roots.map((r) => r.title)).toEqual(['Bookmarks Bar', 'Other Bookmarks']);
    expect(idx.totalBookmarks).toBe(5);

    const bar = idx.roots[0]!;
    // Root level shows ONLY direct children in original order (2 standalone links + 2 folders)
    expect(bar.children?.map((c) => c.title)).toEqual([
      'YouTube',
      'Shopify',
      'AI Tools',
      'UI Components',
    ]);

    // Empty nested folder preserved
    const emptySub = idx.byId.get('121');
    expect(emptySub?.title).toBe('Nested Empty');
    expect(emptySub?.children).toEqual([]);

    // Multi-level breadcrumbs
    const crumbs = getChromeBreadcrumbs(idx, '130');
    expect(crumbs.map((c) => c.title)).toEqual(['Bookmarks Bar', 'UI Components', 'Animation']);
  });

  it('searches nested bookmarks with full folder paths and parent IDs without flattening', () => {
    const idx = buildChromeBookmarkIndex(MOCK_CHROME_TREE);
    const hits = searchChromeBookmarkIndex(idx, 'React Bits');
    expect(hits).toHaveLength(1);
    expect(hits[0]?.node.title).toBe('React Bits');
    expect(hits[0]?.folderPath).toEqual(['Bookmarks Bar', 'UI Components', 'Animation']);
    expect(hits[0]?.parentFolderId).toBe('130');
  });

  it('imports complete nested folder structure safely and deduplicates on repeated imports', () => {
    const idx = buildChromeBookmarkIndex(MOCK_CHROME_TREE);
    const existingFolders = [{ id: 'bf_general', name: 'General', color: '#E45B56' }];
    const existingBookmarks = [
      {
        id: 'lb_user',
        title: 'My Custom Site',
        url: 'https://example.com',
        folderId: 'bf_general',
        favorite: true,
        createdAt: 1000,
      },
    ];

    const first = buildHierarchicalDashboardImport(idx, existingFolders, existingBookmarks);
    expect(first.newFolders.some((f) => f.name === 'Bookmarks Bar' && f.parentId === null)).toBe(true);
    const uiFolder = first.newFolders.find((f) => f.name === 'UI Components');
    const animFolder = first.newFolders.find((f) => f.name === 'Animation');
    expect(animFolder?.parentId).toBe(uiFolder?.id);
    expect(first.newBookmarks).toHaveLength(5);

    // Second import merges cleanly with zero duplicate folders or links
    const second = buildHierarchicalDashboardImport(
      idx,
      [...existingFolders, ...first.newFolders],
      [...existingBookmarks, ...first.newBookmarks]
    );
    expect(second.newFolders).toHaveLength(0);
    expect(second.newBookmarks).toHaveLength(0);
    expect(second.skippedDuplicates).toBe(5);
  });
});

describe('Independent Theme Presets, Dark-First Auto & 11 Flagship Live Themes', () => {
  it('includes Midnight as fresh-install default plus all 10 new real-time procedural themes', () => {
    const defaults = createDefaultState();
    const personal = defaults.spaces[0]!;
    expect(personal.appearance.themeId).toBe('midnight');
    expect(personal.appearance.appearanceMode).toBe('dark');
    expect(personal.appearance.experienceMode).toBe('immersive');
    expect(personal.background.animatedPreset).toBe('midnight-cosmos');

    const flagshipExpected: Array<[string, string]> = [
      ['midnight', 'midnight-cosmos'],
      ['aurora-veil', 'aurora-veil'],
      ['celestial-orbit', 'celestial-orbit'],
      ['eclipse-noir', 'eclipse-noir'],
      ['ocean-abyss', 'ocean-abyss'],
      ['nebula-drift', 'nebula-drift'],
      ['tokyo-after-dark', 'tokyo-after-dark'],
      ['liquid-obsidian', 'liquid-obsidian'],
      ['ember-horizon', 'ember-horizon'],
      ['moonlit-forest', 'moonlit-forest'],
      ['prism-flux', 'prism-flux'],
    ];

    for (const [id, expectedPreset] of flagshipExpected) {
      const theme = BUILTIN_THEMES.find((t) => t.id === id);
      expect(theme).toBeDefined();
      expect(theme?.category).toBe('flagship');
      expect(theme?.background.animatedPreset).toBe(expectedPreset);
      expect(isLiveCanvasPreset(theme!.background.animatedPreset!)).toBe(true);
      expect(theme?.surfaceTint).toBeDefined();
      expect(getThemePreviewCss(theme!).length).toBeGreaterThan(20);
    }

    // All classic themes remain preserved for backward compatibility
    for (const classicId of ['aurora-flow', 'color-splash', 'soft-pastel', 'developer-mode']) {
      expect(BUILTIN_THEMES.find((t) => t.id === classicId)).toBeDefined();
    }
  });

  it('keeps experienceMode strictly per-tab ephemeral (never mutates persisted Space appearance)', () => {
    const defaults = createDefaultState();
    useTabscapeStore.setState({ ...defaults, hydrated: true, tabExperienceMode: 'immersive' });

    useTabscapeStore.getState().setExperienceMode('productivity');
    expect(useTabscapeStore.getState().tabExperienceMode).toBe('productivity');
    // Persisted space appearance remains 'immersive' so newly opened tabs always start in Immersive Mode
    expect(useTabscapeStore.getState().spaces[0]?.appearance.experienceMode).toBe('immersive');
  });

  it('keeps appearanceMode strictly independent when applying any theme preset', () => {
    const defaults = createDefaultState();
    useTabscapeStore.setState({ ...defaults, hydrated: true });

    // Start in Dark -> apply Color Splash & Soft Pastel -> MUST remain Dark!
    useTabscapeStore.getState().applyTheme('color-splash');
    let sp = useTabscapeStore.getState().spaces[0]!;
    expect(sp.appearance.themeId).toBe('color-splash');
    expect(sp.appearance.appearanceMode).toBe('dark');

    useTabscapeStore.getState().applyTheme('soft-pastel');
    sp = useTabscapeStore.getState().spaces[0]!;
    expect(sp.appearance.themeId).toBe('soft-pastel');
    expect(sp.appearance.appearanceMode).toBe('dark');

    // Switch explicitly to Light -> apply Aurora Flow -> MUST remain Light!
    useTabscapeStore.getState().updateAppearance({ appearanceMode: 'light', colorScheme: 'light' });
    useTabscapeStore.getState().applyTheme('aurora-flow');
    sp = useTabscapeStore.getState().spaces[0]!;
    expect(sp.appearance.themeId).toBe('aurora-flow');
    expect(sp.appearance.appearanceMode).toBe('light');
  });

  it('keeps Auto mode dark-first even on bright white wallpapers while Light mode stays light', () => {
    const brightBg = { ...createDefaultBackground(), type: 'solid' as const, solidColor: '#FFFFFF' };
    const brightAnalysis = analyzeSyntheticBackground(brightBg, false);

    const autoSnap = computeAdaptiveTokens({
      analysis: brightAnalysis,
      appearance: { ...createDefaultAppearance(), appearanceMode: 'auto' },
      background: brightBg,
      systemDark: false,
      ecoMode: false,
    });
    expect(autoSnap.scheme).toBe('dark');

    const lightSnap = computeAdaptiveTokens({
      analysis: brightAnalysis,
      appearance: { ...createDefaultAppearance(), appearanceMode: 'light' },
      background: brightBg,
      systemDark: true,
      ecoMode: false,
    });
    expect(lightSnap.scheme).toBe('light');
  });

  it('safely migrates saved Zen Mode spaces to Immersive Mode in v4 -> v5 migration', () => {
    const legacyV4 = {
      schemaVersion: 4,
      activeSpaceId: 'space_personal',
      zenSettings: { hideNav: true },
      spaces: [
        {
          id: 'space_personal',
          name: 'Personal',
          appearance: {
            themeId: 'midnight',
            appearanceMode: 'light',
            experienceMode: 'zen',
          },
        },
      ],
    };

    const migrated = migrateState(legacyV4);
    expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(migrated.spaces?.[0]?.appearance.experienceMode).toBe('immersive');
    expect(migrated.spaces?.[0]?.appearance.appearanceMode).toBe('light');
    expect((migrated as Record<string, unknown>).zenSettings).toBeUndefined();
  });

  it('prevents accidental serif fonts across all built-in themes and migrates legacy serif fonts cleanly in v5 -> v6', () => {
    for (const theme of BUILTIN_THEMES) {
      expect(theme.appearance.fontFamily).not.toBe('fraunces');
      expect(theme.clock?.fontFamily).not.toBe('fraunces');
    }

    const legacyV5 = {
      schemaVersion: 5,
      activeSpaceId: 'space_personal',
      spaces: [
        {
          id: 'space_personal',
          name: 'Personal',
          appearance: { fontFamily: 'fraunces', appearanceMode: 'dark' },
          clock: { fontFamily: 'fraunces' },
        },
      ],
    };
    const migrated = migrateState(legacyV5);
    expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(migrated.spaces?.[0]?.appearance.fontFamily).toBe('jakarta');
    expect(migrated.spaces?.[0]?.clock.fontFamily).toBe('space-grotesk');
    expect(migrated.navigation).toEqual({
      edgeSide: 'left',
      behavior: 'auto-hide',
      googleToolbar: 'visible',
    });
  });

  it('persists smart Edge Navigation & Google Toolbar visibility preferences cleanly', () => {
    const defaults = createDefaultState();
    useTabscapeStore.setState({ ...defaults, hydrated: true });
    expect(useTabscapeStore.getState().navigation).toEqual({
      edgeSide: 'left',
      behavior: 'auto-hide',
      googleToolbar: 'visible',
    });

    useTabscapeStore.getState().updateNavigation({
      edgeSide: 'right',
      behavior: 'pinned',
      googleToolbar: 'auto-hide',
    });
    expect(useTabscapeStore.getState().navigation).toEqual({
      edgeSide: 'right',
      behavior: 'pinned',
      googleToolbar: 'auto-hide',
    });
  });

  it('adapts hero text locally to left wallpaper pixels with adaptive text-shadow while keeping dark UI surfaces', () => {
    const brightBg = { ...createDefaultBackground(), type: 'solid' as const, solidColor: '#F5F7FA' };
    const brightAnalysis = analyzeSyntheticBackground(brightBg, false);
    const snap = computeAdaptiveTokens({
      analysis: brightAnalysis,
      appearance: { ...createDefaultAppearance(), appearanceMode: 'auto', clockPosition: 'left' },
      background: brightBg,
      systemDark: true,
      ecoMode: false,
    });
    expect(snap.scheme).toBe('dark');
    expect(snap.heroLightFg).toBe(false);
    expect(snap.vars['--ts-hero-fg']).toBe('#111524');
    expect(snap.vars['--ts-hero-text-shadow']).toContain('rgba(255, 255, 255');
  });
});
