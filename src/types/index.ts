export type NavSection = 'home' | 'bookmarks' | 'tasks' | 'notes' | 'apps' | 'spaces';

export type PerformanceMode = 'eco' | 'balanced' | 'ultra';
export type ColorSchemeMode = 'light' | 'dark' | 'system';
export type AdaptiveAppearanceMode = 'auto' | 'light' | 'dark';
export type LayoutPresetId = 'essential' | 'productivity' | 'minimal' | 'custom';
export type ExperienceMode = 'immersive' | 'productivity';
export type FontFamilyId = 'space-grotesk' | 'dm-sans' | 'jakarta' | 'outfit' | 'fraunces' | 'mono';

export type BackgroundType =
  | 'solid'
  | 'linear'
  | 'radial'
  | 'mesh'
  | 'animated'
  | 'wallpaper'
  | 'custom-image'
  | 'custom-video'
  | 'slideshow'
  | 'time-based';

export type AnimatedPresetId =
  | 'midnight-cosmos'
  | 'aurora-veil'
  | 'celestial-orbit'
  | 'eclipse-noir'
  | 'ocean-abyss'
  | 'nebula-drift'
  | 'tokyo-after-dark'
  | 'liquid-obsidian'
  | 'ember-horizon'
  | 'moonlit-forest'
  | 'prism-flux'
  | 'aurora-flow'
  | 'ocean-drift'
  | 'velvet-dusk'
  | 'graphite-studio'
  | 'forest-mist'
  | 'liquid-shapes'
  | 'floating-blobs'
  | 'soft-aurora'
  | 'gradient-waves'
  | 'paper-cutout'
  | 'dreamy-clouds'
  | 'ambient-particles'
  | 'retro-geometric'
  | 'organic-flow'
  | 'minimal-motion';

export type WallpaperCategory =
  | 'abstract'
  | 'minimal'
  | 'nature'
  | 'space'
  | 'anime'
  | 'city'
  | 'architecture'
  | 'colorful'
  | 'dark'
  | 'light'
  | 'artistic'
  | 'live';

export interface BackgroundSettings {
  type: BackgroundType;
  solidColor: string;
  gradientColors: string[];
  gradientAngle: number;
  animatedPreset: AnimatedPresetId;
  animationEnabled: boolean;
  animationSpeed: number; // 0.25 to 2.5
  wallpaperId: string;
  customImageId: string | null;
  customImageFit: 'cover' | 'contain' | 'fill';
  customImagePosition: { x: number; y: number }; // 0-100%
  customImageCrop: { zoom: number; offsetX: number; offsetY: number };
  customVideoId: string | null;
  customVideoPosterId: string | null;
  videoPlaying: boolean;
  videoMuted: boolean;
  videoVolume: number;
  videoSpeed: number; // 0.25 to 2
  videoOpacity: number; // 0.2 to 1
  videoQualityHint: 'auto' | '720p' | '1080p';
  slideshowIds: string[];
  slideshowIntervalSec: number;
  timeBasedMap: {
    morning: string;
    afternoon: string;
    evening: string;
    night: string;
  };
  brightness: number; // 40 to 160 (%)
  contrast: number; // 60 to 150 (%)
  saturation: number; // 0 to 180 (%)
  blur: number; // 0 to 24 (px)
  overlayColor: string;
  overlayOpacity: number; // 0 to 0.85
}

export type ClockStyle = 'modern' | 'editorial' | 'minimal' | 'mono' | 'pill' | 'split';

export interface ClockSettings {
  visible: boolean;
  format24h: boolean;
  showSeconds: boolean;
  showDate: boolean;
  showWeekday: boolean;
  style: ClockStyle;
  fontFamily: FontFamilyId;
  size: 'sm' | 'md' | 'lg' | 'xl';
  customColor: string | null;
  showAnalog: boolean;
  extraTimezones: Array<{ id: string; label: string; timeZone: string }>;
}

export interface GreetingSettings {
  visible: boolean;
  userName: string;
  customGreeting: string;
  subtitle: string;
  showSubtitle: boolean;
  avatarDataUrl: string | null;
  avatarEmoji: string;
  fontScale: number; // 0.85 to 1.3
}

export type SearchEngineId = 'google' | 'bing' | 'duckduckgo' | 'brave' | 'yahoo' | 'custom';

export interface SearchSettings {
  visible: boolean;
  engine: SearchEngineId;
  customEngineName: string;
  customEngineUrl: string; // uses %s
  placeholder: string;
  openInNewTab: boolean;
  saveRecentSearches: boolean;
  recentSearches: string[];
  enableVoiceSearch: boolean;
  width: 'compact' | 'normal' | 'wide';
  style: 'elevated' | 'pill' | 'glass' | 'bordered';
}

export type ShortcutViewMode = 'grid' | 'list' | 'dock' | 'compact';

export interface ShortcutItem {
  id: string;
  title: string;
  url: string;
  iconPreset?: string;
  customIconMediaId?: string | null;
  bgColor: string;
  textColor?: string;
  pinned?: boolean;
  folderId?: string | null;
  order: number;
}

export interface ShortcutFolder {
  id: string;
  name: string;
  color: string;
}

export type WidgetType =
  | 'weather'
  | 'todo'
  | 'notes'
  | 'focus-timer'
  | 'calendar'
  | 'music'
  | 'calculator'
  | 'world-clock'
  | 'countdown'
  | 'habits'
  | 'quote'
  | 'daily-goals'
  | 'scratchpad'
  | 'custom-text'
  | 'custom-image'
  | 'daily-progress'
  | 'recent-sites'
  | 'tab-overview';

export interface WidgetInstance {
  id: string;
  type: WidgetType;
  title: string;
  enabled: boolean;
  collapsed: boolean;
  order: number;
  colSpan: 1 | 2 | 3;
  rowSpan: 1 | 2;
  accentColor?: string;
  cardBg?: string;
  opacity?: number;
  settings?: Record<string, unknown>;
}

export interface AppearanceSettings {
  themeId: string;
  colorScheme: ColorSchemeMode;
  /** Intelligent adaptive mode: 'auto' analyzes active wallpaper/video automatically */
  appearanceMode?: AdaptiveAppearanceMode;
  /** Auto-harmonize accent color from wallpaper when true (default) */
  autoAccent?: boolean;
  /** Active dashboard layout preset */
  layoutPreset?: LayoutPresetId;
  /** Primary experience mode: Immersive (wallpaper-first), Productivity (Bento), or Zen */
  experienceMode?: ExperienceMode;
  primaryColor: string;
  accentColor: string;
  widgetBg: string;
  widgetOpacity: number; // 0.5 to 1
  widgetRadius: number; // 8 to 32 px
  widgetShadow: 'none' | 'soft' | 'elevated' | 'crisp';
  widgetBorder: boolean;
  glassBlur: number; // 0 to 20 px
  fontFamily: FontFamilyId;
  fontSizeScale: number; // 0.85 to 1.25
  iconStyle: 'rounded' | 'circle' | 'squircle' | 'minimal';
  iconSize: 'sm' | 'md' | 'lg';
  navPosition: 'top' | 'bottom' | 'left';
  clockPosition: 'center' | 'left' | 'right';
  searchPosition: 'below-clock' | 'above-clock' | 'top-compact';
  dashboardSpacing: 'compact' | 'comfortable' | 'spacious';
  widgetGap: number; // 12 to 28 px
  contentAlignment: 'center' | 'wide' | 'full';
  animationIntensity: 'none' | 'subtle' | 'expressive';
  hoverEffects: boolean;
  dockMagnification: boolean;
  highContrast: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  dueDate: string | null; // YYYY-MM-DD
  category: string;
  recurring: 'none' | 'daily' | 'weekly';
  createdAt: number;
  order: number;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  color: string;
  pinned: boolean;
  sticky: boolean;
  updatedAt: number;
  createdAt: number;
}

export interface LocalBookmark {
  id: string;
  title: string;
  url: string;
  folderId: string;
  favorite: boolean;
  createdAt: number;
}

export interface LocalBookmarkFolder {
  id: string;
  name: string;
  color: string;
  parentId?: string | null;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  color: string;
  reminder?: boolean;
}

export interface HabitItem {
  id: string;
  name: string;
  color: string;
  completedDates: string[]; // YYYY-MM-DD[]
}

export interface CountdownItem {
  id: string;
  title: string;
  targetDate: string; // ISO date
  color: string;
}

export interface DailyGoal {
  id: string;
  text: string;
  done: boolean;
}

export interface FocusSession {
  id: string;
  mode: 'focus' | 'short-break' | 'long-break';
  durationSec: number;
  completedAt: number;
}

export interface FocusTimerState {
  mode: 'focus' | 'short-break' | 'long-break';
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  status: 'idle' | 'running' | 'paused';
  /** Unix ms when timer finishes if running */
  endTimestamp: number | null;
  /** Seconds remaining when paused or idle */
  remainingSec: number;
  notifyOnComplete: boolean;
  sessions: FocusSession[];
}

export interface WeatherCache {
  locationConfigured: boolean;
  locationSource: 'unset' | 'manual' | 'auto';
  city: string;
  region?: string;
  country?: string;
  timezone?: string;
  latitude: number | null;
  longitude: number | null;
  unit: 'C' | 'F';
  fetchedAt: number;
  current: {
    tempC: number;
    feelsLikeC: number;
    humidity: number;
    windKmh: number;
    weatherCode: number;
  } | null;
  daily: Array<{
    date: string;
    weatherCode: number;
    maxC: number;
    minC: number;
  }>;
}

export interface AudioTrackMeta {
  id: string;
  name: string;
  mediaId: string;
  durationSec?: number;
}

export interface CustomThemeDefinition {
  id: string;
  name: string;
  description: string;
  isDark: boolean;
  category?: 'flagship' | 'classic';
  swatches: [string, string, string, string];
  previewCss?: string;
  /** Subtle dark atmospheric surface RGB tint applied across cards, nav, popovers & dock */
  surfaceTint?: { r: number; g: number; b: number };
  /** Optional subtle border tint CSS value */
  borderTint?: string;
  appearance: Partial<AppearanceSettings>;
  background: Partial<BackgroundSettings>;
  clock?: Partial<ClockSettings>;
  cardPalette: string[];
}

export interface SpaceSchedule {
  enabled: boolean;
  startHour: number; // 0-23
  endHour: number; // 0-23
}

export interface DashboardSpace {
  id: string;
  name: string;
  emoji: string;
  color: string;
  isDefault?: boolean;
  schedule?: SpaceSchedule;
  appearance: AppearanceSettings;
  background: BackgroundSettings;
  clock: ClockSettings;
  widgets: WidgetInstance[];
  shortcuts: ShortcutItem[];
  shortcutFolders: ShortcutFolder[];
  shortcutView: ShortcutViewMode;
  tasks: TaskItem[];
  notes: NoteItem[];
  bookmarkGroupId: string;
}

export type EdgeNavSide = 'left' | 'right';
export type EdgeNavBehavior = 'auto-hide' | 'pinned';
export type GoogleToolbarVisibility = 'visible' | 'auto-hide' | 'hidden';

export interface NavigationPreferences {
  edgeSide: EdgeNavSide;
  behavior: EdgeNavBehavior;
  googleToolbar: GoogleToolbarVisibility;
}

export interface GoogleQuickAccessSettings {
  showGmail: boolean;
  showImages: boolean;
  showAppsLauncher: boolean;
  showProfileAvatar: boolean;
  favoriteAppIds: string[];
}

export interface GoogleProfileState {
  connected: boolean;
  sub: string | null;
  name: string | null;
  email: string | null;
  picture: string | null;
  fetchedAt: number | null;
}

export interface TabscapeStateData {
  schemaVersion: number;
  onboardingCompleted: boolean;
  activeSpaceId: string;
  spaces: DashboardSpace[];
  greeting: GreetingSettings;
  search: SearchSettings;
  navigation: NavigationPreferences;
  googleQuickAccess: GoogleQuickAccessSettings;
  googleProfile: GoogleProfileState;
  performanceMode: PerformanceMode;
  openLinksInNewTab: boolean;
  maxUploadMb: number;
  focusTimer: FocusTimerState;
  weather: WeatherCache;
  calendarEvents: CalendarEvent[];
  habits: HabitItem[];
  countdowns: CountdownItem[];
  dailyGoals: DailyGoal[];
  scratchpad: string;
  customQuotes: Array<{ id: string; text: string; author: string }>;
  favoriteQuoteIds: string[];
  localBookmarks: LocalBookmark[];
  localBookmarkFolders: LocalBookmarkFolder[];
  audioTracks: AudioTrackMeta[];
  customThemes: CustomThemeDefinition[];
}

export interface MediaRecord {
  id: string;
  kind: 'image' | 'video' | 'poster' | 'audio' | 'icon';
  name: string;
  mimeType: string;
  size: number;
  createdAt: number;
  blob: Blob;
}
