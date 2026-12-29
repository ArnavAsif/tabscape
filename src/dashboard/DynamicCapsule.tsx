import React, { lazy, memo, Suspense, useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  FileText,
  Timer,
  Calendar,
  Headphones,
  Bookmark,
  Layers,
  Palette,
  SlidersHorizontal,
  Search,
  ChevronDown,
  MapPin,
  LayoutGrid,
  Compass,
  Sun,
  Moon,
  Wand2,
  X,
  MoreHorizontal,
  Check,
} from 'lucide-react';
import type { AdaptiveAppearanceMode, ExperienceMode } from '@/types';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { BUILTIN_THEMES, getThemePreviewCss } from '@/themes/presets';
import { SpaceIcon } from '@/icons/SpaceIcons';
import { WeatherIllustration } from '@/icons/WeatherIllustrations';
import { formatTemperature } from '@/services/weatherService';
import { computeRemainingSeconds } from '@/utils/timer';
import { Tooltip } from '@/components/Tooltip';
import { pauseVideoAnalysisTemporarily } from '@/theme-engine/videoAnalyzer';

const loadWeatherWidget = () => import('@/widgets/WeatherWidget');
const loadTodoWidget = () => import('@/widgets/TodoWidget');
const loadNotesWidget = () => import('@/widgets/NotesWidget');
const loadFocusTimerWidget = () => import('@/widgets/FocusTimerWidget');
const loadCalendarWidget = () => import('@/widgets/CalendarWidget');
const loadMusicAmbientWidget = () => import('@/widgets/MusicAmbientWidget');

const WeatherWidget = lazy(loadWeatherWidget);
const TodoWidget = lazy(loadTodoWidget);
const NotesWidget = lazy(loadNotesWidget);
const FocusTimerWidget = lazy(loadFocusTimerWidget);
const CalendarWidget = lazy(loadCalendarWidget);
const MusicAmbientWidget = lazy(loadMusicAmbientWidget);

let capsuleChunksPreloaded = false;
function preloadCapsuleChunksOnIdle(): void {
  if (capsuleChunksPreloaded || typeof window === 'undefined') return;
  capsuleChunksPreloaded = true;
  const run = () => {
    void loadNotesWidget();
    void loadCalendarWidget();
    void loadTodoWidget();
    void loadWeatherWidget();
    void loadFocusTimerWidget();
    void loadMusicAmbientWidget();
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 180 });
  } else {
    globalThis.setTimeout(run, 80);
  }
}

export type CapsulePanelId =
  | null
  | 'weather'
  | 'tasks'
  | 'notes'
  | 'timer'
  | 'calendar'
  | 'music'
  | 'spaces'
  | 'theme'
  | 'more';

interface Props {
  externalOpenPanel?: CapsulePanelId;
  onClearExternalPanel?: () => void;
  closeSignal?: number;
  onPanelOpen?: () => void;
  embedded?: boolean;
}

/**
 * Tabscape Dynamic Capsule:
 * Sculptural, floating interactive control center inspired by dynamic expandable capsule interactions.
 * Keeps the default Home canvas uncluttered (~70% open wallpaper) while providing 1-click access
 * to Weather, Tasks, Notes, Focus Timer, Calendar, Ambient Audio, Spaces, Experience Modes, and Themes.
 */
export const DynamicCapsule: React.FC<Props> = memo(({
  externalOpenPanel,
  onClearExternalPanel,
  closeSignal,
  onPanelOpen,
  embedded = false,
}) => {
  const activeSpace = useActiveSpace();
  const spaces = useTabscapeStore((s) => s.spaces);
  const activeNav = useTabscapeStore((s) => s.activeNav);
  const tabExperienceMode = useTabscapeStore((s) => s.tabExperienceMode);
  const weather = useTabscapeStore((s) => s.weather);
  const focusTimer = useTabscapeStore((s) => s.focusTimer);
  const setActiveNav = useTabscapeStore((s) => s.setActiveNav);
  const setActiveSpace = useTabscapeStore((s) => s.setActiveSpace);
  const setExperienceMode = useTabscapeStore((s) => s.setExperienceMode);
  const setCommandPaletteOpen = useTabscapeStore((s) => s.setCommandPaletteOpen);
  const openSettings = useTabscapeStore((s) => s.openSettings);
  const applyTheme = useTabscapeStore((s) => s.applyTheme);
  const updateAppearance = useTabscapeStore((s) => s.updateAppearance);

  const [openPanel, setOpenPanel] = useState<CapsulePanelId>(null);
  const [liveTimerSec, setLiveTimerSec] = useState<number | null>(null);
  const capsuleRef = useRef<HTMLDivElement | null>(null);

  // Preload lightweight capsule panel chunks during initial browser idle
  // so first click on Notes / Calendar / Tasks / Weather is instantaneous
  useEffect(() => {
    preloadCapsuleChunksOnIdle();
  }, []);

  useEffect(() => {
    if (closeSignal && closeSignal > 0) {
      setOpenPanel(null);
    }
  }, [closeSignal]);

  useEffect(() => {
    if (externalOpenPanel) {
      pauseVideoAnalysisTemporarily(260);
      setOpenPanel(externalOpenPanel);
      onPanelOpen?.();
      onClearExternalPanel?.();
    }
  }, [externalOpenPanel, onClearExternalPanel, onPanelOpen]);

  // Isolated live timer readout pill ONLY when timer is running
  useEffect(() => {
    if (focusTimer.status !== 'running') {
      setLiveTimerSec(null);
      return;
    }
    const tick = () => setLiveTimerSec(computeRemainingSeconds(focusTimer));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [focusTimer]);

  useEffect(() => {
    if (!openPanel) return;
    const onDocClick = (e: MouseEvent) => {
      if (capsuleRef.current && !capsuleRef.current.contains(e.target as Node)) {
        setOpenPanel(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPanel(null);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [openPanel]);

  const togglePanel = (id: CapsulePanelId) => {
    pauseVideoAnalysisTemporarily(260);
    setOpenPanel((cur) => {
      const next = cur === id ? null : id;
      if (next) onPanelOpen?.();
      return next;
    });
  };

  const openTaskCount = activeSpace.tasks.filter((t) => !t.completed).length;
  const expMode: ExperienceMode = tabExperienceMode;
  const apMode: AdaptiveAppearanceMode = activeSpace.appearance.appearanceMode ?? 'dark';

  const timerBadge =
    liveTimerSec !== null
      ? `${String(Math.floor(liveTimerSec / 60)).padStart(2, '0')}:${String(
          liveTimerSec % 60
        ).padStart(2, '0')}`
      : null;

  const containerClass = embedded
    ? 'relative flex flex-col items-center pointer-events-none max-w-full'
    : 'sticky top-4 z-40 w-full flex flex-col items-center px-3 pointer-events-none';

  return (
    <div ref={capsuleRef} className={containerClass}>
      {/* Floating Sculptural Capsule (50–60px fluid responsive height) */}
      <nav
        aria-label="Primary navigation and utility capsule"
        className="pointer-events-auto flex items-center gap-1 min-[1520px]:gap-2 px-2.5 min-[1520px]:px-3.5 h-[var(--ts-nav-h)] rounded-full border backdrop-blur-md transition-colors duration-150 max-w-full"
        style={{
          backgroundColor: 'var(--ts-nav-surface)',
          borderColor: 'var(--ts-border)',
          boxShadow: 'var(--ts-surface-highlight), var(--ts-shadow-elevated)',
        }}
        data-testid="dynamic-capsule"
      >
        {/* Brand + Home Return */}
        <Tooltip content="Tabscape Home">
          <button
            type="button"
            onClick={() => {
              setActiveNav('home');
              setOpenPanel(null);
            }}
            aria-label="Tabscape Home"
            className="flex items-center gap-2.5 pl-1 pr-2.5 py-1.5 rounded-full ts-interactive cursor-pointer shrink-0"
          >
            <img src="/icons/icon-32.png" alt="" className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl shadow-xs" />
            <span
              className="font-semibold tracking-tight hidden sm:inline font-ts-jakarta leading-[1.4] pb-0.5"
              style={{ color: 'var(--ts-fg-primary)', fontSize: 'var(--ts-nav-text)' }}
            >
              Tabscape
            </span>
          </button>
        </Tooltip>

        {/* Space Switcher Chip */}
        <button
          type="button"
          onClick={() => togglePanel('spaces')}
          aria-label="Switch Space"
          aria-expanded={openPanel === 'spaces'}
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-medium leading-[1.35] ts-interactive cursor-pointer shrink-0"
          style={
            openPanel === 'spaces'
              ? {
                  backgroundColor: 'var(--ts-accent-soft)',
                  color: 'var(--ts-accent)',
                  fontSize: 'var(--ts-nav-text)',
                }
              : { color: 'var(--ts-fg-secondary)', fontSize: 'var(--ts-nav-text)' }
          }
        >
          <SpaceIcon iconId={activeSpace.emoji} className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)] shrink-0" />
          <span className="max-w-[92px] truncate">{activeSpace.name}</span>
          <ChevronDown className="w-3.5 h-3.5 opacity-55 shrink-0" />
        </button>

        <div className="w-px h-5 mx-0.5 shrink-0" style={{ backgroundColor: 'var(--ts-divider)' }} />

        {/* On-Demand Utility Pills */}
        <div className="flex items-center gap-1">
          {/* Weather Glance Pill */}
          <Tooltip
            content={
              openPanel === 'weather'
                ? ''
                : weather.locationConfigured && weather.current
                ? `Weather · ${weather.city}`
                : 'Set your weather location'
            }
          >
            <button
              type="button"
              onClick={() => togglePanel('weather')}
              aria-label="Weather panel"
              aria-expanded={openPanel === 'weather'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full font-medium leading-[1.35] ts-interactive cursor-pointer whitespace-nowrap"
              style={
                openPanel === 'weather'
                  ? {
                      backgroundColor: 'var(--ts-accent-soft)',
                      color: 'var(--ts-accent)',
                      fontSize: 'var(--ts-nav-text)',
                    }
                  : { fontSize: 'var(--ts-nav-text)' }
              }
            >
              {weather.locationConfigured && weather.current ? (
                <>
                  <WeatherIllustration code={weather.current.weatherCode} className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
                  <span className="tabular-nums font-semibold">
                    {formatTemperature(weather.current.tempC, weather.unit)}°
                  </span>
                </>
              ) : (
                <>
                  <MapPin className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
                  <span className="hidden xl:inline">Weather</span>
                </>
              )}
            </button>
          </Tooltip>

          {/* Tasks Pill */}
          <Tooltip content={openPanel === 'tasks' ? '' : 'Tasks'}>
            <button
              type="button"
              onClick={() => togglePanel('tasks')}
              aria-label="Tasks panel"
              aria-expanded={openPanel === 'tasks'}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-full font-medium ts-interactive cursor-pointer"
              style={
                openPanel === 'tasks'
                  ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }
                  : undefined
              }
            >
              <CheckSquare className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
              {openTaskCount > 0 && (
                <span className="text-xs font-semibold tabular-nums">{openTaskCount}</span>
              )}
            </button>
          </Tooltip>

          {/* Notes Pill */}
          <Tooltip content={openPanel === 'notes' ? '' : 'Quick Notes'}>
            <button
              type="button"
              onClick={() => togglePanel('notes')}
              aria-label="Notes panel"
              aria-expanded={openPanel === 'notes'}
              className="p-2 rounded-full ts-interactive cursor-pointer"
              style={
                openPanel === 'notes'
                  ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }
                  : undefined
              }
            >
              <FileText className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
            </button>
          </Tooltip>

          {/* Focus Timer Pill */}
          <Tooltip content={openPanel === 'timer' ? '' : 'Focus Timer'}>
            <button
              type="button"
              onClick={() => togglePanel('timer')}
              aria-label="Focus timer panel"
              aria-expanded={openPanel === 'timer'}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-full font-medium ts-interactive cursor-pointer"
              style={
                openPanel === 'timer' || timerBadge
                  ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }
                  : undefined
              }
            >
              <Timer className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
              {timerBadge && (
                <span className="text-xs font-mono font-semibold tabular-nums">
                  {timerBadge}
                </span>
              )}
            </button>
          </Tooltip>

          {/* Calendar Pill */}
          <Tooltip content={openPanel === 'calendar' ? '' : 'Calendar'}>
            <button
              type="button"
              onClick={() => togglePanel('calendar')}
              aria-label="Calendar panel"
              aria-expanded={openPanel === 'calendar'}
              className="p-2 rounded-full ts-interactive cursor-pointer"
              style={
                openPanel === 'calendar'
                  ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }
                  : undefined
              }
            >
              <Calendar className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
            </button>
          </Tooltip>

          {/* Ambient Audio Pill (tucks into overflow menu below 1120px) */}
          <Tooltip content={openPanel === 'music' ? '' : 'Music & Ambient Sound'}>
            <button
              type="button"
              onClick={() => togglePanel('music')}
              aria-label="Ambient audio panel"
              aria-expanded={openPanel === 'music'}
              className="hidden min-[1120px]:inline-flex p-2 rounded-full ts-interactive cursor-pointer"
              style={
                openPanel === 'music'
                  ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }
                  : undefined
              }
            >
              <Headphones className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
            </button>
          </Tooltip>

          {/* Bookmarks View (tucks into overflow menu below 1120px) */}
          <Tooltip content="Bookmarks">
            <button
              type="button"
              onClick={() => {
                setOpenPanel(null);
                setActiveNav(activeNav === 'bookmarks' ? 'home' : 'bookmarks');
              }}
              aria-label="Bookmarks"
              aria-current={activeNav === 'bookmarks' ? 'page' : undefined}
              className="hidden min-[1120px]:inline-flex p-2 rounded-full ts-interactive cursor-pointer"
              style={
                activeNav === 'bookmarks'
                  ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                  : undefined
              }
            >
              <Bookmark className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
            </button>
          </Tooltip>

          {/* Contextual Overflow Trigger on Compact Screens (<1120px) */}
          <Tooltip content={openPanel === 'more' ? '' : 'More tools'}>
            <button
              type="button"
              onClick={() => togglePanel('more')}
              aria-label="More navigation tools"
              aria-expanded={openPanel === 'more'}
              className="inline-flex min-[1120px]:hidden p-2 rounded-full ts-interactive cursor-pointer"
              style={
                openPanel === 'more'
                  ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }
                  : undefined
              }
            >
              <MoreHorizontal className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
            </button>
          </Tooltip>
        </div>

        <div className="w-px h-5 mx-0.5 shrink-0" style={{ backgroundColor: 'var(--ts-divider)' }} />

        {/* Two-Mode Experience Selector: Immersive & Workspace (Zen Mode removed) */}
        <div
          className="hidden sm:inline-flex items-center p-1 rounded-full border shrink-0"
          style={{
            borderColor: 'var(--ts-border)',
            backgroundColor: 'var(--ts-surface-secondary)',
          }}
          role="group"
          aria-label="Experience mode"
        >
          {(
            [
              ['immersive', 'Immersive', Compass],
              ['productivity', 'Workspace', LayoutGrid],
            ] as const
          ).map(([mode, label, Icon]) => {
            const active = expMode === mode && activeNav === 'home';
            return (
              <Tooltip key={mode} content={`${label} Mode`}>
                <button
                  type="button"
                  onClick={() => {
                    setOpenPanel(null);
                    setExperienceMode(mode);
                  }}
                  aria-label={`${label} mode`}
                  aria-pressed={active}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-semibold leading-[1.3] transition-colors cursor-pointer"
                  style={
                    active
                      ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                      : { color: 'var(--ts-fg-muted)' }
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden lg:inline">{label}</span>
                </button>
              </Tooltip>
            );
          })}
        </div>

        {/* Right Utility Triggers */}
        <div className="flex items-center gap-1 shrink-0">
          <Tooltip content="Command Palette">
            <button
              type="button"
              onClick={() => {
                setOpenPanel(null);
                setCommandPaletteOpen(true);
              }}
              aria-label="Open Command Palette"
              className="p-2 rounded-full ts-interactive cursor-pointer"
            >
              <Search className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
            </button>
          </Tooltip>

          <Tooltip content={openPanel === 'theme' ? '' : 'Appearance & Themes'}>
            <button
              type="button"
              onClick={() => togglePanel('theme')}
              aria-label="Switch Theme"
              aria-expanded={openPanel === 'theme'}
              className="p-2 rounded-full ts-interactive cursor-pointer"
              style={
                openPanel === 'theme'
                  ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }
                  : undefined
              }
            >
              <Palette className="w-[var(--ts-nav-icon)] h-[var(--ts-nav-icon)]" />
            </button>
          </Tooltip>

          <Tooltip content="Customize Tabscape">
            <button
              type="button"
              onClick={() => {
                setOpenPanel(null);
                openSettings('background');
              }}
              aria-label="Open Settings"
              className="inline-flex items-center gap-1.5 px-2.5 min-[1520px]:px-3.5 py-1.5 rounded-full font-semibold leading-[1.35] transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--ts-accent-soft)',
                color: 'var(--ts-accent)',
                fontSize: 'var(--ts-nav-text)',
              }}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span className="hidden min-[1460px]:inline">Customize</span>
            </button>
          </Tooltip>
        </div>
      </nav>

      {/* Smoothly Expanded Contextual Floating Drawer (absolute positioned = zero page reflow, zero animated blur) */}
      {openPanel && (
        <div className="pointer-events-auto absolute top-full left-1/2 -translate-x-1/2 mt-2.5 z-50">
          <div
            className={`${
              openPanel === 'theme' ? 'w-[min(94vw,460px)]' : 'w-[min(94vw,430px)]'
            } rounded-3xl border p-4 ts-popover-surface`}
            data-testid={`capsule-panel-${openPanel}`}
          >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider font-ts-space-grotesk" style={{ color: 'var(--ts-fg-muted)' }}>
              {openPanel === 'weather'
                ? 'Local Weather'
                : openPanel === 'tasks'
                ? `${activeSpace.name} Tasks`
                : openPanel === 'notes'
                ? 'Editorial Notes'
                : openPanel === 'timer'
                ? 'Focus Timer'
                : openPanel === 'calendar'
                ? 'Calendar'
                : openPanel === 'music'
                ? 'Soundscapes & Audio'
                : openPanel === 'spaces'
                ? 'Dashboard Spaces'
                : openPanel === 'more'
                ? 'More Tools'
                : 'Appearance & Themes'}
            </span>
            <button
              type="button"
              onClick={() => setOpenPanel(null)}
              aria-label="Close panel"
              className="p-1 rounded-full ts-interactive cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <Suspense fallback={<div className="h-24 rounded-2xl animate-pulse bg-black/5" />}>
            {openPanel === 'weather' && <WeatherWidget />}
            {openPanel === 'tasks' && <TodoWidget />}
            {openPanel === 'notes' && <NotesWidget />}
            {openPanel === 'timer' && <FocusTimerWidget />}
            {openPanel === 'calendar' && <CalendarWidget />}
            {openPanel === 'music' && <MusicAmbientWidget />}

            {openPanel === 'more' && (
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setOpenPanel('music')}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium ts-menu-item cursor-pointer"
                >
                  <Headphones className="w-4 h-4" />
                  <span>Music &amp; Ambient Soundscapes</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenPanel(null);
                    setActiveNav(activeNav === 'bookmarks' ? 'home' : 'bookmarks');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium ts-menu-item cursor-pointer"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>Bookmarks Manager</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpenPanel('spaces')}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium ts-menu-item cursor-pointer"
                >
                  <SpaceIcon iconId={activeSpace.emoji} className="w-4 h-4" />
                  <span>Switch Space ({activeSpace.name})</span>
                </button>
              </div>
            )}

            {openPanel === 'spaces' && (
              <div className="space-y-1.5">
                {spaces.map((sp, i) => {
                  const isCurrent = sp.id === activeSpace.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        setActiveSpace(sp.id);
                        setOpenPanel(null);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium ts-menu-item cursor-pointer"
                      style={
                        isCurrent
                          ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                          : undefined
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <SpaceIcon iconId={sp.emoji} className="w-4 h-4" />
                        <span>{sp.name}</span>
                      </span>
                      <span className="text-[10.5px]" style={{ color: 'var(--ts-fg-muted)' }}>
                        Alt+{i + 1}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setOpenPanel(null);
                    setActiveNav('spaces');
                  }}
                  className="w-full mt-2 py-2 rounded-xl border text-xs font-semibold ts-interactive cursor-pointer"
                  style={{ borderColor: 'var(--ts-border)' }}
                >
                  <Layers className="w-3.5 h-3.5 inline mr-1.5" /> Manage All Spaces
                </button>
              </div>
            )}

            {openPanel === 'theme' && (
              <div className="space-y-3.5">
                {/* Independent Appearance Mode Selector */}
                <div>
                  <div
                    className="text-[11px] font-semibold uppercase tracking-wider mb-1.5 flex items-center justify-between"
                    style={{ color: 'var(--ts-fg-muted)' }}
                  >
                    <span>Appearance Mode</span>
                    <span className="normal-case font-normal opacity-80">Independent of theme</span>
                  </div>
                  <div
                    className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
                    style={{
                      backgroundColor: 'var(--ts-surface-secondary)',
                      borderColor: 'var(--ts-border)',
                    }}
                  >
                    {(
                      [
                        ['dark', 'Dark', Moon],
                        ['auto', 'Auto', Wand2],
                        ['light', 'Light', Sun],
                      ] as const
                    ).map(([mode, label, Icon]) => {
                      const active = apMode === mode;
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
                          aria-pressed={active}
                          className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold leading-[1.3] cursor-pointer"
                          style={
                            active
                              ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                              : { color: 'var(--ts-fg-secondary)' }
                          }
                          data-testid={`appearance-mode-${mode}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Visual Miniature Theme Preview Thumbnails (static CSS previews, zero simultaneous animations) */}
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {(
                    [
                      ['Live Animated Themes', BUILTIN_THEMES.filter((t) => t.category === 'flagship')],
                      ['Classic Themes', BUILTIN_THEMES.filter((t) => t.category !== 'flagship')],
                    ] as const
                  ).map(([sectionLabel, list]) => (
                    <div key={sectionLabel}>
                      <div
                        className="text-[10.5px] font-semibold uppercase tracking-wider mb-1.5 flex items-center justify-between"
                        style={{ color: 'var(--ts-fg-muted)' }}
                      >
                        <span>{sectionLabel}</span>
                        <span>{list.length}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {list.map((t) => {
                          const selected = activeSpace.appearance.themeId === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => applyTheme(t.id)}
                              className="group flex flex-col gap-1.5 p-2 rounded-2xl border text-left ts-menu-item cursor-pointer"
                              style={{
                                borderColor: selected ? 'var(--ts-primary)' : 'var(--ts-border)',
                                backgroundColor: selected
                                  ? 'var(--ts-accent-soft)'
                                  : 'var(--ts-surface-secondary)',
                              }}
                              data-testid={`theme-card-${t.id}`}
                            >
                              <div
                                className="relative h-14 w-full rounded-xl overflow-hidden border border-white/10 transition-transform duration-150 group-hover:scale-[1.02]"
                                style={{ background: getThemePreviewCss(t) }}
                              >
                                <div className="absolute inset-x-2.5 bottom-2 h-2 rounded-full bg-white/18" />
                                <div className="absolute top-2 left-2.5 w-8 h-1.5 rounded-full bg-white/45" />
                                {selected && (
                                  <span
                                    className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center shadow-sm"
                                    style={{
                                      backgroundColor: 'var(--ts-primary)',
                                      color: 'var(--ts-primary-fg)',
                                    }}
                                  >
                                    <Check className="w-3 h-3" />
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center justify-between gap-1 px-0.5">
                                <span className="text-xs font-semibold truncate leading-[1.42] pb-0.5">
                                  {t.name}
                                </span>
                                <span className="flex gap-0.5 shrink-0">
                                  {t.swatches.slice(2, 4).map((hex, i) => (
                                    <span
                                      key={i}
                                      className="w-2.5 h-2.5 rounded-full border border-black/20"
                                      style={{ backgroundColor: hex }}
                                    />
                                  ))}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Suspense>
          </div>
        </div>
      )}
    </div>
  );
});

DynamicCapsule.displayName = 'DynamicCapsule';
