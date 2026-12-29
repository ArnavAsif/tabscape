import type { TabscapeStateData } from '@/types';

export const STORAGE_KEY = 'tabscape_state_v1';
export const CURRENT_SCHEMA_VERSION = 7;

const CHANNEL_NAME = 'tabscape_sync_channel';

function hasChromeStorage(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    Boolean(chrome.storage) &&
    Boolean(chrome.storage.local)
  );
}

export async function loadPersistedState(): Promise<Partial<TabscapeStateData> | null> {
  try {
    if (hasChromeStorage()) {
      const result = await chrome.storage.local.get(STORAGE_KEY);
      const raw = result[STORAGE_KEY];
      if (raw && typeof raw === 'object') {
        return migrateState(raw as Record<string, unknown>);
      }
      return null;
    }
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return migrateState(parsed as Record<string, unknown>);
      }
    }
  } catch (err) {
    console.warn('[Tabscape] Corrupted storage recovered gracefully:', err);
  }
  return null;
}

export async function savePersistedState(state: TabscapeStateData): Promise<void> {
  const payload = { ...state, schemaVersion: CURRENT_SCHEMA_VERSION };
  try {
    if (hasChromeStorage()) {
      await chrome.storage.local.set({ [STORAGE_KEY]: payload });
    } else if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    }
  } catch (err) {
    console.error('[Tabscape] Failed to persist state:', err);
    throw err;
  }
}

export async function clearPersistedState(): Promise<void> {
  if (hasChromeStorage()) {
    await chrome.storage.local.remove(STORAGE_KEY);
  } else if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
}

export async function getChromeStorageBytes(): Promise<number> {
  if (hasChromeStorage() && chrome.storage.local.getBytesInUse) {
    try {
      return await chrome.storage.local.getBytesInUse(null);
    } catch {
      return 0;
    }
  }
  if (typeof localStorage !== 'undefined') {
    const raw = localStorage.getItem(STORAGE_KEY) ?? '';
    return new Blob([raw]).size;
  }
  return 0;
}

const LEGACY_EMOJI_TO_ICON: Record<string, string> = {
  '🌈': 'compass',
  '💼': 'briefcase',
  '⚡': 'terminal',
  '📚': 'book-open',
  '🌿': 'leaf',
  '✨': 'film',
  '🚀': 'rocket',
};

export function migrateState(raw: Record<string, unknown>): Partial<TabscapeStateData> {
  const version = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1;
  const data = { ...raw };

  // Non-destructive v1 -> v2 migration
  if (version < 2 && Array.isArray(data.spaces)) {
    data.spaces = (data.spaces as Array<Record<string, unknown>>).map((sp) => {
      const ap = (sp.appearance ?? {}) as Record<string, unknown>;
      return {
        ...sp,
        appearance: {
          ...ap,
          appearanceMode: ap.appearanceMode ?? 'auto',
          autoAccent: ap.autoAccent ?? true,
          layoutPreset: ap.layoutPreset ?? 'productivity',
        },
      };
    });
  }

  // Non-destructive v2 -> v3 migration:
  // - Replaces decorative system emojis in Spaces with Lucide SVG keys
  // - Clears untouched hardcoded San Francisco weather placeholder while keeping user-selected cities
  // - Sets default experienceMode to 'immersive'
  if (version < 3) {
    if (Array.isArray(data.spaces)) {
      data.spaces = (data.spaces as Array<Record<string, unknown>>).map((sp) => {
        const ap = (sp.appearance ?? {}) as Record<string, unknown>;
        const rawIcon = typeof sp.emoji === 'string' ? sp.emoji : 'compass';
        return {
          ...sp,
          emoji: LEGACY_EMOJI_TO_ICON[rawIcon] ?? rawIcon,
          appearance: {
            ...ap,
            experienceMode: ap.experienceMode ?? 'immersive',
          },
        };
      });
    }
    if (data.greeting && typeof data.greeting === 'object') {
      const g = data.greeting as Record<string, unknown>;
      if (g.avatarEmoji === '✨') {
        data.greeting = { ...g, avatarEmoji: '' };
      }
    }
    if (data.weather && typeof data.weather === 'object') {
      const w = data.weather as Record<string, unknown>;
      const isUntouchedLegacyDefault =
        w.fetchedAt === 0 && w.city === 'San Francisco' && w.locationConfigured === undefined;
      if (isUntouchedLegacyDefault) {
        data.weather = {
          locationConfigured: false,
          locationSource: 'unset',
          city: '',
          region: '',
          country: '',
          latitude: null,
          longitude: null,
          unit: w.unit === 'F' ? 'F' : 'C',
          fetchedAt: 0,
          current: null,
          daily: [],
        };
      } else if (w.locationConfigured === undefined) {
        data.weather = {
          ...w,
          locationConfigured: Boolean(w.city && typeof w.latitude === 'number'),
          locationSource: Boolean(w.city) ? 'manual' : 'unset',
        };
      }
    }
  }

  // Non-destructive v3 -> v4 migration:
  // - Adds native Google Quick Access settings & empty unauthorized profile state
  //   while preserving 100% of existing Spaces, shortcuts, tasks, notes, themes & media.
  if (version < 4) {
    if (!data.googleQuickAccess || typeof data.googleQuickAccess !== 'object') {
      data.googleQuickAccess = {
        showGmail: true,
        showImages: true,
        showAppsLauncher: true,
        showProfileAvatar: true,
        favoriteAppIds: [
          'gmail',
          'drive',
          'docs',
          'sheets',
          'calendar',
          'gemini',
          'maps',
          'photos',
        ],
      };
    }
    if (!data.googleProfile || typeof data.googleProfile !== 'object') {
      data.googleProfile = {
        connected: false,
        sub: null,
        name: null,
        email: null,
        picture: null,
        fetchedAt: null,
      };
    }
  }

  // Non-destructive v4 -> v5 migration:
  // - Safely migrates any previously saved Zen Mode space to Immersive Mode
  // - Removes obsolete zenSettings without altering any other user data or explicit Light/Dark preferences
  if (version < 5) {
    if (Array.isArray(data.spaces)) {
      data.spaces = (data.spaces as Array<Record<string, unknown>>).map((sp) => {
        const ap = (sp.appearance ?? {}) as Record<string, unknown>;
        const nextExp = ap.experienceMode === 'zen' ? 'immersive' : ap.experienceMode ?? 'immersive';
        return {
          ...sp,
          appearance: {
            ...ap,
            experienceMode: nextExp,
          },
        };
      });
    }
    delete data.zenSettings;
  }

  // Non-destructive v5 -> v6 migration:
  // - Eliminates accidental serif / broken legacy fontFamily assignments across Spaces
  //   while preserving every user preference, theme, wallpaper, shortcut, bookmark & OAuth session.
  if (version < 6 && Array.isArray(data.spaces)) {
    const validFonts = new Set(['space-grotesk', 'dm-sans', 'jakarta', 'outfit', 'mono']);
    data.spaces = (data.spaces as Array<Record<string, unknown>>).map((sp) => {
      const ap = (sp.appearance ?? {}) as Record<string, unknown>;
      const clk = (sp.clock ?? {}) as Record<string, unknown>;
      const rawApFont = typeof ap.fontFamily === 'string' ? ap.fontFamily : 'jakarta';
      const rawClkFont = typeof clk.fontFamily === 'string' ? clk.fontFamily : 'space-grotesk';
      return {
        ...sp,
        appearance: {
          ...ap,
          fontFamily: validFonts.has(rawApFont) ? rawApFont : 'jakarta',
        },
        clock: {
          ...clk,
          fontFamily: validFonts.has(rawClkFont) ? rawClkFont : 'space-grotesk',
        },
      };
    });
  }

  // Non-destructive v6 -> v7 migration:
  // - Adds smart Edge Navigation & top-right Google Toolbar visibility preferences
  //   while preserving 100% of existing themes, wallpapers, spaces, shortcuts, bookmarks & OAuth.
  if (version < 7) {
    if (!data.navigation || typeof data.navigation !== 'object') {
      data.navigation = {
        edgeSide: 'left',
        behavior: 'auto-hide',
        googleToolbar: 'visible',
      };
    }
  }

  if (version < CURRENT_SCHEMA_VERSION) {
    data.schemaVersion = CURRENT_SCHEMA_VERSION;
  }
  return data as Partial<TabscapeStateData>;
}

export interface SyncMessage {
  type: 'STATE_UPDATED' | 'AUDIO_CLAIM' | 'AUDIO_STOP';
  senderId: string;
  timestamp: number;
}

export function createTabSync(
  tabId: string,
  onExternalStateChange: (nextState: Partial<TabscapeStateData>) => void,
  onAudioClaim?: (senderId: string) => void
): {
  broadcastUpdate: () => void;
  claimAudio: () => void;
  dispose: () => void;
} {
  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = async (event: MessageEvent<SyncMessage>) => {
        const msg = event.data;
        if (!msg || msg.senderId === tabId) return;
        if (msg.type === 'STATE_UPDATED') {
          const fresh = await loadPersistedState();
          if (fresh) onExternalStateChange(fresh);
        } else if (msg.type === 'AUDIO_CLAIM' && onAudioClaim) {
          onAudioClaim(msg.senderId);
        }
      };
    } catch {
      channel = null;
    }
  }

  const handleChromeChange = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: string
  ) => {
    if (areaName !== 'local') return;
    const change = changes[STORAGE_KEY];
    if (change?.newValue && typeof change.newValue === 'object') {
      onExternalStateChange(migrateState(change.newValue as Record<string, unknown>));
    }
  };

  if (hasChromeStorage() && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(handleChromeChange);
  }

  const handleStorageEvent = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        if (parsed && typeof parsed === 'object') {
          onExternalStateChange(migrateState(parsed as Record<string, unknown>));
        }
      } catch {
        // ignore
      }
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorageEvent);
  }

  return {
    broadcastUpdate: () => {
      channel?.postMessage({
        type: 'STATE_UPDATED',
        senderId: tabId,
        timestamp: Date.now(),
      } satisfies SyncMessage);
    },
    claimAudio: () => {
      channel?.postMessage({
        type: 'AUDIO_CLAIM',
        senderId: tabId,
        timestamp: Date.now(),
      } satisfies SyncMessage);
    },
    dispose: () => {
      channel?.close();
      if (hasChromeStorage() && chrome.storage.onChanged) {
        chrome.storage.onChanged.removeListener(handleChromeChange);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorageEvent);
      }
    },
  };
}
