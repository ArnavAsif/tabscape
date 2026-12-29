import type {
  AppearanceSettings,
  BackgroundSettings,
  ClockSettings,
  DashboardSpace,
  ShortcutItem,
  TabscapeStateData,
  WidgetInstance,
  WidgetType,
} from '@/types';
import { BUILTIN_THEMES } from '@/themes/presets';
import { CURRENT_SCHEMA_VERSION } from '@/storage/chromeStorage';
import { todayIsoDate } from '@/utils/helpers';

export interface ShortcutPreset {
  key: string;
  title: string;
  url: string;
  bgColor: string;
  textColor: string;
  badge: string;
}

export const SHORTCUT_PRESETS: ShortcutPreset[] = [
  { key: 'youtube', title: 'YouTube', url: 'https://www.youtube.com', bgColor: '#FF0000', textColor: '#FFFFFF', badge: 'YT' },
  { key: 'gmail', title: 'Gmail', url: 'https://mail.google.com', bgColor: '#EA4335', textColor: '#FFFFFF', badge: 'M' },
  { key: 'gdrive', title: 'Google Drive', url: 'https://drive.google.com', bgColor: '#1A73E8', textColor: '#FFFFFF', badge: 'GD' },
  { key: 'gcalendar', title: 'Calendar', url: 'https://calendar.google.com', bgColor: '#4285F4', textColor: '#FFFFFF', badge: '31' },
  { key: 'gmaps', title: 'Google Maps', url: 'https://maps.google.com', bgColor: '#34A853', textColor: '#FFFFFF', badge: 'GM' },
  { key: 'github', title: 'GitHub', url: 'https://github.com', bgColor: '#18181B', textColor: '#FFFFFF', badge: 'GH' },
  { key: 'figma', title: 'Figma', url: 'https://www.figma.com', bgColor: '#A259FF', textColor: '#FFFFFF', badge: 'Fg' },
  { key: 'notion', title: 'Notion', url: 'https://www.notion.so', bgColor: '#27272A', textColor: '#FFFFFF', badge: 'N' },
  { key: 'chatgpt', title: 'ChatGPT', url: 'https://chatgpt.com', bgColor: '#10A37F', textColor: '#FFFFFF', badge: 'AI' },
  { key: 'claude', title: 'Claude', url: 'https://claude.ai', bgColor: '#D97757', textColor: '#FFFFFF', badge: 'Cl' },
  { key: 'gemini', title: 'Gemini', url: 'https://gemini.google.com', bgColor: '#4F7DF3', textColor: '#FFFFFF', badge: 'Gm' },
  { key: 'spotify', title: 'Spotify', url: 'https://open.spotify.com', bgColor: '#1DB954', textColor: '#FFFFFF', badge: 'Sp' },
  { key: 'discord', title: 'Discord', url: 'https://discord.com/app', bgColor: '#5865F2', textColor: '#FFFFFF', badge: 'Dc' },
  { key: 'slack', title: 'Slack', url: 'https://app.slack.com', bgColor: '#4A154B', textColor: '#FFFFFF', badge: 'Sl' },
  { key: 'linkedin', title: 'LinkedIn', url: 'https://www.linkedin.com', bgColor: '#0A66C2', textColor: '#FFFFFF', badge: 'in' },
  { key: 'facebook', title: 'Facebook', url: 'https://www.facebook.com', bgColor: '#1877F2', textColor: '#FFFFFF', badge: 'f' },
  { key: 'instagram', title: 'Instagram', url: 'https://www.instagram.com', bgColor: '#E1306C', textColor: '#FFFFFF', badge: 'IG' },
  { key: 'x', title: 'X', url: 'https://x.com', bgColor: '#111111', textColor: '#FFFFFF', badge: 'X' },
  { key: 'reddit', title: 'Reddit', url: 'https://www.reddit.com', bgColor: '#FF4500', textColor: '#FFFFFF', badge: 'Re' },
  { key: 'microsoft', title: 'Microsoft 365', url: 'https://www.office.com', bgColor: '#0078D4', textColor: '#FFFFFF', badge: 'MS' },
  { key: 'vercel', title: 'Vercel', url: 'https://vercel.com', bgColor: '#111827', textColor: '#FFFFFF', badge: '▲' },
  { key: 'supabase', title: 'Supabase', url: 'https://supabase.com', bgColor: '#3ECF8E', textColor: '#062E1F', badge: 'Sb' },
  { key: 'shopify', title: 'Shopify', url: 'https://www.shopify.com', bgColor: '#5E8E3E', textColor: '#FFFFFF', badge: 'Sh' },
  { key: 'trello', title: 'Trello', url: 'https://trello.com', bgColor: '#0079BF', textColor: '#FFFFFF', badge: 'Tr' },
];

export const WIDGET_CATALOG: Array<{
  type: WidgetType;
  title: string;
  description: string;
  defaultColSpan: 1 | 2 | 3;
  defaultRowSpan: 1 | 2;
  accentColor: string;
}> = [
  { type: 'weather', title: 'Weather', description: 'Live forecast, temperature, wind, and offline cache.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#38BDF8' },
  { type: 'todo', title: 'To-Do List', description: 'Tasks with priorities, categories, due dates, and drag sorting.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#FF6B6B' },
  { type: 'focus-timer', title: 'Focus Timer', description: 'Accurate timestamp-based Pomodoro timer and session log.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#A78BFA' },
  { type: 'notes', title: 'Quick Notes', description: 'Auto-saved Markdown notes with pinning and sticky mode.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#FFB347' },
  { type: 'calendar', title: 'Calendar', description: 'Monthly view with local events and custom reminders.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#34D399' },
  { type: 'music', title: 'Music & Ambient', description: 'Local audio playlists plus built-in procedural ambient soundscapes.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#F472B6' },
  { type: 'daily-goals', title: 'Daily Goals', description: 'Focus on your top 3 priorities for today.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#FB923C' },
  { type: 'habits', title: 'Habit Tracker', description: 'Daily check-ins with streak tracking and 7-day grid.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#10B981' },
  { type: 'quote', title: 'Daily Quote', description: 'Curated offline inspiration and custom personal quotes.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#8B5CF6' },
  { type: 'calculator', title: 'Calculator', description: 'Clean keyboard-ready calculator with safe expression parsing.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#0EA5E9' },
  { type: 'world-clock', title: 'World Clock', description: 'Track multiple cities and timezones side-by-side.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#6366F1' },
  { type: 'countdown', title: 'Countdown', description: 'Track upcoming launches, trips, and milestones.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#EC4899' },
  { type: 'scratchpad', title: 'Scratchpad', description: 'Fast local clipboard scratchpad with explicit copy/paste.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#14B8A6' },
  { type: 'daily-progress', title: 'Daily Progress', description: 'Visualize day, week, month, and year completion.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#F59E0B' },
  { type: 'custom-text', title: 'Custom Text', description: 'Personal mantra, banner, or formatted memo card.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#FF6B6B' },
  { type: 'custom-image', title: 'Custom Image', description: 'Pin a local photo or moodboard visual from IndexedDB.', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#06B6D4' },
  { type: 'recent-sites', title: 'Recently Visited', description: 'Optional browser history view (requires History permission).', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#3B82F6' },
  { type: 'tab-overview', title: 'Browser Tabs', description: 'Search and switch open tabs (requires Tabs permission).', defaultColSpan: 1, defaultRowSpan: 1, accentColor: '#7C3AED' },
];

export const CURATED_QUOTES = [
  { id: 'q1', text: 'Simplicity is about subtracting the obvious and adding the meaningful.', author: 'John Maeda' },
  { id: 'q2', text: 'How we spend our days is, of course, how we spend our lives.', author: 'Annie Dillard' },
  { id: 'q3', text: 'Make space for what matters, and the rest will fall into rhythm.', author: 'Tabscape Studio' },
  { id: 'q4', text: 'Good design is as little design as possible.', author: 'Dieter Rams' },
  { id: 'q5', text: 'Small consistent steps outpace occasional bursts of intensity.', author: 'James Clear' },
  { id: 'q6', text: 'Creativity is allowing yourself to make mistakes. Art is knowing which ones to keep.', author: 'Scott Adams' },
  { id: 'q7', text: 'Focus is a matter of deciding what things you are not going to do.', author: 'John Carmack' },
  { id: 'q8', text: 'The details are not the details. They make the design.', author: 'Charles Eames' },
];

export function createDefaultAppearance(): AppearanceSettings {
  return {
    themeId: 'midnight',
    colorScheme: 'dark',
    appearanceMode: 'dark',
    autoAccent: true,
    layoutPreset: 'essential',
    experienceMode: 'immersive',
    primaryColor: '#8EB8F5',
    accentColor: '#6366F1',
    widgetBg: '#10192F',
    widgetOpacity: 0.86,
    widgetRadius: 22,
    widgetShadow: 'elevated',
    widgetBorder: true,
    glassBlur: 12,
    fontFamily: 'jakarta',
    fontSizeScale: 1,
    iconStyle: 'squircle',
    iconSize: 'md',
    navPosition: 'top',
    clockPosition: 'left',
    searchPosition: 'below-clock',
    dashboardSpacing: 'comfortable',
    widgetGap: 20,
    contentAlignment: 'wide',
    animationIntensity: 'subtle',
    hoverEffects: true,
    dockMagnification: true,
    highContrast: false,
  };
}

export function createDefaultBackground(): BackgroundSettings {
  return {
    type: 'animated',
    solidColor: '#070B16',
    gradientColors: ['#070B16', '#10192F', '#192D50'],
    gradientAngle: 135,
    animatedPreset: 'midnight-cosmos',
    animationEnabled: true,
    animationSpeed: 1,
    wallpaperId: 'wp-obsidian-silk',
    customImageId: null,
    customImageFit: 'cover',
    customImagePosition: { x: 50, y: 50 },
    customImageCrop: { zoom: 1, offsetX: 0, offsetY: 0 },
    customVideoId: null,
    customVideoPosterId: null,
    videoPlaying: true,
    videoMuted: true,
    videoVolume: 0.5,
    videoSpeed: 1,
    videoOpacity: 1,
    videoQualityHint: '1080p',
    slideshowIds: ['wp-obsidian-silk', 'wp-color-splash-bloom', 'wp-nebula-drift'],
    slideshowIntervalSec: 30,
    timeBasedMap: {
      morning: 'wp-morning-linen',
      afternoon: 'wp-color-splash-bloom',
      evening: 'wp-obsidian-silk',
      night: 'wp-nebula-drift',
    },
    brightness: 100,
    contrast: 100,
    saturation: 105,
    blur: 0,
    overlayColor: '#040710',
    overlayOpacity: 0,
  };
}

export function createDefaultClock(): ClockSettings {
  return {
    visible: true,
    format24h: false,
    showSeconds: false,
    showDate: true,
    showWeekday: true,
    style: 'modern',
    fontFamily: 'space-grotesk',
    size: 'xl',
    customColor: null,
    showAnalog: false,
    extraTimezones: [],
  };
}

function makeShortcutsFromKeys(keys: string[]): ShortcutItem[] {
  return keys.map((key, idx) => {
    const preset = SHORTCUT_PRESETS.find((p) => p.key === key) ?? SHORTCUT_PRESETS[0]!;
    return {
      id: `sc_${key}_${idx}`,
      title: preset.title,
      url: preset.url,
      iconPreset: preset.key,
      bgColor: preset.bgColor,
      textColor: preset.textColor,
      pinned: idx < 4,
      folderId: null,
      order: idx,
    };
  });
}

function createHomeWidgets(enabledTypes: WidgetType[]): WidgetInstance[] {
  return WIDGET_CATALOG.map((meta, idx) => ({
    id: `w_${meta.type}`,
    type: meta.type,
    title: meta.title,
    enabled: enabledTypes.includes(meta.type),
    collapsed: false,
    order: idx,
    colSpan: meta.defaultColSpan,
    rowSpan: meta.defaultRowSpan,
    accentColor: meta.accentColor,
  }));
}

function buildSpaceWithTheme(
  id: string,
  name: string,
  iconId: string,
  color: string,
  themeId: string,
  shortcutKeys: string[],
  enabledWidgets: WidgetType[],
  isDefault = false
): DashboardSpace {
  const theme = BUILTIN_THEMES.find((t) => t.id === themeId) ?? BUILTIN_THEMES[0]!;
  return {
    id,
    name,
    emoji: iconId,
    color,
    isDefault,
    appearance: {
      ...createDefaultAppearance(),
      ...theme.appearance,
      themeId: theme.id,
      fontFamily: theme.appearance.fontFamily === 'mono' ? 'mono' : 'jakarta',
    },
    background: {
      ...createDefaultBackground(),
      ...theme.background,
    },
    clock: {
      ...createDefaultClock(),
      ...theme.clock,
      fontFamily:
        theme.clock?.fontFamily === 'mono'
          ? 'mono'
          : theme.clock?.fontFamily === 'outfit'
          ? 'outfit'
          : 'space-grotesk',
    },
    widgets: createHomeWidgets(enabledWidgets),
    shortcuts: makeShortcutsFromKeys(shortcutKeys),
    shortcutFolders: [
      { id: `${id}_folder_ai`, name: 'AI Tools', color: '#8B5CF6' },
      { id: `${id}_folder_create`, name: 'Create', color: '#E45B56' },
    ],
    shortcutView: 'dock',
    tasks: [],
    notes: [],
    bookmarkGroupId: `bm_group_${id}`,
  };
}

export function createDefaultState(): TabscapeStateData {
  const today = todayIsoDate();
  const nextWeek = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);

  const spaces: DashboardSpace[] = [
    buildSpaceWithTheme(
      'space_personal',
      'Personal',
      'compass',
      '#8EB8F5',
      'midnight',
      ['youtube', 'gmail', 'gdrive', 'figma', 'notion', 'chatgpt', 'claude', 'gemini'],
      ['weather', 'todo', 'focus-timer', 'notes', 'calendar', 'music'],
      true
    ),
    buildSpaceWithTheme(
      'space_work',
      'Work',
      'briefcase',
      '#3B82F6',
      'creative-workspace',
      ['gmail', 'gdrive', 'slack', 'notion', 'trello', 'figma', 'linkedin', 'chatgpt'],
      ['todo', 'calendar', 'focus-timer', 'notes', 'daily-goals', 'world-clock']
    ),
    buildSpaceWithTheme(
      'space_developer',
      'Developer',
      'terminal',
      '#22D3EE',
      'developer-mode',
      ['github', 'vercel', 'supabase', 'chatgpt', 'claude', 'gemini', 'figma', 'notion'],
      ['todo', 'focus-timer', 'notes', 'scratchpad', 'calculator', 'daily-progress']
    ),
    buildSpaceWithTheme(
      'space_study',
      'Study',
      'book-open',
      '#C25E3E',
      'paper-studio',
      ['notion', 'gdrive', 'youtube', 'chatgpt', 'claude', 'gemini'],
      ['focus-timer', 'todo', 'notes', 'habits', 'quote', 'daily-goals']
    ),
    buildSpaceWithTheme(
      'space_focus',
      'Focus',
      'leaf',
      '#2D6A4F',
      'nature-calm',
      ['notion', 'gmail', 'github'],
      ['focus-timer', 'music', 'daily-goals', 'quote']
    ),
    buildSpaceWithTheme(
      'space_entertainment',
      'Media',
      'film',
      '#A78BFA',
      'aurora',
      ['youtube', 'spotify', 'discord', 'reddit'],
      ['music', 'weather', 'countdown', 'quote']
    ),
  ];

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    onboardingCompleted: false,
    activeSpaceId: 'space_personal',
    spaces,
    greeting: {
      visible: true,
      userName: '',
      customGreeting: '',
      subtitle: '',
      showSubtitle: false,
      avatarDataUrl: null,
      avatarEmoji: '',
      fontScale: 1,
    },
    search: {
      visible: true,
      engine: 'google',
      customEngineName: 'Custom Search',
      customEngineUrl: 'https://www.google.com/search?q=%s',
      placeholder: 'Search the web or enter an address…',
      openInNewTab: false,
      saveRecentSearches: true,
      recentSearches: [],
      enableVoiceSearch: true,
      width: 'normal',
      style: 'elevated',
    },
    navigation: {
      edgeSide: 'left',
      behavior: 'auto-hide',
      googleToolbar: 'visible',
    },
    googleQuickAccess: {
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
    },
    googleProfile: {
      connected: false,
      sub: null,
      name: null,
      email: null,
      picture: null,
      fetchedAt: null,
    },
    performanceMode: 'balanced',
    openLinksInNewTab: false,
    maxUploadMb: 80,
    focusTimer: {
      mode: 'focus',
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      status: 'idle',
      endTimestamp: null,
      remainingSec: 25 * 60,
      notifyOnComplete: true,
      sessions: [],
    },
    weather: {
      locationConfigured: false,
      locationSource: 'unset',
      city: '',
      region: '',
      country: '',
      latitude: null,
      longitude: null,
      unit: 'C',
      fetchedAt: 0,
      current: null,
      daily: [],
    },
    calendarEvents: [
      { id: 'ev_1', title: 'Weekly planning', date: nextWeek, time: '10:00', color: '#635BFF', reminder: false },
    ],
    habits: [
      { id: 'hb_1', name: 'Deep focus', color: '#E45B56', completedDates: [today] },
      { id: 'hb_2', name: 'Hydrate', color: '#38BDF8', completedDates: [] },
    ],
    countdowns: [],
    dailyGoals: [],
    scratchpad: '',
    customQuotes: [],
    favoriteQuoteIds: ['q1'],
    localBookmarks: [
      { id: 'lb_1', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', folderId: 'bf_dev', favorite: true, createdAt: Date.now() - 86400_000 },
      { id: 'lb_2', title: 'Can I Use', url: 'https://caniuse.com', folderId: 'bf_dev', favorite: false, createdAt: Date.now() - 43200_000 },
      { id: 'lb_3', title: 'Figma Community', url: 'https://www.figma.com/community', folderId: 'bf_design', favorite: true, createdAt: Date.now() - 21600_000 },
    ],
    localBookmarkFolders: [
      { id: 'bf_general', name: 'General', color: '#E45B56' },
      { id: 'bf_design', name: 'Design', color: '#8B5CF6' },
      { id: 'bf_dev', name: 'Development', color: '#38BDF8' },
      { id: 'bf_reading', name: 'Reading List', color: '#34D399' },
    ],
    audioTracks: [],
    customThemes: [],
  };
}
