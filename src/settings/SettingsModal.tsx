import React, { useEffect, useState } from 'react';
import {
  X,
  Image as ImageIcon,
  Palette,
  Layout,
  LayoutGrid,
  Settings as SettingsIcon,
  Wand2,
  Sun,
  Moon,
  SlidersHorizontal,
  RotateCcw,
  Download,
  Upload,
  Trash2,
  Plus,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Gauge,
} from 'lucide-react';
import type {
  AdaptiveAppearanceMode,
  ClockStyle,
  ExperienceMode,
  FontFamilyId,
  PerformanceMode,
  SearchEngineId,
} from '@/types';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { BUILTIN_THEMES, getThemePreviewCss } from '@/themes/presets';
import { WIDGET_CATALOG } from '@/stores/defaults';
import { SpaceIcon } from '@/icons/SpaceIcons';
import { BackgroundStudioPanel } from '@/wallpapers/BackgroundStudioPanel';
import {
  clearAllMedia,
  exportAllMediaAsJson,
  getMediaStorageUsage,
  importMediaFromJson,
} from '@/storage/indexedDb';
import { getChromeStorageBytes } from '@/storage/chromeStorage';
import {
  hasPermission,
  removePermission,
  requestPermission,
  type OptionalPermission,
} from '@/permissions/permissions';
import { connectGoogleProfile, disconnectGoogleAuth } from '@/services/googleAuth';
import { formatBytes } from '@/utils/helpers';

type PrimaryTab = 'background' | 'appearance' | 'layout' | 'widgets' | 'settings';

const PRIMARY_TABS: Array<{ id: PrimaryTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'background', label: 'Background', icon: ImageIcon },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'layout', label: 'Layout', icon: Layout },
  { id: 'widgets', label: 'Widgets', icon: LayoutGrid },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

function resolvePrimaryTab(raw: string): PrimaryTab {
  if (raw === 'background' || raw === 'wallpapers' || raw === 'video') return 'background';
  if (raw === 'appearance' || raw === 'themes') return 'appearance';
  if (raw === 'layout') return 'layout';
  if (raw === 'widgets') return 'widgets';
  return 'settings';
}

const EXPERIENCE_MODES: Array<{ id: ExperienceMode; title: string; desc: string }> = [
  {
    id: 'immersive',
    title: 'Immersive (Default)',
    desc: 'Wallpaper-first composition with upper-anchored clock, search, and floating app dock.',
  },
  {
    id: 'productivity',
    title: 'Workspace',
    desc: 'Modular Bento grid with Weather, Tasks, Notes, Timer, Calendar, and Audio visible.',
  },
];

/**
 * Simplified 5-category Customization Panel with progressive disclosure:
 * 1. Background  2. Appearance  3. Layout  4. Widgets  5. Settings (Advanced)
 * Preserves 100% of existing settings, themes, backup/restore, permissions, and user data.
 */
export const SettingsModal: React.FC = () => {
  const open = useTabscapeStore((s) => s.settingsOpen);
  const category = useTabscapeStore((s) => s.settingsCategory);
  const openSettings = useTabscapeStore((s) => s.openSettings);
  const closeSettings = useTabscapeStore((s) => s.closeSettings);
  const enterEditMode = useTabscapeStore((s) => s.enterEditMode);
  const greeting = useTabscapeStore((s) => s.greeting);
  const search = useTabscapeStore((s) => s.search);
  const navigation = useTabscapeStore((s) => s.navigation);
  const performanceMode = useTabscapeStore((s) => s.performanceMode);
  const openLinksInNewTab = useTabscapeStore((s) => s.openLinksInNewTab);
  const googleQuickAccess = useTabscapeStore((s) => s.googleQuickAccess);
  const googleProfile = useTabscapeStore((s) => s.googleProfile);
  const customThemes = useTabscapeStore((s) => s.customThemes);
  const focusTimer = useTabscapeStore((s) => s.focusTimer);
  const activeSpace = useActiveSpace();

  const updateGreeting = useTabscapeStore((s) => s.updateGreeting);
  const updateSearch = useTabscapeStore((s) => s.updateSearch);
  const updateNavigation = useTabscapeStore((s) => s.updateNavigation);
  const clearRecentSearches = useTabscapeStore((s) => s.clearRecentSearches);
  const updateGoogleQuickAccess = useTabscapeStore((s) => s.updateGoogleQuickAccess);
  const setGoogleProfile = useTabscapeStore((s) => s.setGoogleProfile);
  const disconnectGoogleProfile = useTabscapeStore((s) => s.disconnectGoogleProfile);
  const updateAppearance = useTabscapeStore((s) => s.updateAppearance);
  const updateClock = useTabscapeStore((s) => s.updateClock);
  const applyTheme = useTabscapeStore((s) => s.applyTheme);
  const tabExperienceMode = useTabscapeStore((s) => s.tabExperienceMode);
  const setExperienceMode = useTabscapeStore((s) => s.setExperienceMode);
  const saveCustomTheme = useTabscapeStore((s) => s.saveCustomTheme);
  const deleteCustomTheme = useTabscapeStore((s) => s.deleteCustomTheme);
  const toggleWidget = useTabscapeStore((s) => s.toggleWidget);
  const addWidget = useTabscapeStore((s) => s.addWidget);
  const setPerformanceMode = useTabscapeStore((s) => s.setPerformanceMode);
  const setOpenLinksInNewTab = useTabscapeStore((s) => s.setOpenLinksInNewTab);
  const updateFocusTimer = useTabscapeStore((s) => s.updateFocusTimer);
  const resetToDefaults = useTabscapeStore((s) => s.resetToDefaults);
  const importFullState = useTabscapeStore((s) => s.importFullState);
  const pushToast = useTabscapeStore((s) => s.pushToast);

  const [openSection, setOpenSection] = useState<string>('profile');
  const [storageStats, setStorageStats] = useState({
    chromeBytes: 0,
    mediaBytes: 0,
    mediaCount: 0,
    quotaBytes: null as number | null,
  });
  const [perms, setPerms] = useState<Record<OptionalPermission, boolean>>({
    bookmarks: false,
    history: false,
    tabs: false,
    notifications: false,
  });
  const [googleBusy, setGoogleBusy] = useState(false);
  const [includeMediaInBackup, setIncludeMediaInBackup] = useState(false);
  const [customThemeName, setCustomThemeName] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSettings();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, closeSettings]);

  const refreshSystemStats = async () => {
    const [chromeBytes, media, b, h, t, n] = await Promise.all([
      getChromeStorageBytes(),
      getMediaStorageUsage(),
      hasPermission('bookmarks'),
      hasPermission('history'),
      hasPermission('tabs'),
      hasPermission('notifications'),
    ]);
    setStorageStats({
      chromeBytes,
      mediaBytes: media.totalBytes,
      mediaCount: media.count,
      quotaBytes: media.quotaBytes,
    });
    setPerms({ bookmarks: b, history: h, tabs: t, notifications: n });
  };

  useEffect(() => {
    if (open) refreshSystemStats();
  }, [open, category]);

  if (!open) return null;

  const activeTab = resolvePrimaryTab(category);
  const ap = activeSpace.appearance;
  const clk = activeSpace.clock;
  const apMode: AdaptiveAppearanceMode = ap.appearanceMode ?? 'dark';
  const useAutoAccent = ap.autoAccent !== false;

  const handleExportBackup = async () => {
    try {
      const state = useTabscapeStore.getState();
      const payload: Record<string, unknown> = {
        exportedAt: new Date().toISOString(),
        app: 'Tabscape',
        version: '2.8.0',
        data: {
          schemaVersion: state.schemaVersion,
          onboardingCompleted: true,
          activeSpaceId: state.activeSpaceId,
          spaces: state.spaces,
          greeting: state.greeting,
          search: state.search,
          googleQuickAccess: state.googleQuickAccess,
          performanceMode: state.performanceMode,
          openLinksInNewTab: state.openLinksInNewTab,
          maxUploadMb: state.maxUploadMb,
          focusTimer: state.focusTimer,
          weather: state.weather,
          calendarEvents: state.calendarEvents,
          habits: state.habits,
          countdowns: state.countdowns,
          dailyGoals: state.dailyGoals,
          scratchpad: state.scratchpad,
          customQuotes: state.customQuotes,
          favoriteQuoteIds: state.favoriteQuoteIds,
          localBookmarks: state.localBookmarks,
          localBookmarkFolders: state.localBookmarkFolders,
          audioTracks: state.audioTracks,
          customThemes: state.customThemes,
        },
      };
      if (includeMediaInBackup) {
        payload.media = await exportAllMediaAsJson();
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tabscape-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast('Backup downloaded.', 'success');
    } catch {
      pushToast('Failed to generate backup.', 'error');
    }
  };

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed.data !== 'object') throw new Error('Invalid backup format.');
      if (Array.isArray(parsed.media)) {
        await importMediaFromJson(parsed.media);
      }
      importFullState(parsed.data);
      refreshSystemStats();
    } catch {
      pushToast('Could not import backup: invalid or corrupted file.', 'error');
    }
  };

  const handleSaveCurrentTheme = () => {
    const label = customThemeName.trim() || `Custom Theme ${customThemes.length + 1}`;
    saveCustomTheme({
      name: label,
      description: 'Saved from your active Space.',
      isDark: document.documentElement.dataset.scheme === 'dark',
      swatches: [ap.primaryColor, ap.accentColor, ap.widgetBg, activeSpace.background.solidColor],
      appearance: { ...ap },
      background: { ...activeSpace.background },
      clock: { ...clk },
      cardPalette: [ap.widgetBg],
    });
    setCustomThemeName('');
    pushToast(`Saved theme "${label}".`, 'success');
  };

  const togglePerm = async (p: OptionalPermission) => {
    if (perms[p]) await removePermission(p);
    else await requestPermission(p);
    refreshSystemStats();
  };

  const Accordion: React.FC<{ id: string; title: string; children: React.ReactNode }> = ({
    id,
    title,
    children,
  }) => {
    const isOpen = openSection === id;
    return (
      <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--ts-border)' }}>
        <button
          type="button"
          onClick={() => setOpenSection(isOpen ? '' : id)}
          className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold ts-interactive cursor-pointer"
        >
          <span>{title}</span>
          {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
        {isOpen && (
          <div className="p-4 border-t space-y-3" style={{ borderColor: 'var(--ts-divider)' }}>
            {children}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/40 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-label="Tabscape Customization and Settings"
      data-testid="settings-modal"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeSettings();
      }}
    >
      <div
        className="w-full max-w-4xl h-[84vh] rounded-[28px] border shadow-2xl grid grid-cols-1 md:grid-cols-[200px_1fr] overflow-hidden"
        style={{
          backgroundColor: 'var(--ts-surface-elevated)',
          borderColor: 'var(--ts-border)',
          color: 'var(--ts-fg-primary)',
        }}
      >
        {/* Clean 5-Category Sidebar */}
        <aside
          className="border-b md:border-b-0 md:border-r p-4 flex flex-col gap-3"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm font-ts-outfit tracking-tight">Customize</span>
            <button
              type="button"
              onClick={closeSettings}
              aria-label="Close settings"
              className="md:hidden p-1.5 rounded-full ts-interactive cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex md:flex-col gap-1 overflow-x-auto no-scrollbar">
            {PRIMARY_TABS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => openSettings(id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active ? '' : 'ts-interactive'
                  }`}
                  style={
                    active
                      ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }
                      : { color: 'var(--ts-fg-secondary)' }
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div
            className="hidden md:block mt-auto p-3 rounded-2xl text-[11px] leading-relaxed"
            style={{
              backgroundColor: 'var(--ts-surface-secondary)',
              color: 'var(--ts-fg-muted)',
            }}
          >
            <div className="font-semibold mb-0.5 flex items-center gap-1.5" style={{ color: 'var(--ts-fg-primary)' }}>
              <SpaceIcon iconId={activeSpace.emoji} className="w-3.5 h-3.5" />
              <span>{activeSpace.name}</span>
            </div>
            <div>Changes save locally and sync across tabs.</div>
            <div className="mt-1.5 font-mono text-[10px] opacity-75">Tabscape v2.7.0</div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex flex-col min-h-0">
          <div
            className="flex items-center justify-between px-6 py-4 border-b shrink-0"
            style={{ borderColor: 'var(--ts-border)' }}
          >
            <h2 className="text-base font-bold font-ts-outfit">
              {PRIMARY_TABS.find((t) => t.id === activeTab)?.label}
            </h2>
            <button
              type="button"
              onClick={closeSettings}
              aria-label="Close settings"
              className="hidden md:flex p-2 rounded-full ts-interactive cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
            {/* 1. BACKGROUND */}
            {activeTab === 'background' && (
              <BackgroundStudioPanel initialMode={category === 'video' ? 'video' : 'all'} />
            )}

            {/* 2. APPEARANCE */}
            {activeTab === 'appearance' && (
              <div className="space-y-5">
                {/* Dark / Auto / Light Mode — independent of theme presets */}
                <div className="space-y-2">
                  <div className="font-semibold text-sm">Appearance Mode</div>
                  <p style={{ color: 'var(--ts-fg-muted)' }}>
                    Independent of theme presets. Selecting a theme never changes your chosen
                    appearance mode. Auto stays dark-first while adapting foreground contrast.
                  </p>
                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    {(
                      [
                        ['dark', 'Dark', 'Default · Always dark surfaces', Moon],
                        ['auto', 'Auto', 'Dark-first with adaptive contrast', Wand2],
                        ['light', 'Light', 'Explicit light surfaces & dark text', Sun],
                      ] as const
                    ).map(([mode, title, desc, Icon]) => {
                      const selected = apMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() =>
                            updateAppearance({
                              appearanceMode: mode,
                              colorScheme: mode === 'light' ? 'light' : 'dark',
                            })
                          }
                          className="p-3.5 rounded-2xl border text-left transition-colors cursor-pointer"
                          style={{
                            borderColor: selected ? 'var(--ts-primary)' : 'var(--ts-border)',
                            backgroundColor: selected
                              ? 'var(--ts-accent-soft)'
                              : 'var(--ts-surface-secondary)',
                          }}
                        >
                          <div className="flex items-center gap-1.5 font-semibold text-xs leading-[1.35]">
                            <Icon className="w-3.5 h-3.5" />
                            <span>{title}</span>
                          </div>
                          <div
                            className="text-[11px] mt-1 leading-snug"
                            style={{ color: 'var(--ts-fg-muted)' }}
                          >
                            {desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Automatic Accent Harmony vs Optional Manual Override */}
                <div
                  className="p-4 rounded-2xl border space-y-3"
                  style={{ borderColor: 'var(--ts-border)' }}
                >
                  <label className="flex items-center justify-between font-semibold cursor-pointer">
                    <div>
                      <div>Automatic Wallpaper Accent Harmony</div>
                      <div
                        className="text-[11px] font-normal mt-0.5"
                        style={{ color: 'var(--ts-fg-muted)' }}
                      >
                        Extracts a balanced, WCAG-readable accent color from your active background.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={useAutoAccent}
                      onChange={(e) => updateAppearance({ autoAccent: e.target.checked })}
                    />
                  </label>

                  {!useAutoAccent && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <label className="inline-flex items-center gap-2 font-medium">
                        Custom Accent
                        <input
                          type="color"
                          value={ap.primaryColor}
                          onChange={(e) =>
                            updateAppearance({
                              primaryColor: e.target.value,
                              accentColor: e.target.value,
                            })
                          }
                          className="w-8 h-8 rounded-lg cursor-pointer border-0"
                        />
                      </label>
                      {['#E85D5D', '#6D5DF6', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899'].map(
                        (hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              updateAppearance({ primaryColor: hex, accentColor: hex })
                            }
                            aria-label={`Accent ${hex}`}
                            className="w-6 h-6 rounded-full border border-black/15 cursor-pointer"
                            style={{ backgroundColor: hex }}
                          />
                        )
                      )}
                    </div>
                  )}
                </div>

                {/* Curated Themes */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-sm">Curated Theme Presets</div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={customThemeName}
                        onChange={(e) => setCustomThemeName(e.target.value)}
                        placeholder="Save current as…"
                        className="px-2.5 py-1 text-xs ts-input w-36"
                      />
                      <button
                        type="button"
                        onClick={handleSaveCurrentTheme}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--ts-primary)',
                          color: 'var(--ts-primary-fg)',
                        }}
                      >
                        <Plus className="w-3 h-3" /> Save
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[...BUILTIN_THEMES, ...customThemes].map((t) => {
                      const selected = ap.themeId === t.id;
                      const isCustom = customThemes.some((c) => c.id === t.id);
                      return (
                        <div
                          key={t.id}
                          className="p-2.5 rounded-2xl border flex flex-col justify-between gap-2 transition-colors"
                          style={{
                            borderColor: selected ? 'var(--ts-primary)' : 'var(--ts-border)',
                            backgroundColor: selected
                              ? 'var(--ts-accent-soft)'
                              : 'var(--ts-surface-secondary)',
                          }}
                        >
                          <div>
                            <div
                              className="relative h-16 w-full rounded-xl mb-2 overflow-hidden border border-white/10"
                              style={{ background: getThemePreviewCss(t) }}
                            >
                              <div className="absolute bottom-1.5 left-1.5 flex gap-1">
                                {t.swatches.slice(1).map((hex, i) => (
                                  <span
                                    key={i}
                                    className="w-2.5 h-2.5 rounded-full border border-black/25 shadow-xs"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                              {isCustom && (
                                <button
                                  type="button"
                                  onClick={() => deleteCustomTheme(t.id)}
                                  aria-label={`Delete ${t.name}`}
                                  className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/50 text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="font-semibold text-xs leading-[1.4] pb-0.5 truncate">{t.name}</div>
                              {t.category === 'flagship' && (
                                <span
                                  className="text-[9.5px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full shrink-0"
                                  style={{
                                    backgroundColor: 'var(--ts-accent-soft)',
                                    color: 'var(--ts-accent)',
                                  }}
                                >
                                  Live
                                </span>
                              )}
                            </div>
                            <p
                              className="text-[11px] line-clamp-2 mt-0.5 leading-snug"
                              style={{ color: 'var(--ts-fg-muted)' }}
                            >
                              {t.description}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => applyTheme(t.id)}
                            className="self-start px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                            style={{
                              backgroundColor: selected ? 'var(--ts-success)' : 'var(--ts-primary)',
                              color: '#FFFFFF',
                            }}
                          >
                            {selected ? 'Active' : 'Apply'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 3. LAYOUT */}
            {activeTab === 'layout' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {EXPERIENCE_MODES.map((m) => {
                    const selected = tabExperienceMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setExperienceMode(m.id)}
                        className="p-4 rounded-2xl border text-left transition-colors cursor-pointer"
                        style={{
                          borderColor: selected ? 'var(--ts-primary)' : 'var(--ts-border)',
                          backgroundColor: selected
                            ? 'var(--ts-accent-soft)'
                            : 'var(--ts-surface-secondary)',
                        }}
                      >
                        <div className="font-semibold text-sm">{m.title}</div>
                        <p className="mt-1 leading-relaxed" style={{ color: 'var(--ts-fg-muted)' }}>
                          {m.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div
                  className="p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3"
                  style={{ borderColor: 'var(--ts-border)' }}
                >
                  <div>
                    <div className="font-semibold text-sm">Visual Drag-and-Drop Grid Editor</div>
                    <p style={{ color: 'var(--ts-fg-muted)' }}>
                      Switches to Workspace mode so you can drag, resize, and restyle widgets live.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setExperienceMode('productivity');
                      closeSettings();
                      enterEditMode();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ts-accent)',
                      color: 'var(--ts-accent-fg)',
                    }}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Enter Edit Mode
                  </button>
                </div>

                {/* Compact Smart Navigation Controls (3 essential options) */}
                <div
                  className="p-4 rounded-2xl border space-y-4"
                  style={{
                    borderColor: 'var(--ts-border)',
                    backgroundColor: 'var(--ts-surface-secondary)',
                  }}
                  data-testid="settings-navigation-section"
                >
                  <div>
                    <div className="font-semibold text-sm">Navigation</div>
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--ts-fg-muted)' }}>
                      Dual-edge navigation slides out from either the left or right screen edge (shortcut: Alt+N). Pinning keeps it visible on your selected side.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--ts-fg-muted)' }}>
                        Pinned Side
                      </div>
                      <div
                        className="grid grid-cols-2 gap-1 p-1 rounded-xl border"
                        style={{ borderColor: 'var(--ts-border)', backgroundColor: 'var(--ts-surface-primary)' }}
                      >
                        {(
                          [
                            ['left', 'Left'],
                            ['right', 'Right'],
                          ] as const
                        ).map(([side, label]) => {
                          const active = navigation.edgeSide === side;
                          return (
                            <button
                              key={side}
                              type="button"
                              onClick={() => updateNavigation({ edgeSide: side })}
                              aria-pressed={active}
                              data-testid={`nav-side-${side}`}
                              className="py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                              style={
                                active
                                  ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                                  : { color: 'var(--ts-fg-secondary)' }
                              }
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--ts-fg-muted)' }}>
                        Edge Behavior
                      </div>
                      <div
                        className="grid grid-cols-2 gap-1 p-1 rounded-xl border"
                        style={{ borderColor: 'var(--ts-border)', backgroundColor: 'var(--ts-surface-primary)' }}
                      >
                        {(
                          [
                            ['auto-hide', 'Auto-hide'],
                            ['pinned', 'Always visible'],
                          ] as const
                        ).map(([mode, label]) => {
                          const active = navigation.behavior === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => updateNavigation({ behavior: mode })}
                              aria-pressed={active}
                              data-testid={`nav-behavior-${mode}`}
                              className="py-1.5 px-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors truncate"
                              style={
                                active
                                  ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                                  : { color: 'var(--ts-fg-secondary)' }
                              }
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--ts-fg-muted)' }}>
                        Google Toolbar
                      </div>
                      <div
                        className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
                        style={{ borderColor: 'var(--ts-border)', backgroundColor: 'var(--ts-surface-primary)' }}
                      >
                        {(
                          [
                            ['visible', 'Visible'],
                            ['auto-hide', 'Auto-hide'],
                            ['hidden', 'Hidden'],
                          ] as const
                        ).map(([vis, label]) => {
                          const active = navigation.googleToolbar === vis;
                          return (
                            <button
                              key={vis}
                              type="button"
                              onClick={() => updateNavigation({ googleToolbar: vis })}
                              aria-pressed={active}
                              data-testid={`google-toolbar-${vis}`}
                              className="py-1.5 px-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors truncate"
                              style={
                                active
                                  ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                                  : { color: 'var(--ts-fg-secondary)' }
                              }
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="font-medium">
                    Content Width
                    <select
                      value={ap.contentAlignment}
                      onChange={(e) =>
                        updateAppearance({
                          contentAlignment: e.target.value as 'center' | 'wide' | 'full',
                        })
                      }
                      className="mt-1.5 w-full px-3 py-2 ts-select"
                    >
                      <option value="center">Focused (1140px)</option>
                      <option value="wide">Wide (1360px)</option>
                      <option value="full">Full Width</option>
                    </select>
                  </label>
                </div>
              </div>
            )}

            {/* 4. WIDGETS */}
            {activeTab === 'widgets' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WIDGET_CATALOG.map((meta) => {
                  const inst = activeSpace.widgets.find((w) => w.type === meta.type);
                  const enabled = Boolean(inst?.enabled);
                  return (
                    <div
                      key={meta.type}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border"
                      style={{
                        borderColor: enabled ? 'var(--ts-primary)' : 'var(--ts-border)',
                        backgroundColor: enabled
                          ? 'var(--ts-accent-soft)'
                          : 'var(--ts-surface-secondary)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-xs">{meta.title}</div>
                        <div
                          className="text-[11px] mt-0.5 line-clamp-2"
                          style={{ color: 'var(--ts-fg-muted)' }}
                        >
                          {meta.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => (inst ? toggleWidget(inst.id) : addWidget(meta.type))}
                        className="px-3 py-1.5 rounded-full text-[11px] font-semibold shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: enabled
                            ? 'var(--ts-primary)'
                            : 'var(--ts-hover-surface)',
                          color: enabled ? 'var(--ts-primary-fg)' : 'var(--ts-fg-secondary)',
                        }}
                      >
                        {enabled ? 'Shown' : 'Add'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 5. SETTINGS (Progressive Disclosure Accordions) */}
            {activeTab === 'settings' && (
              <div className="space-y-3">
                <Accordion id="profile" title="Profile, Greeting & Links">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="font-medium">
                      Display Name
                      <input
                        type="text"
                        value={greeting.userName}
                        onChange={(e) => updateGreeting({ userName: e.target.value })}
                        className="mt-1 w-full px-3 py-2 text-sm ts-input"
                      />
                    </label>
                    <label className="font-medium">
                      Profile Badge
                      <input
                        type="text"
                        value={greeting.avatarEmoji}
                        onChange={(e) => updateGreeting({ avatarEmoji: e.target.value })}
                        className="mt-1 w-full px-3 py-2 text-sm ts-input"
                      />
                    </label>
                  </div>
                  <label className="block font-medium">
                    Subtitle
                    <input
                      type="text"
                      value={greeting.subtitle}
                      onChange={(e) => updateGreeting({ subtitle: e.target.value })}
                      className="mt-1 w-full px-3 py-2 text-sm ts-input"
                    />
                  </label>
                  <label className="flex items-center justify-between font-medium cursor-pointer">
                    <span>Open Shortcuts & Bookmarks in New Tab</span>
                    <input
                      type="checkbox"
                      checked={openLinksInNewTab}
                      onChange={(e) => setOpenLinksInNewTab(e.target.checked)}
                    />
                  </label>
                </Accordion>

                <Accordion id="google" title="Google Quick Access">
                  <p style={{ color: 'var(--ts-fg-muted)' }}>
                    Choose which Google utilities appear in the upper-right bar. Hide all items for
                    a pure minimal canvas.
                  </p>
                  <div className="space-y-2">
                    {(
                      [
                        ['showGmail', 'Show Gmail shortcut'],
                        ['showImages', 'Show Google Images shortcut'],
                        ['showAppsLauncher', 'Show Google Apps Launcher'],
                        ['showProfileAvatar', 'Show Google Profile Avatar'],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center justify-between font-medium cursor-pointer"
                      >
                        <span>{label}</span>
                        <input
                          type="checkbox"
                          checked={googleQuickAccess[key]}
                          onChange={(e) => updateGoogleQuickAccess({ [key]: e.target.checked })}
                        />
                      </label>
                    ))}
                  </div>
                  <div
                    className="pt-2 border-t flex flex-wrap items-center justify-between gap-2"
                    style={{ borderColor: 'var(--ts-divider)' }}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold">
                        {googleProfile.connected
                          ? googleProfile.name || 'Connected Google Profile'
                          : 'Google Profile Not Connected'}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--ts-fg-muted)' }}>
                        {googleProfile.connected
                          ? googleProfile.email ?? 'Connected to Tabscape'
                          : 'Optional · Google shortcuts work without signing in.'}
                      </div>
                    </div>
                    {googleProfile.connected ? (
                      <button
                        type="button"
                        disabled={googleBusy}
                        onClick={async () => {
                          setGoogleBusy(true);
                          await disconnectGoogleAuth();
                          disconnectGoogleProfile();
                          setGoogleBusy(false);
                          pushToast('Disconnected Google profile from Tabscape.', 'info');
                        }}
                        className="px-3 py-1.5 rounded-full border border-rose-500/40 text-rose-500 font-semibold cursor-pointer"
                      >
                        Disconnect
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={googleBusy}
                        onClick={async () => {
                          setGoogleBusy(true);
                          const res = await connectGoogleProfile();
                          setGoogleBusy(false);
                          if (res.ok) {
                            setGoogleProfile(res.profile);
                            pushToast('Google profile connected.', 'success');
                          } else {
                            pushToast(res.message, 'info');
                          }
                        }}
                        className="px-3 py-1.5 rounded-full font-semibold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--ts-primary)',
                          color: 'var(--ts-primary-fg)',
                        }}
                      >
                        {googleBusy ? 'Connecting…' : 'Connect Profile'}
                      </button>
                    )}
                  </div>
                </Accordion>

                <Accordion id="clock" title="Clock & Typography">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <label className="font-medium">
                      Clock Style
                      <select
                        value={clk.style}
                        onChange={(e) => updateClock({ style: e.target.value as ClockStyle })}
                        className="mt-1 w-full px-2.5 py-1.5 ts-select"
                      >
                        <option value="modern">Modern</option>
                        <option value="editorial">Editorial</option>
                        <option value="minimal">Minimal</option>
                        <option value="mono">Mono</option>
                        <option value="pill">Soft Pill</option>
                        <option value="split">Color Split</option>
                      </select>
                    </label>
                    <label className="font-medium">
                      Clock Size
                      <select
                        value={clk.size}
                        onChange={(e) =>
                          updateClock({ size: e.target.value as 'sm' | 'md' | 'lg' | 'xl' })
                        }
                        className="mt-1 w-full px-2.5 py-1.5 ts-select"
                      >
                        <option value="sm">Small</option>
                        <option value="md">Medium</option>
                        <option value="lg">Large</option>
                        <option value="xl">Extra Large</option>
                      </select>
                    </label>
                    <label className="font-medium">
                      Interface Font
                      <select
                        value={ap.fontFamily}
                        onChange={(e) =>
                          updateAppearance({ fontFamily: e.target.value as FontFamilyId })
                        }
                        className="mt-1 w-full px-2.5 py-1.5 ts-select"
                      >
                        <option value="dm-sans">DM Sans</option>
                        <option value="space-grotesk">Space Grotesk</option>
                        <option value="jakarta">Plus Jakarta Sans</option>
                        <option value="outfit">Outfit</option>
                        <option value="fraunces">Fraunces Editorial</option>
                        <option value="mono">JetBrains Mono</option>
                      </select>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['format24h', '24-Hour Format'],
                        ['showSeconds', 'Show Seconds'],
                        ['showDate', 'Show Date'],
                        ['showAnalog', 'Analog Dial'],
                      ] as const
                    ).map(([k, lbl]) => (
                      <label key={k} className="flex items-center justify-between font-medium cursor-pointer">
                        <span>{lbl}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(clk[k])}
                          onChange={(e) => updateClock({ [k]: e.target.checked })}
                        />
                      </label>
                    ))}
                  </div>
                </Accordion>

                <Accordion id="search" title="Search & Voice">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="font-medium">
                      Search Engine
                      <select
                        value={search.engine}
                        onChange={(e) => updateSearch({ engine: e.target.value as SearchEngineId })}
                        className="mt-1 w-full px-2.5 py-1.5 ts-select"
                      >
                        <option value="google">Google</option>
                        <option value="bing">Bing</option>
                        <option value="duckduckgo">DuckDuckGo</option>
                        <option value="brave">Brave Search</option>
                        <option value="yahoo">Yahoo</option>
                        <option value="custom">Custom URL</option>
                      </select>
                    </label>
                    <label className="font-medium">
                      Placeholder Text
                      <input
                        type="text"
                        value={search.placeholder}
                        onChange={(e) => updateSearch({ placeholder: e.target.value })}
                        className="mt-1 w-full px-3 py-1.5 ts-input"
                      />
                    </label>
                  </div>
                  <label className="flex items-center justify-between font-medium cursor-pointer">
                    <span>Save Recent Local Searches</span>
                    <input
                      type="checkbox"
                      checked={search.saveRecentSearches}
                      onChange={(e) => updateSearch({ saveRecentSearches: e.target.checked })}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      clearRecentSearches();
                      pushToast('Local search history cleared.', 'info');
                    }}
                    className="px-3 py-1.5 rounded-full border font-medium ts-interactive cursor-pointer"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    Clear Recent Searches ({search.recentSearches.length})
                  </button>
                </Accordion>

                <Accordion id="perf" title="Performance, Accessibility & Battery Saver">
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['eco', 'Battery Saver', 'Static poster & reduced effects'],
                        ['balanced', 'Automatic', 'Recommended balanced motion'],
                        ['ultra', 'Enhanced', 'Full visual transitions & blur'],
                      ] as Array<[PerformanceMode, string, string]>
                    ).map(([mode, title, desc]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setPerformanceMode(mode)}
                        className="p-3 rounded-xl border text-left cursor-pointer"
                        style={{
                          borderColor:
                            performanceMode === mode ? 'var(--ts-primary)' : 'var(--ts-border)',
                          backgroundColor:
                            performanceMode === mode ? 'var(--ts-accent-soft)' : 'transparent',
                        }}
                      >
                        <div className="font-semibold flex items-center gap-1">
                          <Gauge className="w-3.5 h-3.5" /> {title}
                        </div>
                        <div className="text-[10.5px] mt-0.5" style={{ color: 'var(--ts-fg-muted)' }}>
                          {desc}
                        </div>
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center justify-between font-medium cursor-pointer">
                    <span>High-Contrast Borders</span>
                    <input
                      type="checkbox"
                      checked={ap.highContrast}
                      onChange={(e) => updateAppearance({ highContrast: e.target.checked })}
                    />
                  </label>
                  <label className="flex items-center justify-between font-medium cursor-pointer">
                    <span>Focus Timer Completion Alerts</span>
                    <input
                      type="checkbox"
                      checked={focusTimer.notifyOnComplete}
                      onChange={(e) => updateFocusTimer({ notifyOnComplete: e.target.checked })}
                    />
                  </label>
                </Accordion>

                <Accordion id="privacy" title="Privacy, Optional Permissions & Storage">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                    <ShieldCheck className="w-4 h-4" /> 100% Local-First · Zero Tracking
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--ts-border)' }}>
                      <div style={{ color: 'var(--ts-fg-muted)' }}>Preferences</div>
                      <div className="font-mono font-bold text-sm mt-0.5">
                        {formatBytes(storageStats.chromeBytes)}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--ts-border)' }}>
                      <div style={{ color: 'var(--ts-fg-muted)' }}>Local Media (IndexedDB)</div>
                      <div className="font-mono font-bold text-sm mt-0.5">
                        {formatBytes(storageStats.mediaBytes)} ({storageStats.mediaCount})
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {(
                      [
                        ['bookmarks', 'Chrome Bookmarks'],
                        ['history', 'Recent History'],
                        ['tabs', 'Open Browser Tabs'],
                        ['notifications', 'Desktop Notifications'],
                      ] as Array<[OptionalPermission, string]>
                    ).map(([perm, label]) => (
                      <div key={perm} className="flex items-center justify-between py-1">
                        <span className="font-medium">{label}</span>
                        <button
                          type="button"
                          onClick={() => togglePerm(perm)}
                          className="px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer"
                          style={{
                            backgroundColor: perms[perm]
                              ? 'var(--ts-success)'
                              : 'var(--ts-hover-surface)',
                            color: perms[perm] ? '#FFFFFF' : 'var(--ts-fg-primary)',
                          }}
                        >
                          {perms[perm] ? 'Granted' : 'Request'}
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await clearAllMedia();
                      refreshSystemStats();
                      pushToast('Cleared uploaded media cache.', 'info');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-rose-500/40 text-rose-500 font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear Uploaded Media
                  </button>
                </Accordion>

                <Accordion id="backup" title="Backup, Restore & Reset">
                  <label className="flex items-center gap-2 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeMediaInBackup}
                      onChange={(e) => setIncludeMediaInBackup(e.target.checked)}
                    />
                    Include uploaded images, videos & audio in backup JSON
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleExportBackup}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--ts-primary)',
                        color: 'var(--ts-primary-fg)',
                      }}
                    >
                      <Download className="w-3.5 h-3.5" /> Export Backup
                    </button>
                    <label
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border font-semibold ts-interactive cursor-pointer"
                      style={{ borderColor: 'var(--ts-border)' }}
                    >
                      <Upload className="w-3.5 h-3.5" /> Restore Backup
                      <input
                        type="file"
                        accept="application/json"
                        className="hidden"
                        onChange={(e) => handleImportBackup(e.target.files?.[0])}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={resetToDefaults}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-rose-500/40 text-rose-500 font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
                    </button>
                  </div>
                </Accordion>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
