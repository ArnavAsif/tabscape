import React, { lazy, memo, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  FileText,
  Timer,
  Calendar,
  Headphones,
  Bookmark,
  Search,
  Palette,
  SlidersHorizontal,
  Compass,
  LayoutGrid,
  Sun,
  Moon,
  Wand2,
  X,
  Layers,
  Check,
  Pin,
  PinOff,
  CloudSun,
  Grid3X3,
  ChevronDown,
  Image as ImageIcon,
  Briefcase,
  FolderOpen,
  Sparkles,
  AppWindow,
} from 'lucide-react';
import type { AdaptiveAppearanceMode, EdgeNavSide, ExperienceMode } from '@/types';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { BUILTIN_THEMES, getThemePreviewCss } from '@/themes/presets';
import { SpaceIcon } from '@/icons/SpaceIcons';
import { WeatherIllustration } from '@/icons/WeatherIllustrations';
import { formatTemperature } from '@/services/weatherService';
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

let edgeChunksPreloaded = false;
function preloadEdgePanelsOnIdle(): void {
  if (edgeChunksPreloaded || typeof window === 'undefined') return;
  edgeChunksPreloaded = true;
  const run = () => {
    void loadWeatherWidget();
    void loadTodoWidget();
    void loadNotesWidget();
    void loadFocusTimerWidget();
    void loadCalendarWidget();
    void loadMusicAmbientWidget();
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 900 });
  } else {
    globalThis.setTimeout(run, 480);
  }
}

export type EdgePanelId =
  | null
  | 'spaces'
  | 'weather'
  | 'tasks'
  | 'notes'
  | 'timer'
  | 'calendar'
  | 'music'
  | 'theme';

type NavCategoryId = 'spaces' | 'productivity' | 'library' | 'lifestyle' | 'appearance';

interface Props {
  externalOpenPanel?: EdgePanelId;
  onClearExternalPanel?: () => void;
  closeSignal?: number;
  onPanelOpen?: () => void;
}

const HOVER_REVEAL_MS = 125;
const HOVER_HIDE_MS = 320;

/**
 * Dual-Edge Text-Based Floating Navigation Panel:
 * - Both Left and Right viewport edges simultaneously activate a single shared panel
 * - Clear SVG icons + readable text labels organized into 5 collapsible accordion categories
 * - Zero layout shift (pure compositor transform + opacity transitions)
 * - Ultra-subtle edge indicators that brighten softly only on pointer proximity or keyboard focus
 * - Optional Pin locks the panel to its currently opened side; Unpin restores automatic dual-edge reveal
 */
export const EdgeNavigation: React.FC<Props> = memo(
  ({ externalOpenPanel, onClearExternalPanel, closeSignal, onPanelOpen }) => {
    const activeSpace = useActiveSpace();
    const spaces = useTabscapeStore((s) => s.spaces);
    const activeNav = useTabscapeStore((s) => s.activeNav);
    const tabExperienceMode = useTabscapeStore((s) => s.tabExperienceMode);
    const navigation = useTabscapeStore((s) => s.navigation);
    const weather = useTabscapeStore((s) => s.weather);
    const focusTimer = useTabscapeStore((s) => s.focusTimer);
    const setActiveNav = useTabscapeStore((s) => s.setActiveNav);
    const setActiveSpace = useTabscapeStore((s) => s.setActiveSpace);
    const setExperienceMode = useTabscapeStore((s) => s.setExperienceMode);
    const setCommandPaletteOpen = useTabscapeStore((s) => s.setCommandPaletteOpen);
    const openSettings = useTabscapeStore((s) => s.openSettings);
    const applyTheme = useTabscapeStore((s) => s.applyTheme);
    const updateAppearance = useTabscapeStore((s) => s.updateAppearance);
    const updateNavigation = useTabscapeStore((s) => s.updateNavigation);

    const [activeSide, setActiveSide] = useState<EdgeNavSide>(navigation.edgeSide);
    const [hoveredOpen, setHoveredOpen] = useState(false);
    const [hintSide, setHintSide] = useState<EdgeNavSide | null>(null);
    const [expandedCategory, setExpandedCategory] = useState<NavCategoryId | null>(null);
    const [openPanel, setOpenPanel] = useState<EdgePanelId>(null);
    const [liveTimerSec, setLiveTimerSec] = useState<number | null>(null);

    const rootRef = useRef<HTMLDivElement | null>(null);
    const revealTimerRef = useRef<number | null>(null);
    const hideTimerRef = useRef<number | null>(null);
    const pendingSideRef = useRef<EdgeNavSide | null>(null);

    const isPinned = navigation.behavior === 'pinned';
    const effectiveSide: EdgeNavSide = isPinned ? navigation.edgeSide : activeSide;
    const isRight = effectiveSide === 'right';
    const isVisible = isPinned || hoveredOpen || openPanel !== null;

    // Keep local activeSide aligned when user explicitly changes pinned side from Settings
    useEffect(() => {
      if (isPinned) {
        setActiveSide(navigation.edgeSide);
      }
    }, [isPinned, navigation.edgeSide]);

    const clearTimers = useCallback(() => {
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
        revealTimerRef.current = null;
      }
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      pendingSideRef.current = null;
    }, []);

    const cancelHide = useCallback(() => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    }, []);

    const scheduleRevealForSide = useCallback(
      (side: EdgeNavSide, immediate = false) => {
        cancelHide();
        setHintSide(side);

        if (isPinned) return;

        // If already open on this exact side, keep it open cleanly
        if (hoveredOpen && activeSide === side) {
          if (revealTimerRef.current !== null) {
            window.clearTimeout(revealTimerRef.current);
            revealTimerRef.current = null;
          }
          return;
        }

        // Do not flip sides mid-interaction while a flyout widget panel is open
        if (openPanel !== null && activeSide !== side) return;

        if (immediate) {
          if (revealTimerRef.current !== null) {
            window.clearTimeout(revealTimerRef.current);
            revealTimerRef.current = null;
          }
          pendingSideRef.current = null;
          setActiveSide(side);
          setHoveredOpen(true);
          return;
        }

        if (pendingSideRef.current === side && revealTimerRef.current !== null) return;
        if (revealTimerRef.current !== null) {
          window.clearTimeout(revealTimerRef.current);
        }
        pendingSideRef.current = side;
        revealTimerRef.current = window.setTimeout(() => {
          revealTimerRef.current = null;
          pendingSideRef.current = null;
          setActiveSide(side);
          setHoveredOpen(true);
        }, HOVER_REVEAL_MS);
      },
      [activeSide, cancelHide, hoveredOpen, isPinned, openPanel]
    );

    const scheduleHide = useCallback(() => {
      setHintSide(null);
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
        revealTimerRef.current = null;
        pendingSideRef.current = null;
      }
      if (isPinned || openPanel !== null) return;
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = window.setTimeout(() => {
        hideTimerRef.current = null;
        setHoveredOpen(false);
      }, HOVER_HIDE_MS);
    }, [isPinned, openPanel]);

    useEffect(() => () => clearTimers(), [clearTimers]);

    useEffect(() => {
      preloadEdgePanelsOnIdle();
    }, []);

    // Keyboard shortcut Alt+N toggles navigation cleanly for keyboard & non-hover users
    useEffect(() => {
      const onKey = (e: KeyboardEvent) => {
        if (e.altKey && e.key.toLowerCase() === 'n') {
          e.preventDefault();
          clearTimers();
          if (isPinned) {
            setOpenPanel(null);
            return;
          }
          setHoveredOpen((prev) => {
            if (prev) setOpenPanel(null);
            return !prev;
          });
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [clearTimers, isPinned]);

    // Sync external panel open requests (e.g. clicking Hero Weather / Tasks / Notes / Focus chips)
    useEffect(() => {
      if (externalOpenPanel) {
        pauseVideoAnalysisTemporarily(260);
        clearTimers();
        setHoveredOpen(true);
        setOpenPanel(externalOpenPanel);
        if (
          externalOpenPanel === 'tasks' ||
          externalOpenPanel === 'notes' ||
          externalOpenPanel === 'timer' ||
          externalOpenPanel === 'calendar'
        ) {
          setExpandedCategory('productivity');
        } else if (externalOpenPanel === 'weather' || externalOpenPanel === 'music') {
          setExpandedCategory('lifestyle');
        } else if (externalOpenPanel === 'theme') {
          setExpandedCategory('appearance');
        } else if (externalOpenPanel === 'spaces') {
          setExpandedCategory('spaces');
        }
        onPanelOpen?.();
        onClearExternalPanel?.();
      }
    }, [externalOpenPanel, onClearExternalPanel, onPanelOpen, clearTimers]);

    // Mutual exclusivity when Google popover opens
    useEffect(() => {
      if (closeSignal && closeSignal > 0) {
        setOpenPanel(null);
      }
    }, [closeSignal]);

    // Live focus timer indicator when running
    useEffect(() => {
      if (focusTimer.status !== 'running' || !focusTimer.endTimestamp) {
        setLiveTimerSec(null);
        return;
      }
      const tick = () => {
        const rem = Math.max(0, Math.round((focusTimer.endTimestamp! - Date.now()) / 1000));
        setLiveTimerSec(rem);
      };
      tick();
      const id = window.setInterval(tick, 1000);
      return () => window.clearInterval(id);
    }, [focusTimer.status, focusTimer.endTimestamp]);

    // Dismiss open flyout panel or unpinned navigation on outside click or Escape
    useEffect(() => {
      if (!openPanel && !hoveredOpen) return;
      const onDocClick = (e: MouseEvent) => {
        if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
          setOpenPanel(null);
          if (!isPinned) setHoveredOpen(false);
        }
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          if (openPanel) {
            setOpenPanel(null);
          } else if (!isPinned) {
            setHoveredOpen(false);
          }
        }
      };
      document.addEventListener('mousedown', onDocClick);
      document.addEventListener('keydown', onKey);
      return () => {
        document.removeEventListener('mousedown', onDocClick);
        document.removeEventListener('keydown', onKey);
      };
    }, [openPanel, hoveredOpen, isPinned]);

    const toggleCategory = (cat: NavCategoryId) => {
      setExpandedCategory((cur) => (cur === cat ? null : cat));
    };

    const togglePanel = (id: EdgePanelId) => {
      pauseVideoAnalysisTemporarily(260);
      clearTimers();
      setHoveredOpen(true);
      setOpenPanel((cur) => {
        const next = cur === id ? null : id;
        if (next) onPanelOpen?.();
        return next;
      });
    };

    const handlePinToggle = () => {
      if (isPinned) {
        updateNavigation({ behavior: 'auto-hide' });
      } else {
        updateNavigation({ behavior: 'pinned', edgeSide: effectiveSide });
      }
    };

    const handleCloseNav = () => {
      clearTimers();
      setOpenPanel(null);
      if (isPinned) {
        updateNavigation({ behavior: 'auto-hide' });
      }
      setHoveredOpen(false);
    };

    const openTaskCount = activeSpace.tasks.filter((t) => !t.completed).length;
    const expMode: ExperienceMode = tabExperienceMode;
    const apMode: AdaptiveAppearanceMode = activeSpace.appearance.appearanceMode ?? 'dark';

    const timerText =
      liveTimerSec !== null
        ? `${String(Math.floor(liveTimerSec / 60)).padStart(2, '0')}:${String(
            liveTimerSec % 60
          ).padStart(2, '0')}`
        : null;

    const weatherTemp =
      weather.locationConfigured && weather.current
        ? `${formatTemperature(weather.current.tempC, weather.unit)}°`
        : null;

    const renderAccordionSection = (
      id: NavCategoryId,
      label: string,
      Icon: React.FC<{ className?: string }>,
      badge: string | null,
      children: React.ReactNode
    ) => {
      const expanded = expandedCategory === id;
      return (
        <div className="w-full" data-testid={`nav-category-${id}`}>
          <button
            type="button"
            onClick={() => toggleCategory(id)}
            aria-expanded={expanded}
            data-testid={`nav-category-trigger-${id}`}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[13px] font-medium leading-[1.4] ts-menu-item cursor-pointer transition-colors duration-150"
            style={
              expanded
                ? {
                    backgroundColor: 'var(--ts-accent-soft)',
                    color: 'var(--ts-accent)',
                    fontWeight: 600,
                  }
                : { color: 'var(--ts-fg-primary)' }
            }
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon className="w-[16px] h-[16px] shrink-0 opacity-90" />
              <span className="truncate pb-[1px]">{label}</span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              {badge && (
                <span
                  className="text-[11px] font-medium px-1.5 py-0.5 rounded-md leading-none"
                  style={{
                    backgroundColor: 'var(--ts-surface-secondary)',
                    color: 'var(--ts-fg-muted)',
                  }}
                >
                  {badge}
                </span>
              )}
              <ChevronDown
                className="w-3.5 h-3.5 transition-transform duration-200 opacity-75"
                style={{
                  transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
              />
            </span>
          </button>

          {/* Smooth compositor-friendly accordion reveal */}
          <div
            className="grid transition-[grid-template-rows,opacity] duration-200 ease-out"
            style={{
              gridTemplateRows: expanded ? '1fr' : '0fr',
              opacity: expanded ? 1 : 0,
            }}
          >
            <div className="overflow-hidden">
              <div
                className="mt-1 mb-1.5 ml-3 pl-2.5 border-l space-y-0.5"
                style={{ borderColor: 'var(--ts-divider)' }}
              >
                {children}
              </div>
            </div>
          </div>
        </div>
      );
    };

    const subItemCls =
      'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium leading-[1.42] ts-menu-item cursor-pointer transition-colors duration-150';

    return (
      <div
        ref={rootRef}
        data-testid="edge-navigation-root"
        data-edge-side={effectiveSide}
        data-edge-behavior={navigation.behavior}
        data-edge-visible={isVisible ? 'true' : 'false'}
      >
        {/* Dual-Edge Simultaneous Invisible Activation Zones (Left + Right) */}
        {!isPinned && (
          <>
            <div
              aria-hidden="true"
              onPointerEnter={() => scheduleRevealForSide('left', false)}
              onPointerLeave={scheduleHide}
              className="fixed left-0 top-0 bottom-0 w-[18px] z-40"
              data-testid="edge-nav-hotzone-left"
            />
            {/* Right edge hotzone starts below top-right Google Toolbar to prevent any collision */}
            <div
              aria-hidden="true"
              onPointerEnter={() => scheduleRevealForSide('right', false)}
              onPointerLeave={scheduleHide}
              className="fixed right-0 top-[78px] bottom-0 w-[18px] z-40"
              data-testid="edge-nav-hotzone-right"
            />
          </>
        )}

        {/* Ultra-Subtle Dual-Edge Indicators (Nearly invisible when inactive, soft hint on approach or focus) */}
        {!isPinned && (
          <>
            <button
              type="button"
              onClick={() => scheduleRevealForSide('left', true)}
              onPointerEnter={() => scheduleRevealForSide('left', false)}
              onPointerLeave={scheduleHide}
              onFocus={() => scheduleRevealForSide('left', true)}
              aria-label="Open navigation from left edge (Alt+N)"
              data-testid="edge-nav-trigger-left"
              className={`fixed left-1 top-1/2 -translate-y-1/2 z-40 w-3.5 h-20 flex items-center justify-center rounded-full cursor-pointer transition-opacity duration-200 ${
                isVisible
                  ? 'opacity-0 pointer-events-none'
                  : hintSide === 'left'
                  ? 'opacity-80'
                  : 'opacity-[0.14] hover:opacity-75 focus-visible:opacity-90'
              }`}
            >
              <span
                className="w-[3px] h-10 rounded-full transition-all duration-200"
                style={{
                  backgroundColor: 'var(--ts-hero-fg)',
                  boxShadow:
                    hintSide === 'left'
                      ? '0 0 12px var(--ts-accent)'
                      : '0 0 6px rgba(0, 0, 0, 0.28)',
                }}
              />
            </button>

            <button
              type="button"
              onClick={() => scheduleRevealForSide('right', true)}
              onPointerEnter={() => scheduleRevealForSide('right', false)}
              onPointerLeave={scheduleHide}
              onFocus={() => scheduleRevealForSide('right', true)}
              aria-label="Open navigation from right edge (Alt+N)"
              data-testid="edge-nav-trigger-right"
              className={`fixed right-1 top-1/2 -translate-y-1/2 z-40 w-3.5 h-20 flex items-center justify-center rounded-full cursor-pointer transition-opacity duration-200 ${
                isVisible
                  ? 'opacity-0 pointer-events-none'
                  : hintSide === 'right'
                  ? 'opacity-80'
                  : 'opacity-[0.14] hover:opacity-75 focus-visible:opacity-90'
              }`}
            >
              <span
                className="w-[3px] h-10 rounded-full transition-all duration-200"
                style={{
                  backgroundColor: 'var(--ts-hero-fg)',
                  boxShadow:
                    hintSide === 'right'
                      ? '0 0 12px var(--ts-accent)'
                      : '0 0 6px rgba(0, 0, 0, 0.28)',
                }}
              />
            </button>
          </>
        )}

        {/* Single Shared Floating Navigation Panel (Slides cleanly from whichever edge is active) */}
        <aside
          aria-label="Tabscape navigation"
          onPointerEnter={cancelHide}
          onPointerLeave={scheduleHide}
          className={`fixed top-1/2 z-40 ${isRight ? 'right-3.5 sm:right-4' : 'left-3.5 sm:left-4'}`}
          style={{
            width: 'clamp(246px, 19vw, 276px)',
            transform: isVisible
              ? 'translate3d(0, -50%, 0)'
              : isRight
              ? 'translate3d(calc(100% + 26px), -50%, 0)'
              : 'translate3d(calc(-100% - 26px), -50%, 0)',
            opacity: isVisible ? 1 : 0,
            pointerEvents: isVisible ? 'auto' : 'none',
            transition: isVisible
              ? 'transform 230ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out'
              : 'transform 185ms cubic-bezier(0.4, 0, 0.2, 1), opacity 165ms ease-in',
          }}
          data-testid="edge-nav-dock"
        >
          <div
            className="flex flex-col rounded-[22px] border backdrop-blur-md max-h-[min(640px,calc(100dvh-7rem))] overflow-hidden"
            style={{
              backgroundColor: 'var(--ts-nav-surface)',
              borderColor: 'var(--ts-border)',
              boxShadow: 'var(--ts-surface-highlight), var(--ts-shadow-elevated)',
              color: 'var(--ts-fg-primary)',
            }}
          >
            {/* 1. Tabscape Header: Brand + Current Space + Pin / Close */}
            <div
              className="flex items-center justify-between gap-2 px-3.5 py-3 border-b shrink-0"
              style={{ borderColor: 'var(--ts-divider)' }}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveNav('home');
                  setOpenPanel(null);
                }}
                aria-label="Tabscape Home"
                className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
              >
                <img
                  src="/icons/icon-32.png"
                  alt="Tabscape"
                  className="w-7 h-7 rounded-[9px] shrink-0 transition-transform duration-150 group-hover:scale-105"
                />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold font-ts-jakarta leading-[1.3] truncate">
                    Tabscape
                  </div>
                  <div
                    className="flex items-center gap-1 text-[11px] leading-[1.35] truncate"
                    style={{ color: 'var(--ts-fg-muted)' }}
                  >
                    <SpaceIcon iconId={activeSpace.emoji} className="w-3 h-3 shrink-0" />
                    <span className="truncate">{activeSpace.name}</span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handlePinToggle}
                  aria-label={isPinned ? 'Unpin navigation panel' : 'Pin navigation panel'}
                  aria-pressed={isPinned}
                  title={isPinned ? 'Unpin (enable dual-edge auto-hide)' : 'Pin panel on this side'}
                  data-testid="edge-nav-pin-toggle"
                  className="w-7 h-7 rounded-lg flex items-center justify-center ts-interactive cursor-pointer"
                  style={
                    isPinned
                      ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                      : { color: 'var(--ts-fg-muted)' }
                  }
                >
                  {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                </button>
                {!isPinned && (
                  <button
                    type="button"
                    onClick={handleCloseNav}
                    aria-label="Close navigation panel"
                    className="w-7 h-7 rounded-lg flex items-center justify-center ts-interactive cursor-pointer"
                    style={{ color: 'var(--ts-fg-muted)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 2. Scrollable Grouped Accordion Categories (Collapsed by default, 1 expanded at a time) */}
            <nav
              aria-label="Primary navigation categories"
              className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-1 no-scrollbar"
            >
              {/* SPACES */}
              {renderAccordionSection(
                'spaces',
                'Spaces',
                Layers,
                activeSpace.name,
                <>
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
                        className={subItemCls}
                        style={
                          isCurrent
                            ? {
                                backgroundColor: 'var(--ts-accent-soft)',
                                color: 'var(--ts-accent)',
                                fontWeight: 600,
                              }
                            : { color: 'var(--ts-fg-secondary)' }
                        }
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <SpaceIcon iconId={sp.emoji} className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate pb-[1px]">{sp.name}</span>
                        </span>
                        {isCurrent ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <span className="text-[10px] opacity-60 shrink-0">Alt+{i + 1}</span>
                        )}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPanel(null);
                      setActiveNav('spaces');
                    }}
                    className={subItemCls}
                    style={{ color: 'var(--ts-fg-muted)' }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Manage Spaces</span>
                    </span>
                  </button>
                </>
              )}

              {/* PRODUCTIVITY */}
              {renderAccordionSection(
                'productivity',
                'Productivity',
                Briefcase,
                openTaskCount > 0 ? String(openTaskCount) : timerText,
                <>
                  <button
                    type="button"
                    onClick={() => togglePanel('tasks')}
                    aria-label="Tasks panel"
                    aria-expanded={openPanel === 'tasks'}
                    className={subItemCls}
                    style={
                      openPanel === 'tasks'
                        ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                        : { color: 'var(--ts-fg-secondary)' }
                    }
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Tasks</span>
                    </span>
                    {openTaskCount > 0 && (
                      <span className="text-[11px] font-semibold" style={{ color: 'var(--ts-primary)' }}>
                        {openTaskCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePanel('notes')}
                    aria-label="Quick Notes panel"
                    aria-expanded={openPanel === 'notes'}
                    className={subItemCls}
                    style={
                      openPanel === 'notes'
                        ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                        : { color: 'var(--ts-fg-secondary)' }
                    }
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Quick Notes</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePanel('timer')}
                    aria-label="Focus Timer panel"
                    aria-expanded={openPanel === 'timer'}
                    className={subItemCls}
                    style={
                      openPanel === 'timer' || timerText
                        ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                        : { color: 'var(--ts-fg-secondary)' }
                    }
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Timer className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Focus Timer</span>
                    </span>
                    {timerText && (
                      <span className="text-[11px] font-mono tabular-nums" style={{ color: 'var(--ts-success)' }}>
                        {timerText}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePanel('calendar')}
                    aria-label="Calendar panel"
                    aria-expanded={openPanel === 'calendar'}
                    className={subItemCls}
                    style={
                      openPanel === 'calendar'
                        ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                        : { color: 'var(--ts-fg-secondary)' }
                    }
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Calendar</span>
                    </span>
                  </button>
                </>
              )}

              {/* LIBRARY */}
              {renderAccordionSection(
                'library',
                'Library',
                FolderOpen,
                null,
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenPanel(null);
                      setActiveNav(activeNav === 'bookmarks' ? 'home' : 'bookmarks');
                    }}
                    aria-label="Bookmarks"
                    aria-current={activeNav === 'bookmarks' ? 'page' : undefined}
                    className={subItemCls}
                    style={
                      activeNav === 'bookmarks'
                        ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                        : { color: 'var(--ts-fg-secondary)' }
                    }
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Bookmark className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Bookmarks</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOpenPanel(null);
                      setActiveNav(activeNav === 'apps' ? 'home' : 'apps');
                    }}
                    aria-label="Quick Apps"
                    aria-current={activeNav === 'apps' ? 'page' : undefined}
                    className={subItemCls}
                    style={
                      activeNav === 'apps'
                        ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                        : { color: 'var(--ts-fg-secondary)' }
                    }
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <AppWindow className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Quick Apps</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOpenPanel(null);
                      setCommandPaletteOpen(true);
                    }}
                    aria-label="Open Command Palette"
                    className={subItemCls}
                    style={{ color: 'var(--ts-fg-secondary)' }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Search className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Command Search</span>
                    </span>
                    <span className="text-[10px] opacity-60 shrink-0">Ctrl+K</span>
                  </button>
                </>
              )}

              {/* LIFESTYLE */}
              {renderAccordionSection(
                'lifestyle',
                'Lifestyle',
                Sparkles,
                weatherTemp,
                <>
                  <button
                    type="button"
                    onClick={() => togglePanel('weather')}
                    aria-label="Weather panel"
                    aria-expanded={openPanel === 'weather'}
                    className={subItemCls}
                    style={
                      openPanel === 'weather'
                        ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                        : { color: 'var(--ts-fg-secondary)' }
                    }
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {weather.locationConfigured && weather.current ? (
                        <WeatherIllustration code={weather.current.weatherCode} className="w-4 h-4 shrink-0" />
                      ) : (
                        <CloudSun className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate pb-[1px]">Weather</span>
                    </span>
                    {weatherTemp && (
                      <span className="text-[11px] font-semibold tabular-nums" style={{ color: 'var(--ts-fg-muted)' }}>
                        {weatherTemp}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePanel('music')}
                    aria-label="Ambient audio panel"
                    aria-expanded={openPanel === 'music'}
                    className={subItemCls}
                    style={
                      openPanel === 'music'
                        ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                        : { color: 'var(--ts-fg-secondary)' }
                    }
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Headphones className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Music &amp; Ambient Sounds</span>
                    </span>
                  </button>
                </>
              )}

              {/* APPEARANCE */}
              {renderAccordionSection(
                'appearance',
                'Appearance',
                Palette,
                null,
                <>
                  <button
                    type="button"
                    onClick={() => togglePanel('theme')}
                    aria-label="Switch Theme"
                    aria-expanded={openPanel === 'theme'}
                    className={subItemCls}
                    style={
                      openPanel === 'theme'
                        ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                        : { color: 'var(--ts-fg-secondary)' }
                    }
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Palette className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Themes</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOpenPanel(null);
                      openSettings('background');
                    }}
                    aria-label="Background settings"
                    className={subItemCls}
                    style={{ color: 'var(--ts-fg-secondary)' }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Background</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOpenPanel(null);
                      openSettings('layout');
                    }}
                    aria-label="Open Settings"
                    className={subItemCls}
                    style={{ color: 'var(--ts-fg-secondary)' }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate pb-[1px]">Customize</span>
                    </span>
                  </button>

                  {navigation.googleToolbar === 'hidden' && (
                    <button
                      type="button"
                      onClick={() => updateNavigation({ googleToolbar: 'visible' })}
                      aria-label="Show Google Toolbar"
                      data-testid="edge-restore-google-toolbar"
                      className={subItemCls}
                      style={{ color: 'var(--ts-accent)' }}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Grid3X3 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate pb-[1px]">Show Google Toolbar</span>
                      </span>
                    </button>
                  )}
                </>
              )}
            </nav>

            {/* 3. Dashboard Mode Footer (Immersive / Workspace — Per-Tab, No Zen Mode) */}
            <div
              className="px-3 py-2.5 border-t shrink-0"
              style={{ borderColor: 'var(--ts-divider)' }}
            >
              <div
                className="text-[10.5px] font-semibold uppercase tracking-wider mb-1.5 px-0.5"
                style={{ color: 'var(--ts-fg-muted)' }}
              >
                Dashboard Mode
              </div>
              <div
                className="grid grid-cols-2 gap-1 p-1 rounded-xl border"
                style={{
                  borderColor: 'var(--ts-border)',
                  backgroundColor: 'var(--ts-surface-secondary)',
                }}
                role="group"
                aria-label="Dashboard mode"
              >
                {(
                  [
                    ['immersive', 'Immersive', Compass],
                    ['productivity', 'Workspace', LayoutGrid],
                  ] as const
                ).map(([mode, label, Icon]) => {
                  const active = expMode === mode && activeNav === 'home';
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setOpenPanel(null);
                        setExperienceMode(mode);
                      }}
                      aria-label={mode === 'immersive' ? 'Immersive mode' : 'Workspace mode'}
                      aria-pressed={active}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[12px] font-semibold leading-[1.35] transition-colors cursor-pointer"
                      style={
                        active
                          ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                          : { color: 'var(--ts-fg-secondary)' }
                      }
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Contextual Flyout Popover (opens beside active side, viewport-clamped, zero layout shift) */}
          {openPanel && (
            <div
              className={`absolute top-1/2 -translate-y-1/2 z-50 ${
                isRight ? 'right-[calc(100%+12px)]' : 'left-[calc(100%+12px)]'
              }`}
            >
              <div
                className={`${
                  openPanel === 'theme'
                    ? 'w-[min(86vw,384px)]'
                    : 'w-[min(86vw,410px)]'
                } max-h-[min(560px,calc(100dvh-5rem))] overflow-y-auto rounded-[24px] border p-4 ts-popover-surface`}
                data-testid={`capsule-panel-${openPanel}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="text-xs font-semibold uppercase tracking-wider font-ts-jakarta"
                    style={{ color: 'var(--ts-fg-muted)' }}
                  >
                    {openPanel === 'spaces'
                      ? 'Dashboard Spaces'
                      : openPanel === 'weather'
                      ? 'Local Weather'
                      : openPanel === 'tasks'
                      ? 'Tasks'
                      : openPanel === 'notes'
                      ? 'Quick Notes'
                      : openPanel === 'timer'
                      ? 'Focus Timer'
                      : openPanel === 'calendar'
                      ? 'Calendar'
                      : openPanel === 'music'
                      ? 'Music & Ambient'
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

                <Suspense
                  fallback={
                    <div className="py-6 text-center text-xs" style={{ color: 'var(--ts-fg-muted)' }}>
                      Loading…
                    </div>
                  }
                >
                  {openPanel === 'weather' && <WeatherWidget />}
                  {openPanel === 'tasks' && <TodoWidget />}
                  {openPanel === 'notes' && <NotesWidget />}
                  {openPanel === 'timer' && <FocusTimerWidget />}
                  {openPanel === 'calendar' && <CalendarWidget />}
                  {openPanel === 'music' && <MusicAmbientWidget />}

                  {openPanel === 'theme' && (
                    <div className="space-y-3.5">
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
        </aside>
      </div>
    );
  }
);

EdgeNavigation.displayName = 'EdgeNavigation';
