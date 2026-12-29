import { create } from 'zustand';
import type {
  AppearanceSettings,
  BackgroundSettings,
  CalendarEvent,
  ClockSettings,
  CountdownItem,
  CustomThemeDefinition,
  DailyGoal,
  DashboardSpace,
  ExperienceMode,
  FocusTimerState,
  GoogleProfileState,
  GoogleQuickAccessSettings,
  GreetingSettings,
  HabitItem,
  LocalBookmark,
  LocalBookmarkFolder,
  NavigationPreferences,
  NavSection,
  NoteItem,
  PerformanceMode,
  SearchSettings,
  ShortcutFolder,
  ShortcutItem,
  ShortcutViewMode,
  TabscapeStateData,
  TaskItem,
  WeatherCache,
  WidgetInstance,
  WidgetType,
} from '@/types';
import { createDefaultState, WIDGET_CATALOG } from '@/stores/defaults';
import {
  clearPersistedState,
  createTabSync,
  loadPersistedState,
  savePersistedState,
} from '@/storage/chromeStorage';
import { findThemeById } from '@/themes/presets';
import { createId } from '@/utils/helpers';

export interface ToastNotice {
  id: string;
  message: string;
  tone?: 'info' | 'success' | 'error';
}

interface EditSnapshot {
  appearance: AppearanceSettings;
  background: BackgroundSettings;
  clock: ClockSettings;
  widgets: WidgetInstance[];
}

export interface TabscapeStore extends TabscapeStateData {
  // Ephemeral per-tab UI state (NEVER persisted to storage or synced across tabs)
  hydrated: boolean;
  activeNav: NavSection;
  tabExperienceMode: ExperienceMode;
  editMode: boolean;
  settingsOpen: boolean;
  settingsCategory: string;
  commandPaletteOpen: boolean;
  toasts: ToastNotice[];
  editUndoStack: EditSnapshot[];
  editRedoStack: EditSnapshot[];
  editBaseline: EditSnapshot | null;

  // Lifecycle
  hydrate: () => Promise<void>;
  resetToDefaults: () => Promise<void>;
  importFullState: (data: Partial<TabscapeStateData>) => void;
  completeOnboarding: (name?: string) => void;

  // UI toggles
  setActiveNav: (nav: NavSection) => void;
  openSettings: (category?: string) => void;
  closeSettings: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  pushToast: (message: string, tone?: ToastNotice['tone']) => void;
  dismissToast: (id: string) => void;

  // Edit Mode & Undo/Redo
  enterEditMode: () => void;
  saveEditMode: () => void;
  cancelEditMode: () => void;
  undoEdit: () => void;
  redoEdit: () => void;

  // Spaces
  setActiveSpace: (spaceId: string) => void;
  createSpace: (name: string, emoji?: string, color?: string, themeId?: string) => string;
  renameSpace: (spaceId: string, name: string, emoji?: string, color?: string) => void;
  duplicateSpace: (spaceId: string) => string | null;
  deleteSpace: (spaceId: string) => void;
  reorderSpaces: (fromIndex: number, toIndex: number) => void;
  setDefaultSpace: (spaceId: string) => void;
  updateSpaceSchedule: (
    spaceId: string,
    schedule: { enabled: boolean; startHour: number; endHour: number }
  ) => void;

  // Active space mutations
  updateAppearance: (patch: Partial<AppearanceSettings>) => void;
  updateBackground: (patch: Partial<BackgroundSettings>) => void;
  updateClock: (patch: Partial<ClockSettings>) => void;
  applyTheme: (themeId: string) => void;
  applyLayoutPreset: (preset: 'essential' | 'productivity' | 'minimal' | 'custom') => void;
  setExperienceMode: (mode: 'immersive' | 'productivity') => void;
  saveCustomTheme: (theme: Omit<CustomThemeDefinition, 'id'> & { id?: string }) => string;
  deleteCustomTheme: (themeId: string) => void;

  // Widgets
  toggleWidget: (widgetId: string, enabled?: boolean) => void;
  addWidget: (type: WidgetType) => void;
  duplicateWidget: (widgetId: string) => void;
  removeWidget: (widgetId: string) => void;
  updateWidget: (widgetId: string, patch: Partial<WidgetInstance>) => void;
  reorderWidgets: (activeId: string, targetId: string) => void;
  resetWidgetPositions: () => void;

  // Shortcuts
  addShortcut: (item: Omit<ShortcutItem, 'id' | 'order'>) => void;
  updateShortcut: (id: string, patch: Partial<ShortcutItem>) => void;
  deleteShortcut: (id: string) => void;
  duplicateShortcut: (id: string) => void;
  reorderShortcuts: (fromId: string, toId: string) => void;
  setShortcutView: (view: ShortcutViewMode) => void;
  addShortcutFolder: (name: string, color: string) => void;
  deleteShortcutFolder: (id: string) => void;

  // Tasks (per space)
  addTask: (task: Omit<TaskItem, 'id' | 'createdAt' | 'order'>) => void;
  updateTask: (id: string, patch: Partial<TaskItem>) => void;
  deleteTask: (id: string) => void;
  reorderTasks: (fromId: string, toId: string) => void;

  // Notes (per space)
  addNote: (note?: Partial<Omit<NoteItem, 'id' | 'createdAt' | 'updatedAt'>>) => string;
  updateNote: (id: string, patch: Partial<NoteItem>) => void;
  deleteNote: (id: string) => void;

  // Global preferences & shared productivity
  updateGreeting: (patch: Partial<GreetingSettings>) => void;
  updateSearch: (patch: Partial<SearchSettings>) => void;
  updateNavigation: (patch: Partial<NavigationPreferences>) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  updateGoogleQuickAccess: (patch: Partial<GoogleQuickAccessSettings>) => void;
  toggleGoogleFavorite: (appId: string) => void;
  reorderGoogleFavorites: (fromId: string, toId: string) => void;
  resetGoogleFavorites: () => void;
  setGoogleProfile: (profile: GoogleProfileState) => void;
  disconnectGoogleProfile: () => void;
  setPerformanceMode: (mode: PerformanceMode) => void;
  setOpenLinksInNewTab: (val: boolean) => void;
  setMaxUploadMb: (mb: number) => void;
  updateFocusTimer: (patch: Partial<FocusTimerState>) => void;
  updateWeather: (weather: Partial<WeatherCache>) => void;

  // Calendar / Habits / Countdowns / Goals / Scratchpad / Quotes / Local Bookmarks / Audio
  addCalendarEvent: (ev: Omit<CalendarEvent, 'id'>) => void;
  deleteCalendarEvent: (id: string) => void;
  addHabit: (name: string, color: string) => void;
  toggleHabitDate: (id: string, isoDate: string) => void;
  deleteHabit: (id: string) => void;
  addCountdown: (item: Omit<CountdownItem, 'id'>) => void;
  deleteCountdown: (id: string) => void;
  addDailyGoal: (text: string) => void;
  toggleDailyGoal: (id: string) => void;
  deleteDailyGoal: (id: string) => void;
  setScratchpad: (text: string) => void;
  addCustomQuote: (text: string, author: string) => void;
  toggleFavoriteQuote: (id: string) => void;
  addLocalBookmark: (bm: Omit<LocalBookmark, 'id' | 'createdAt'>) => void;
  updateLocalBookmark: (id: string, patch: Partial<LocalBookmark>) => void;
  deleteLocalBookmark: (id: string) => void;
  addLocalBookmarkFolder: (folder: Omit<LocalBookmarkFolder, 'id'>) => string;
  updateLocalBookmarkFolder: (id: string, patch: Partial<LocalBookmarkFolder>) => void;
  deleteLocalBookmarkFolder: (id: string) => void;
  batchImportLocalBookmarks: (
    folders: LocalBookmarkFolder[],
    bookmarks: LocalBookmark[]
  ) => void;
  addAudioTrack: (track: { name: string; mediaId: string; durationSec?: number }) => void;
  deleteAudioTrack: (id: string) => void;
}

const TAB_ID = createId('tab');
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let suppressNextBroadcast = false;
let syncBridge: ReturnType<typeof createTabSync> | null = null;
const audioClaimListeners = new Set<() => void>();

export function registerAudioStopListener(fn: () => void): () => void {
  audioClaimListeners.add(fn);
  return () => audioClaimListeners.delete(fn);
}

export function claimCrossTabAudio(): void {
  syncBridge?.claimAudio();
}

function extractPersistable(state: TabscapeStore): TabscapeStateData {
  return {
    schemaVersion: state.schemaVersion,
    onboardingCompleted: state.onboardingCompleted,
    activeSpaceId: state.activeSpaceId,
    spaces: state.spaces,
    greeting: state.greeting,
    search: state.search,
    navigation: state.navigation,
    googleQuickAccess: state.googleQuickAccess,
    googleProfile: state.googleProfile,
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
  };
}

function persistImmediately(state: TabscapeStore): void {
  if (suppressNextBroadcast) return;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  savePersistedState(extractPersistable(state))
    .then(() => {
      syncBridge?.broadcastUpdate();
    })
    .catch(() => {
      // Error already logged in chromeStorage.ts
    });
}

function schedulePersist(state: TabscapeStore): void {
  if (suppressNextBroadcast) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    savePersistedState(extractPersistable(state))
      .then(() => {
        syncBridge?.broadcastUpdate();
      })
      .catch(() => {
        // Error already logged in chromeStorage.ts
      });
  }, 180);
}

function mergeHydratedState(
  defaults: TabscapeStateData,
  loaded: Partial<TabscapeStateData> | null
): TabscapeStateData {
  if (!loaded || typeof loaded !== 'object') return defaults;
  const spaces =
    Array.isArray(loaded.spaces) && loaded.spaces.length > 0 ? loaded.spaces : defaults.spaces;
  const activeExists = spaces.some((s) => s.id === loaded.activeSpaceId);
  return {
    ...defaults,
    ...loaded,
    spaces,
    activeSpaceId: activeExists ? loaded.activeSpaceId! : spaces[0]!.id,
    greeting: { ...defaults.greeting, ...(loaded.greeting ?? {}) },
    search: { ...defaults.search, ...(loaded.search ?? {}) },
    navigation: { ...defaults.navigation, ...(loaded.navigation ?? {}) },
    googleQuickAccess: {
      ...defaults.googleQuickAccess,
      ...(loaded.googleQuickAccess ?? {}),
      favoriteAppIds: Array.isArray(loaded.googleQuickAccess?.favoriteAppIds)
        ? loaded.googleQuickAccess.favoriteAppIds
        : defaults.googleQuickAccess.favoriteAppIds,
    },
    googleProfile: { ...defaults.googleProfile, ...(loaded.googleProfile ?? {}) },
    focusTimer: { ...defaults.focusTimer, ...(loaded.focusTimer ?? {}) },
    weather: { ...defaults.weather, ...(loaded.weather ?? {}) },
  };
}

function updateActiveSpace(
  state: TabscapeStore,
  updater: (space: DashboardSpace) => DashboardSpace,
  recordUndo = false
): Partial<TabscapeStore> {
  const idx = state.spaces.findIndex((s) => s.id === state.activeSpaceId);
  if (idx === -1) return {};
  const current = state.spaces[idx]!;
  const nextSpace = updater(current);
  const spaces = state.spaces.slice();
  spaces[idx] = nextSpace;

  if (recordUndo && state.editMode) {
    const snap: EditSnapshot = {
      appearance: structuredClone(current.appearance),
      background: structuredClone(current.background),
      clock: structuredClone(current.clock),
      widgets: structuredClone(current.widgets),
    };
    return {
      spaces,
      editUndoStack: [...state.editUndoStack.slice(-24), snap],
      editRedoStack: [],
    };
  }
  return { spaces };
}

const initialDefaults = createDefaultState();

export const useTabscapeStore = create<TabscapeStore>((set, get) => ({
  ...initialDefaults,
  hydrated: false,
  activeNav: 'home',
  tabExperienceMode: 'immersive',
  editMode: false,
  settingsOpen: false,
  settingsCategory: 'general',
  commandPaletteOpen: false,
  toasts: [],
  editUndoStack: [],
  editRedoStack: [],
  editBaseline: null,

  hydrate: async () => {
    const loaded = await loadPersistedState();
    if (loaded) {
      const merged = mergeHydratedState(createDefaultState(), loaded);

      // Check optional scheduled Space switching on new tab load
      const currentHour = new Date().getHours();
      const scheduledSpace = merged.spaces.find((s) => {
        if (!s.schedule?.enabled) return false;
        const { startHour, endHour } = s.schedule;
        if (startHour <= endHour) {
          return currentHour >= startHour && currentHour < endHour;
        }
        return currentHour >= startHour || currentHour < endHour;
      });
      if (scheduledSpace) {
        merged.activeSpaceId = scheduledSpace.id;
      }

      suppressNextBroadcast = true;
      set({ ...merged, hydrated: true });
      suppressNextBroadcast = false;
    } else if (!get().hydrated) {
      suppressNextBroadcast = true;
      set({ hydrated: true });
      suppressNextBroadcast = false;
    }

    if (!syncBridge) {
      syncBridge = createTabSync(
        TAB_ID,
        (external) => {
          suppressNextBroadcast = true;
          const nextMerged = mergeHydratedState(createDefaultState(), external);
          set({ ...nextMerged, hydrated: true });
          suppressNextBroadcast = false;
        },
        () => {
          for (const listener of audioClaimListeners) listener();
        }
      );
    }
  },

  resetToDefaults: async () => {
    await clearPersistedState();
    const fresh = createDefaultState();
    fresh.onboardingCompleted = true;
    set({
      ...fresh,
      activeNav: 'home',
      editMode: false,
      editUndoStack: [],
      editRedoStack: [],
      editBaseline: null,
    });
    schedulePersist(get());
    get().pushToast('Dashboard reset to default configuration.', 'info');
  },

  importFullState: (data) => {
    const merged = mergeHydratedState(createDefaultState(), data);
    merged.onboardingCompleted = true;
    set({ ...merged });
    schedulePersist(get());
    get().pushToast('Backup restored successfully.', 'success');
  },

  completeOnboarding: (name) => {
    set((s) => ({
      onboardingCompleted: true,
      greeting: name?.trim() ? { ...s.greeting, userName: name.trim() } : s.greeting,
    }));
    persistImmediately(get());
  },

  setActiveNav: (activeNav) => set({ activeNav }),
  openSettings: (category) =>
    set((s) => ({ settingsOpen: true, settingsCategory: category ?? s.settingsCategory })),
  closeSettings: () => set({ settingsOpen: false }),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),

  pushToast: (message, tone = 'info') => {
    const id = createId('toast');
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, tone }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3400);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  enterEditMode: () => {
    const space = get().spaces.find((s) => s.id === get().activeSpaceId);
    if (!space) return;
    set({
      editMode: true,
      activeNav: 'home',
      editUndoStack: [],
      editRedoStack: [],
      editBaseline: {
        appearance: structuredClone(space.appearance),
        background: structuredClone(space.background),
        clock: structuredClone(space.clock),
        widgets: structuredClone(space.widgets),
      },
    });
  },

  saveEditMode: () => {
    set({ editMode: false, editUndoStack: [], editRedoStack: [], editBaseline: null });
    persistImmediately(get());
    get().pushToast('Layout and appearance saved.', 'success');
  },

  cancelEditMode: () => {
    const base = get().editBaseline;
    if (base) {
      set((s) => ({
        ...updateActiveSpace(s, (sp) => ({
          ...sp,
          appearance: structuredClone(base.appearance),
          background: structuredClone(base.background),
          clock: structuredClone(base.clock),
          widgets: structuredClone(base.widgets),
        })),
        editMode: false,
        editUndoStack: [],
        editRedoStack: [],
        editBaseline: null,
      }));
    } else {
      set({ editMode: false });
    }
  },

  undoEdit: () => {
    const s = get();
    if (!s.editMode || s.editUndoStack.length === 0) return;
    const prev = s.editUndoStack[s.editUndoStack.length - 1]!;
    const sp = s.spaces.find((x) => x.id === s.activeSpaceId);
    if (!sp) return;
    const currentSnap: EditSnapshot = {
      appearance: structuredClone(sp.appearance),
      background: structuredClone(sp.background),
      clock: structuredClone(sp.clock),
      widgets: structuredClone(sp.widgets),
    };
    set({
      ...updateActiveSpace(s, (space) => ({
        ...space,
        appearance: prev.appearance,
        background: prev.background,
        clock: prev.clock,
        widgets: prev.widgets,
      })),
      editUndoStack: s.editUndoStack.slice(0, -1),
      editRedoStack: [...s.editRedoStack, currentSnap],
    });
  },

  redoEdit: () => {
    const s = get();
    if (!s.editMode || s.editRedoStack.length === 0) return;
    const next = s.editRedoStack[s.editRedoStack.length - 1]!;
    const sp = s.spaces.find((x) => x.id === s.activeSpaceId);
    if (!sp) return;
    const currentSnap: EditSnapshot = {
      appearance: structuredClone(sp.appearance),
      background: structuredClone(sp.background),
      clock: structuredClone(sp.clock),
      widgets: structuredClone(sp.widgets),
    };
    set({
      ...updateActiveSpace(s, (space) => ({
        ...space,
        appearance: next.appearance,
        background: next.background,
        clock: next.clock,
        widgets: next.widgets,
      })),
      editRedoStack: s.editRedoStack.slice(0, -1),
      editUndoStack: [...s.editUndoStack, currentSnap],
    });
  },

  setActiveSpace: (spaceId) => {
    if (!get().spaces.some((s) => s.id === spaceId)) return;
    set({ activeSpaceId: spaceId });
    schedulePersist(get());
  },

  setExperienceMode: (mode) => {
    // Strictly per-tab ephemeral view state: switching to Workspace affects ONLY this tab.
    // Every newly opened Chrome tab always begins in Immersive Mode without flashing Workspace.
    set({
      tabExperienceMode: mode,
      activeNav: 'home',
    });
  },

  createSpace: (name, emoji = 'compass', color = '#8EB8F5', themeId = 'midnight') => {
    const id = createId('space');
    const base = get().spaces[0]!;
    const theme = findThemeById(themeId, get().customThemes);
    const newSpace: DashboardSpace = {
      ...structuredClone(base),
      id,
      name: name.trim() || 'New Space',
      emoji,
      color,
      isDefault: false,
      tasks: [],
      notes: [],
      appearance: { ...base.appearance, ...theme.appearance, themeId: theme.id },
      background: { ...base.background, ...theme.background },
      clock: { ...base.clock, ...(theme.clock ?? {}) },
      bookmarkGroupId: `bm_group_${id}`,
    };
    set((s) => ({ spaces: [...s.spaces, newSpace], activeSpaceId: id }));
    schedulePersist(get());
    return id;
  },

  renameSpace: (spaceId, name, emoji, color) => {
    set((s) => ({
      spaces: s.spaces.map((sp) =>
        sp.id === spaceId
          ? {
              ...sp,
              name: name.trim() || sp.name,
              emoji: emoji ?? sp.emoji,
              color: color ?? sp.color,
            }
          : sp
      ),
    }));
    schedulePersist(get());
  },

  duplicateSpace: (spaceId) => {
    const target = get().spaces.find((sp) => sp.id === spaceId);
    if (!target) return null;
    const id = createId('space');
    const copy: DashboardSpace = {
      ...structuredClone(target),
      id,
      name: `${target.name} Copy`,
      isDefault: false,
    };
    set((s) => ({ spaces: [...s.spaces, copy], activeSpaceId: id }));
    schedulePersist(get());
    return id;
  },

  deleteSpace: (spaceId) => {
    const spaces = get().spaces;
    if (spaces.length <= 1) {
      get().pushToast('At least one Space is required.', 'error');
      return;
    }
    const remaining = spaces.filter((sp) => sp.id !== spaceId);
    const nextActive =
      get().activeSpaceId === spaceId ? remaining[0]!.id : get().activeSpaceId;
    set({ spaces: remaining, activeSpaceId: nextActive });
    schedulePersist(get());
  },

  reorderSpaces: (fromIndex, toIndex) => {
    set((s) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= s.spaces.length ||
        toIndex >= s.spaces.length
      ) {
        return {};
      }
      const next = s.spaces.slice();
      const [moved] = next.splice(fromIndex, 1);
      if (moved) next.splice(toIndex, 0, moved);
      return { spaces: next };
    });
    schedulePersist(get());
  },

  setDefaultSpace: (spaceId) => {
    set((s) => ({
      spaces: s.spaces.map((sp) => ({ ...sp, isDefault: sp.id === spaceId })),
    }));
    schedulePersist(get());
  },

  updateSpaceSchedule: (spaceId, schedule) => {
    set((s) => ({
      spaces: s.spaces.map((sp) => (sp.id === spaceId ? { ...sp, schedule } : sp)),
    }));
    schedulePersist(get());
  },

  updateAppearance: (patch) => {
    set((s) =>
      updateActiveSpace(
        s,
        (sp) => ({ ...sp, appearance: { ...sp.appearance, ...patch } }),
        true
      )
    );
    if (!get().editMode) schedulePersist(get());
  },

  updateBackground: (patch) => {
    set((s) =>
      updateActiveSpace(
        s,
        (sp) => ({ ...sp, background: { ...sp.background, ...patch } }),
        true
      )
    );
    if (!get().editMode) schedulePersist(get());
  },

  updateClock: (patch) => {
    set((s) =>
      updateActiveSpace(s, (sp) => ({ ...sp, clock: { ...sp.clock, ...patch } }), true)
    );
    if (!get().editMode) schedulePersist(get());
  },

  applyTheme: (themeId) => {
    const theme = findThemeById(themeId, get().customThemes);
    // Theme presets control background, accents, and surface geometry — NEVER the user's Appearance Mode!
    const {
      colorScheme: _ignoredScheme,
      appearanceMode: _ignoredMode,
      ...themeAppearanceVisuals
    } = theme.appearance;
    set((s) =>
      updateActiveSpace(
        s,
        (sp) => ({
          ...sp,
          appearance: {
            ...sp.appearance,
            ...themeAppearanceVisuals,
            themeId: theme.id,
            appearanceMode: sp.appearance.appearanceMode ?? 'dark',
            colorScheme: sp.appearance.colorScheme,
          },
          background: { ...sp.background, ...theme.background },
          clock: { ...sp.clock, ...(theme.clock ?? {}) },
        }),
        true
      )
    );
    if (!get().editMode) schedulePersist(get());
  },

  applyLayoutPreset: (preset) => {
    const presetWidgets: Record<'essential' | 'productivity' | 'minimal', WidgetType[]> = {
      minimal: [],
      essential: ['weather', 'todo', 'notes'],
      productivity: ['weather', 'todo', 'notes', 'focus-timer', 'calendar', 'music'],
    };
    set((s) =>
      updateActiveSpace(
        s,
        (sp) => {
          if (preset === 'custom') {
            return { ...sp, appearance: { ...sp.appearance, layoutPreset: 'custom' } };
          }
          const keep = new Set(presetWidgets[preset]);
          return {
            ...sp,
            appearance: {
              ...sp.appearance,
              layoutPreset: preset,
              dashboardSpacing: preset === 'minimal' ? 'spacious' : 'comfortable',
            },
            widgets: sp.widgets.map((w) => ({ ...w, enabled: keep.has(w.type) })),
          };
        },
        true
      )
    );
    if (!get().editMode) schedulePersist(get());
  },

  saveCustomTheme: (theme) => {
    const id = theme.id ?? createId('theme');
    const full: CustomThemeDefinition = { ...theme, id };
    set((s) => ({
      customThemes: [...s.customThemes.filter((t) => t.id !== id), full],
    }));
    schedulePersist(get());
    return id;
  },

  deleteCustomTheme: (themeId) => {
    set((s) => ({ customThemes: s.customThemes.filter((t) => t.id !== themeId) }));
    schedulePersist(get());
  },

  toggleWidget: (widgetId, enabled) => {
    set((s) =>
      updateActiveSpace(
        s,
        (sp) => ({
          ...sp,
          widgets: sp.widgets.map((w) =>
            w.id === widgetId ? { ...w, enabled: enabled ?? !w.enabled } : w
          ),
        }),
        true
      )
    );
    if (!get().editMode) schedulePersist(get());
  },

  addWidget: (type) => {
    const meta = WIDGET_CATALOG.find((m) => m.type === type);
    if (!meta) return;
    set((s) =>
      updateActiveSpace(
        s,
        (sp) => {
          const existingDisabled = sp.widgets.find((w) => w.type === type && !w.enabled);
          if (existingDisabled) {
            return {
              ...sp,
              widgets: sp.widgets.map((w) =>
                w.id === existingDisabled.id ? { ...w, enabled: true, collapsed: false } : w
              ),
            };
          }
          const next: WidgetInstance = {
            id: createId(`w_${type}`),
            type,
            title: meta.title,
            enabled: true,
            collapsed: false,
            order: sp.widgets.length,
            colSpan: meta.defaultColSpan,
            rowSpan: meta.defaultRowSpan,
            accentColor: meta.accentColor,
          };
          return { ...sp, widgets: [...sp.widgets, next] };
        },
        true
      )
    );
    if (!get().editMode) schedulePersist(get());
  },

  duplicateWidget: (widgetId) => {
    set((s) =>
      updateActiveSpace(
        s,
        (sp) => {
          const target = sp.widgets.find((w) => w.id === widgetId);
          if (!target) return sp;
          const copy: WidgetInstance = {
            ...structuredClone(target),
            id: createId(`w_${target.type}`),
            title: `${target.title} (2)`,
            order: target.order + 0.5,
          };
          const sorted = [...sp.widgets, copy]
            .sort((a, b) => a.order - b.order)
            .map((w, i) => ({ ...w, order: i }));
          return { ...sp, widgets: sorted };
        },
        true
      )
    );
    if (!get().editMode) schedulePersist(get());
  },

  removeWidget: (widgetId) => {
    set((s) =>
      updateActiveSpace(
        s,
        (sp) => ({
          ...sp,
          widgets: sp.widgets.map((w) =>
            w.id === widgetId ? { ...w, enabled: false } : w
          ),
        }),
        true
      )
    );
    if (!get().editMode) schedulePersist(get());
  },

  updateWidget: (widgetId, patch) => {
    set((s) =>
      updateActiveSpace(
        s,
        (sp) => ({
          ...sp,
          widgets: sp.widgets.map((w) => (w.id === widgetId ? { ...w, ...patch } : w)),
        }),
        true
      )
    );
    if (!get().editMode) schedulePersist(get());
  },

  reorderWidgets: (activeId, targetId) => {
    if (activeId === targetId) return;
    set((s) =>
      updateActiveSpace(
        s,
        (sp) => {
          const sorted = sp.widgets.slice().sort((a, b) => a.order - b.order);
          const fromIdx = sorted.findIndex((w) => w.id === activeId);
          const toIdx = sorted.findIndex((w) => w.id === targetId);
          if (fromIdx === -1 || toIdx === -1) return sp;
          const [moved] = sorted.splice(fromIdx, 1);
          if (moved) sorted.splice(toIdx, 0, moved);
          return { ...sp, widgets: sorted.map((w, i) => ({ ...w, order: i })) };
        },
        true
      )
    );
    if (!get().editMode) schedulePersist(get());
  },

  resetWidgetPositions: () => {
    set((s) =>
      updateActiveSpace(
        s,
        (sp) => ({
          ...sp,
          widgets: sp.widgets.map((w, idx) => ({
            ...w,
            order: idx,
            colSpan: 1,
            rowSpan: 1,
            collapsed: false,
          })),
        }),
        true
      )
    );
    if (!get().editMode) schedulePersist(get());
  },

  addShortcut: (item) => {
    set((s) =>
      updateActiveSpace(s, (sp) => ({
        ...sp,
        shortcuts: [
          ...sp.shortcuts,
          { ...item, id: createId('sc'), order: sp.shortcuts.length },
        ],
      }))
    );
    schedulePersist(get());
  },

  updateShortcut: (id, patch) => {
    set((s) =>
      updateActiveSpace(s, (sp) => ({
        ...sp,
        shortcuts: sp.shortcuts.map((sc) => (sc.id === id ? { ...sc, ...patch } : sc)),
      }))
    );
    schedulePersist(get());
  },

  deleteShortcut: (id) => {
    set((s) =>
      updateActiveSpace(s, (sp) => ({
        ...sp,
        shortcuts: sp.shortcuts.filter((sc) => sc.id !== id),
      }))
    );
    schedulePersist(get());
  },

  duplicateShortcut: (id) => {
    set((s) =>
      updateActiveSpace(s, (sp) => {
        const target = sp.shortcuts.find((sc) => sc.id === id);
        if (!target) return sp;
        return {
          ...sp,
          shortcuts: [
            ...sp.shortcuts,
            {
              ...target,
              id: createId('sc'),
              title: `${target.title} Copy`,
              order: sp.shortcuts.length,
            },
          ],
        };
      })
    );
    schedulePersist(get());
  },

  reorderShortcuts: (fromId, toId) => {
    if (fromId === toId) return;
    set((s) =>
      updateActiveSpace(s, (sp) => {
        const list = sp.shortcuts.slice().sort((a, b) => a.order - b.order);
        const fromIdx = list.findIndex((x) => x.id === fromId);
        const toIdx = list.findIndex((x) => x.id === toId);
        if (fromIdx === -1 || toIdx === -1) return sp;
        const [moved] = list.splice(fromIdx, 1);
        if (moved) list.splice(toIdx, 0, moved);
        return { ...sp, shortcuts: list.map((sc, i) => ({ ...sc, order: i })) };
      })
    );
    schedulePersist(get());
  },

  setShortcutView: (shortcutView: ShortcutViewMode) => {
    set((s) => updateActiveSpace(s, (sp) => ({ ...sp, shortcutView })));
    schedulePersist(get());
  },

  addShortcutFolder: (name, color) => {
    set((s) =>
      updateActiveSpace(s, (sp) => ({
        ...sp,
        shortcutFolders: [
          ...sp.shortcutFolders,
          { id: createId('sf'), name: name.trim() || 'Folder', color } satisfies ShortcutFolder,
        ],
      }))
    );
    schedulePersist(get());
  },

  deleteShortcutFolder: (id) => {
    set((s) =>
      updateActiveSpace(s, (sp) => ({
        ...sp,
        shortcutFolders: sp.shortcutFolders.filter((f) => f.id !== id),
        shortcuts: sp.shortcuts.map((sc) =>
          sc.folderId === id ? { ...sc, folderId: null } : sc
        ),
      }))
    );
    schedulePersist(get());
  },

  addTask: (task) => {
    set((s) =>
      updateActiveSpace(s, (sp) => ({
        ...sp,
        tasks: [
          { ...task, id: createId('task'), createdAt: Date.now(), order: 0 },
          ...sp.tasks.map((t, i) => ({ ...t, order: i + 1 })),
        ],
      }))
    );
    schedulePersist(get());
  },

  updateTask: (id, patch) => {
    set((s) =>
      updateActiveSpace(s, (sp) => ({
        ...sp,
        tasks: sp.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }))
    );
    schedulePersist(get());
  },

  deleteTask: (id) => {
    set((s) =>
      updateActiveSpace(s, (sp) => ({
        ...sp,
        tasks: sp.tasks.filter((t) => t.id !== id),
      }))
    );
    schedulePersist(get());
  },

  reorderTasks: (fromId, toId) => {
    if (fromId === toId) return;
    set((s) =>
      updateActiveSpace(s, (sp) => {
        const list = sp.tasks.slice().sort((a, b) => a.order - b.order);
        const fromIdx = list.findIndex((x) => x.id === fromId);
        const toIdx = list.findIndex((x) => x.id === toId);
        if (fromIdx === -1 || toIdx === -1) return sp;
        const [moved] = list.splice(fromIdx, 1);
        if (moved) list.splice(toIdx, 0, moved);
        return { ...sp, tasks: list.map((t, i) => ({ ...t, order: i })) };
      })
    );
    schedulePersist(get());
  },

  addNote: (note) => {
    const id = createId('note');
    const now = Date.now();
    const item: NoteItem = {
      id,
      title: note?.title ?? 'Untitled note',
      content: note?.content ?? '',
      color: note?.color ?? '#FFF8D6',
      pinned: note?.pinned ?? false,
      sticky: note?.sticky ?? false,
      createdAt: now,
      updatedAt: now,
    };
    set((s) => updateActiveSpace(s, (sp) => ({ ...sp, notes: [item, ...sp.notes] })));
    schedulePersist(get());
    return id;
  },

  updateNote: (id, patch) => {
    set((s) =>
      updateActiveSpace(s, (sp) => ({
        ...sp,
        notes: sp.notes.map((n) =>
          n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n
        ),
      }))
    );
    schedulePersist(get());
  },

  deleteNote: (id) => {
    set((s) =>
      updateActiveSpace(s, (sp) => ({
        ...sp,
        notes: sp.notes.filter((n) => n.id !== id),
      }))
    );
    schedulePersist(get());
  },

  updateGreeting: (patch) => {
    set((s) => ({ greeting: { ...s.greeting, ...patch } }));
    schedulePersist(get());
  },

  updateSearch: (patch) => {
    set((s) => ({ search: { ...s.search, ...patch } }));
    schedulePersist(get());
  },

  updateNavigation: (patch) => {
    set((s) => ({ navigation: { ...s.navigation, ...patch } }));
    schedulePersist(get());
  },

  addRecentSearch: (query) => {
    const q = query.trim();
    if (!q || !get().search.saveRecentSearches) return;
    set((s) => ({
      search: {
        ...s.search,
        recentSearches: [q, ...s.search.recentSearches.filter((x) => x !== q)].slice(0, 10),
      },
    }));
    schedulePersist(get());
  },

  clearRecentSearches: () => {
    set((s) => ({ search: { ...s.search, recentSearches: [] } }));
    schedulePersist(get());
  },

  updateGoogleQuickAccess: (patch) => {
    set((s) => ({ googleQuickAccess: { ...s.googleQuickAccess, ...patch } }));
    schedulePersist(get());
  },

  toggleGoogleFavorite: (appId) => {
    set((s) => {
      const cur = s.googleQuickAccess.favoriteAppIds;
      const exists = cur.includes(appId);
      const next = exists ? cur.filter((id) => id !== appId) : [...cur, appId];
      return {
        googleQuickAccess: {
          ...s.googleQuickAccess,
          favoriteAppIds: next,
        },
      };
    });
    persistImmediately(get());
  },

  reorderGoogleFavorites: (fromId, toId) => {
    if (fromId === toId) return;
    set((s) => {
      const list = s.googleQuickAccess.favoriteAppIds.slice();
      const fromIdx = list.indexOf(fromId);
      const toIdx = list.indexOf(toId);
      if (fromIdx === -1 || toIdx === -1) return {};
      const [moved] = list.splice(fromIdx, 1);
      if (moved) list.splice(toIdx, 0, moved);
      return {
        googleQuickAccess: {
          ...s.googleQuickAccess,
          favoriteAppIds: list,
        },
      };
    });
    persistImmediately(get());
  },

  resetGoogleFavorites: () => {
    const defaults = createDefaultState().googleQuickAccess.favoriteAppIds;
    set((s) => ({
      googleQuickAccess: {
        ...s.googleQuickAccess,
        favoriteAppIds: defaults,
      },
    }));
    persistImmediately(get());
  },

  setGoogleProfile: (googleProfile) => {
    set({ googleProfile });
    persistImmediately(get());
  },

  disconnectGoogleProfile: () => {
    set({
      googleProfile: {
        connected: false,
        sub: null,
        name: null,
        email: null,
        picture: null,
        fetchedAt: null,
      },
    });
    persistImmediately(get());
  },

  setPerformanceMode: (performanceMode) => {
    set({ performanceMode });
    schedulePersist(get());
  },

  setOpenLinksInNewTab: (openLinksInNewTab) => {
    set({ openLinksInNewTab });
    schedulePersist(get());
  },

  setMaxUploadMb: (maxUploadMb) => {
    set({ maxUploadMb });
    schedulePersist(get());
  },

  updateFocusTimer: (patch) => {
    set((s) => ({ focusTimer: { ...s.focusTimer, ...patch } }));
    schedulePersist(get());
  },

  updateWeather: (weather) => {
    set((s) => ({ weather: { ...s.weather, ...weather } }));
    schedulePersist(get());
  },

  addCalendarEvent: (ev) => {
    set((s) => ({
      calendarEvents: [...s.calendarEvents, { ...ev, id: createId('ev') }],
    }));
    schedulePersist(get());
  },

  deleteCalendarEvent: (id) => {
    set((s) => ({
      calendarEvents: s.calendarEvents.filter((e) => e.id !== id),
    }));
    schedulePersist(get());
  },

  addHabit: (name, color) => {
    set((s) => ({
      habits: [
        ...s.habits,
        { id: createId('hb'), name: name.trim(), color, completedDates: [] } satisfies HabitItem,
      ],
    }));
    schedulePersist(get());
  },

  toggleHabitDate: (id, isoDate) => {
    set((s) => ({
      habits: s.habits.map((h) => {
        if (h.id !== id) return h;
        const exists = h.completedDates.includes(isoDate);
        return {
          ...h,
          completedDates: exists
            ? h.completedDates.filter((d) => d !== isoDate)
            : [...h.completedDates, isoDate],
        };
      }),
    }));
    schedulePersist(get());
  },

  deleteHabit: (id) => {
    set((s) => ({ habits: s.habits.filter((h) => h.id !== id) }));
    schedulePersist(get());
  },

  addCountdown: (item) => {
    set((s) => ({
      countdowns: [...s.countdowns, { ...item, id: createId('cd') }],
    }));
    schedulePersist(get());
  },

  deleteCountdown: (id) => {
    set((s) => ({ countdowns: s.countdowns.filter((c) => c.id !== id) }));
    schedulePersist(get());
  },

  addDailyGoal: (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    set((s) => ({
      dailyGoals: [...s.dailyGoals, { id: createId('dg'), text: trimmed, done: false } satisfies DailyGoal],
    }));
    schedulePersist(get());
  },

  toggleDailyGoal: (id) => {
    set((s) => ({
      dailyGoals: s.dailyGoals.map((g) => (g.id === id ? { ...g, done: !g.done } : g)),
    }));
    schedulePersist(get());
  },

  deleteDailyGoal: (id) => {
    set((s) => ({ dailyGoals: s.dailyGoals.filter((g) => g.id !== id) }));
    schedulePersist(get());
  },

  setScratchpad: (scratchpad) => {
    set({ scratchpad });
    schedulePersist(get());
  },

  addCustomQuote: (text, author) => {
    set((s) => ({
      customQuotes: [
        { id: createId('cq'), text: text.trim(), author: author.trim() || 'Personal' },
        ...s.customQuotes,
      ],
    }));
    schedulePersist(get());
  },

  toggleFavoriteQuote: (id) => {
    set((s) => ({
      favoriteQuoteIds: s.favoriteQuoteIds.includes(id)
        ? s.favoriteQuoteIds.filter((q) => q !== id)
        : [...s.favoriteQuoteIds, id],
    }));
    schedulePersist(get());
  },

  addLocalBookmark: (bm) => {
    set((s) => ({
      localBookmarks: [
        { ...bm, id: createId('lb'), createdAt: Date.now() },
        ...s.localBookmarks,
      ],
    }));
    schedulePersist(get());
  },

  updateLocalBookmark: (id, patch) => {
    set((s) => ({
      localBookmarks: s.localBookmarks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
    schedulePersist(get());
  },

  deleteLocalBookmark: (id) => {
    set((s) => ({
      localBookmarks: s.localBookmarks.filter((b) => b.id !== id),
    }));
    schedulePersist(get());
  },

  addLocalBookmarkFolder: (folder) => {
    const id = createId('bf');
    set((s) => ({
      localBookmarkFolders: [...s.localBookmarkFolders, { ...folder, id }],
    }));
    schedulePersist(get());
    return id;
  },

  updateLocalBookmarkFolder: (id, patch) => {
    set((s) => ({
      localBookmarkFolders: s.localBookmarkFolders.map((f) =>
        f.id === id ? { ...f, ...patch } : f
      ),
    }));
    schedulePersist(get());
  },

  deleteLocalBookmarkFolder: (id) => {
    set((s) => ({
      localBookmarkFolders: s.localBookmarkFolders.filter((f) => f.id !== id),
      localBookmarks: s.localBookmarks.map((b) =>
        b.folderId === id ? { ...b, folderId: 'bf_general' } : b
      ),
    }));
    schedulePersist(get());
  },

  batchImportLocalBookmarks: (folders, bookmarks) => {
    set((s) => ({
      localBookmarkFolders: [...s.localBookmarkFolders, ...folders],
      localBookmarks: [...bookmarks, ...s.localBookmarks],
    }));
    persistImmediately(get());
  },

  addAudioTrack: (track) => {
    set((s) => ({
      audioTracks: [...s.audioTracks, { ...track, id: createId('aud') }],
    }));
    schedulePersist(get());
  },

  deleteAudioTrack: (id) => {
    set((s) => ({
      audioTracks: s.audioTracks.filter((t) => t.id !== id),
    }));
    schedulePersist(get());
  },
}));

export function useActiveSpace(): DashboardSpace {
  return useTabscapeStore(
    (s) => s.spaces.find((sp) => sp.id === s.activeSpaceId) ?? s.spaces[0]!
  );
}
