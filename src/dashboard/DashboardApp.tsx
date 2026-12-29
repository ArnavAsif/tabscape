import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { MapPin, CheckSquare, Timer, FileText, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { BackgroundEngine } from '@/wallpapers/BackgroundEngine';
import { EdgeNavigation, type EdgePanelId } from '@/dashboard/EdgeNavigation';
import { GoogleQuickAccess } from '@/google/GoogleQuickAccess';
import { DigitalClock } from '@/dashboard/DigitalClock';
import { GreetingBanner } from '@/dashboard/GreetingBanner';
import { SmartSearchBar } from '@/dashboard/SmartSearchBar';
import { QuickAppsBar } from '@/dashboard/QuickAppsBar';
import { CommandPalette } from '@/dashboard/CommandPalette';
import { WidgetGrid } from '@/widgets/WidgetGrid';
import { OnboardingModal } from '@/onboarding/OnboardingModal';
import { ToastStack } from '@/components/ToastStack';
import { SpaceIcon } from '@/icons/SpaceIcons';
import { WeatherIllustration, getWeatherConditionLabel } from '@/icons/WeatherIllustrations';
import { formatTemperature } from '@/services/weatherService';

const SettingsModal = lazy(() => import('@/settings/SettingsModal'));
const CustomizationStudio = lazy(() => import('@/customization/CustomizationStudio'));
const BookmarksView = lazy(() =>
  import('@/dashboard/BookmarksView').then((m) => ({ default: m.BookmarksView }))
);
const SpacesView = lazy(() =>
  import('@/spaces/SpacesView').then((m) => ({ default: m.SpacesView }))
);
const TodoWidget = lazy(() => import('@/widgets/TodoWidget'));
const NotesWidget = lazy(() => import('@/widgets/NotesWidget'));

const FONT_CLASS = {
  'space-grotesk': 'font-ts-space-grotesk',
  'dm-sans': 'font-ts-dm-sans',
  jakarta: 'font-ts-jakarta',
  outfit: 'font-ts-outfit',
  fraunces: 'font-ts-fraunces',
  mono: 'font-ts-mono',
} as const;

const ACTIVE_FONT_STACK: Record<keyof typeof FONT_CLASS, string> = {
  'space-grotesk': "'Space Grotesk Variable', 'Plus Jakarta Sans Variable', system-ui, sans-serif",
  'dm-sans': "'DM Sans Variable', 'Plus Jakarta Sans Variable', system-ui, sans-serif",
  jakarta: "'Plus Jakarta Sans Variable', 'DM Sans Variable', system-ui, sans-serif",
  outfit: "'Outfit Variable', 'Plus Jakarta Sans Variable', system-ui, sans-serif",
  fraunces: "'Fraunces Variable', 'Fraunces', Georgia, serif",
  mono: "'JetBrains Mono Variable', ui-monospace, SFMono-Regular, monospace",
};

export const DashboardApp: React.FC = () => {
  const hydrate = useTabscapeStore((s) => s.hydrate);
  const activeNav = useTabscapeStore((s) => s.activeNav);
  const tabExperienceMode = useTabscapeStore((s) => s.tabExperienceMode);
  const editMode = useTabscapeStore((s) => s.editMode);
  const settingsOpen = useTabscapeStore((s) => s.settingsOpen);
  const performanceMode = useTabscapeStore((s) => s.performanceMode);
  const weather = useTabscapeStore((s) => s.weather);
  const focusTimer = useTabscapeStore((s) => s.focusTimer);
  const setExperienceMode = useTabscapeStore((s) => s.setExperienceMode);
  const enterEditMode = useTabscapeStore((s) => s.enterEditMode);
  const setCommandPaletteOpen = useTabscapeStore((s) => s.setCommandPaletteOpen);
  const setActiveSpace = useTabscapeStore((s) => s.setActiveSpace);
  const spaces = useTabscapeStore((s) => s.spaces);
  const activeSpace = useActiveSpace();

  const [capsulePanelReq, setCapsulePanelReq] = useState<EdgePanelId>(null);
  const [closeCapsuleSignal, setCloseCapsuleSignal] = useState(0);
  const [closeGoogleSignal, setCloseGoogleSignal] = useState(0);
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  const handleClearCapsuleReq = useCallback(() => setCapsulePanelReq(null), []);
  const handleCapsuleOpened = useCallback(() => setCloseGoogleSignal((n) => n + 1), []);
  const handleGoogleOpened = useCallback(() => setCloseCapsuleSignal((n) => n + 1), []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Global keyboard shortcuts (zero auto-focus on mount)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }
      if (e.altKey && e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        const target = spaces[idx];
        if (target) {
          e.preventDefault();
          setActiveSpace(target.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandPaletteOpen, setActiveSpace, spaces]);

  const ap = activeSpace.appearance;
  const experienceMode = tabExperienceMode === 'productivity' ? 'productivity' : 'immersive';

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.highContrast = ap.highContrast ? 'true' : 'false';
    root.dataset.hoverEffects = ap.hoverEffects && performanceMode !== 'eco' ? 'true' : 'false';
    root.dataset.dockMag = ap.dockMagnification && performanceMode !== 'eco' ? 'true' : 'false';
    root.style.fontSize = `${Math.round(ap.fontSizeScale * 16)}px`;
    root.style.setProperty(
      '--ts-active-font',
      ACTIVE_FONT_STACK[ap.fontFamily] ?? ACTIVE_FONT_STACK.jakarta
    );
  }, [
    ap.highContrast,
    ap.hoverEffects,
    ap.dockMagnification,
    ap.fontSizeScale,
    ap.fontFamily,
    performanceMode,
  ]);

  const widthClass =
    ap.contentAlignment === 'full'
      ? 'max-w-none'
      : ap.contentAlignment === 'center'
      ? 'max-w-[min(90vw,1440px)]'
      : 'max-w-[var(--ts-workspace-max-w)]';

  const openTaskCount = activeSpace.tasks.filter((t) => !t.completed).length;

  return (
    <div
      className={`min-h-screen w-full relative flex flex-col ${FONT_CLASS[ap.fontFamily] ?? 'font-ts-jakarta'}`}
      data-testid="tabscape-root"
      data-space-id={activeSpace.id}
      data-theme-id={ap.themeId}
      data-appearance-mode={ap.appearanceMode ?? 'dark'}
      data-experience-mode={experienceMode}
      data-perf-mode={performanceMode}
    >
      {/* Background Engine + Intelligent Adaptive Appearance Engine */}
      <BackgroundEngine
        background={activeSpace.background}
        appearance={ap}
        performanceMode={performanceMode}
        systemDark={systemDark}
      />

      {/* Smart Edge Navigation (hidden by default, overlays cleanly with zero layout shift) */}
      <EdgeNavigation
        externalOpenPanel={capsulePanelReq}
        onClearExternalPanel={handleClearCapsuleReq}
        closeSignal={closeCapsuleSignal}
        onPanelOpen={handleCapsuleOpened}
      />

      {/* Independent Top-Right Google Toolbar (Visible / Auto-hide / Hidden) */}
      <GoogleQuickAccess
        closeSignal={closeGoogleSignal}
        onPopoverOpen={handleGoogleOpened}
      />

      {/* A. IMMERSIVE MODE — 4 Coordinated Viewport-Height-Aware Regions (Upper-Anchored Hero + Open Wallpaper Showcase + Bottom Dock) */}
      {activeNav === 'home' && experienceMode === 'immersive' && (
        <main
          className="flex-1 flex flex-col w-full max-w-[var(--ts-stage-max-w)] mx-auto"
          style={{
            paddingInline: 'var(--ts-page-gutter)',
            paddingTop: 'var(--ts-hero-top-gap)',
            paddingBottom: 'var(--ts-dock-bottom-gap)',
          }}
          data-testid="immersive-home"
        >
          {/* Region B — Hero Information (Upper ~15–22% of usable viewport, balanced left Clock/Greeting + right Weather/Actions) */}
          <section
            aria-label="Hero Workspace"
            className="w-full flex flex-col"
            style={{ gap: 'var(--ts-hero-search-gap)' }}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              {/* Left Editorial Anchor: Signature Clock + Date + Personalized Greeting (localized soft scrim only if wallpaper is chaotic) */}
              <div
                className="inline-flex flex-col items-start gap-1.5 px-4 py-2.5 -ml-4 rounded-[24px] transition-colors duration-200 overflow-visible"
                style={{
                  backgroundColor: 'var(--ts-hero-scrim)',
                  backdropFilter: 'blur(var(--ts-hero-scrim-blur))',
                }}
              >
                <DigitalClock clock={activeSpace.clock} align="left" />
                <GreetingBanner align="left" />
              </div>

              {/* Right Floating Atmospheric Glance Cluster (Weather + Quick Action Strip aligned with Hero) */}
              <div className="flex flex-wrap md:flex-col items-start md:items-end gap-3">
                <button
                  type="button"
                  onClick={() => setCapsulePanelReq('weather')}
                  className="inline-flex items-center gap-3.5 px-5 py-3.5 rounded-[22px] border backdrop-blur-md transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer text-left min-w-[228px]"
                  style={{
                    backgroundColor: 'var(--ts-surface-primary)',
                    borderColor: 'var(--ts-border)',
                    boxShadow: 'var(--ts-surface-highlight), var(--ts-shadow-soft)',
                    color: 'var(--ts-fg-primary)',
                  }}
                  data-testid="immersive-weather-chip"
                >
                  {weather.locationConfigured && weather.current ? (
                    <>
                      <WeatherIllustration
                        code={weather.current.weatherCode}
                        className="w-10 h-10 shrink-0"
                      />
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-semibold font-ts-space-grotesk tabular-nums leading-none">
                            {formatTemperature(weather.current.tempC, weather.unit)}°
                          </span>
                          <span
                            className="text-sm font-medium leading-[1.35]"
                            style={{ color: 'var(--ts-fg-secondary)' }}
                          >
                            {weather.city}
                          </span>
                        </div>
                        <div
                          className="text-xs mt-1 leading-[1.35]"
                          style={{ color: 'var(--ts-fg-muted)' }}
                        >
                          {getWeatherConditionLabel(weather.current.weatherCode)}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <span
                        className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--ts-accent-soft)',
                          color: 'var(--ts-accent)',
                        }}
                      >
                        <MapPin className="w-5 h-5" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold leading-[1.35]">Set your location</div>
                        <div className="text-xs mt-0.5 leading-[1.35]" style={{ color: 'var(--ts-fg-muted)' }}>
                          Local weather &amp; forecast
                        </div>
                      </div>
                    </>
                  )}
                </button>

                {/* Tactile Quick-Action Strip */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCapsulePanelReq('tasks')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border backdrop-blur-md text-[13px] font-medium leading-[1.35] ts-interactive cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ts-surface-primary)',
                      borderColor: 'var(--ts-border)',
                      boxShadow: 'var(--ts-surface-highlight)',
                    }}
                  >
                    <CheckSquare className="w-4 h-4" style={{ color: 'var(--ts-primary)' }} />
                    <span>{openTaskCount > 0 ? `${openTaskCount} open` : 'Tasks'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCapsulePanelReq('notes')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border backdrop-blur-md text-[13px] font-medium leading-[1.35] ts-interactive cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ts-surface-primary)',
                      borderColor: 'var(--ts-border)',
                      boxShadow: 'var(--ts-surface-highlight)',
                    }}
                  >
                    <FileText className="w-4 h-4" style={{ color: 'var(--ts-fg-icon)' }} />
                    <span>Notes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCapsulePanelReq('timer')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border backdrop-blur-md text-[13px] font-medium leading-[1.35] ts-interactive cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ts-surface-primary)',
                      borderColor: 'var(--ts-border)',
                      boxShadow: 'var(--ts-surface-highlight)',
                    }}
                  >
                    <Timer className="w-4 h-4" style={{ color: 'var(--ts-accent)' }} />
                    <span>{focusTimer.status === 'running' ? 'Focusing' : 'Focus'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExperienceMode('productivity')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border backdrop-blur-md text-[13px] font-medium leading-[1.35] ts-interactive cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ts-surface-primary)',
                      borderColor: 'var(--ts-border)',
                      boxShadow: 'var(--ts-surface-highlight)',
                    }}
                  >
                    <LayoutGrid className="w-4 h-4" />
                    <span>Workspace</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Region C — Prominent Search Bar connected cleanly beneath Hero */}
            <div className="w-full">
              <SmartSearchBar />
            </div>
          </section>

          {/* Uninterrupted Open Wallpaper Showcase Area */}
          <div className="flex-1 min-h-[clamp(16px,5dvh,120px)]" aria-hidden="true" />

          {/* Region D — Signature Floating Application Dock */}
          <div className="w-full pt-2">
            <QuickAppsBar />
          </div>
        </main>
      )}

      {/* B. PRODUCTIVITY BENTO WORKSPACE MODE */}
      {activeNav === 'home' && experienceMode === 'productivity' && (
        <main
          className={`mx-auto w-full ${widthClass} pt-16 sm:pt-20 pb-14 space-y-6`}
          style={{ paddingInline: 'var(--ts-page-gutter)' }}
          data-testid="productivity-home"
        >
          {/* Compact Editorial Header + Search Row */}
          <section
            aria-label="Workspace Header"
            className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div
              className="inline-flex flex-col items-start gap-1 px-4 py-2.5 -ml-4 rounded-3xl overflow-visible"
              style={{
                backgroundColor: 'var(--ts-hero-scrim)',
                backdropFilter: 'blur(var(--ts-hero-scrim-blur))',
              }}
            >
              <DigitalClock clock={{ ...activeSpace.clock, size: 'md' }} align="left" />
              <GreetingBanner align="left" />
            </div>

            <div className="flex-1 max-w-2xl w-full flex items-center gap-2.5">
              <div className="flex-1">
                <SmartSearchBar />
              </div>
              <button
                type="button"
                onClick={() => enterEditMode()}
                aria-label="Open Customization Studio"
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl border backdrop-blur-md text-[13px] font-semibold ts-interactive shrink-0 cursor-pointer"
                style={{
                  backgroundColor: 'var(--ts-surface-primary)',
                  borderColor: 'var(--ts-border)',
                }}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span className="hidden sm:inline">Edit Grid</span>
              </button>
            </div>
          </section>

          <QuickAppsBar />

          <WidgetGrid />
        </main>
      )}

      {/* Dedicated Sub-Views */}
      {activeNav === 'bookmarks' && (
        <main
          className={`mx-auto w-full ${widthClass} pt-16 sm:pt-20 pb-6`}
          style={{ paddingInline: 'var(--ts-page-gutter)' }}
        >
          <Suspense fallback={null}>
            <BookmarksView />
          </Suspense>
        </main>
      )}

      {activeNav === 'tasks' && (
        <main
          className={`mx-auto w-full ${widthClass} pt-6 pb-16`}
          style={{ paddingInline: 'var(--ts-page-gutter)' }}
        >
          <section
            className="w-full max-w-3xl mx-auto p-6 rounded-3xl border backdrop-blur-md"
            style={{
              backgroundColor: 'var(--ts-surface-primary)',
              borderColor: 'var(--ts-border)',
              boxShadow: 'var(--ts-shadow-soft)',
            }}
          >
            <h2 className="text-lg font-semibold font-ts-jakarta leading-[1.4] pb-0.5 mb-4 flex items-center gap-2">
              <SpaceIcon iconId={activeSpace.emoji} className="w-4 h-4" />
              <span>{activeSpace.name} Tasks</span>
            </h2>
            <Suspense fallback={null}>
              <TodoWidget expanded />
            </Suspense>
          </section>
        </main>
      )}

      {activeNav === 'notes' && (
        <main
          className={`mx-auto w-full ${widthClass} pt-6 pb-16`}
          style={{ paddingInline: 'var(--ts-page-gutter)' }}
        >
          <section
            className="w-full max-w-4xl mx-auto p-6 rounded-3xl border backdrop-blur-md"
            style={{
              backgroundColor: 'var(--ts-surface-primary)',
              borderColor: 'var(--ts-border)',
              boxShadow: 'var(--ts-shadow-soft)',
            }}
          >
            <h2 className="text-lg font-semibold font-ts-jakarta leading-[1.4] pb-0.5 mb-4 flex items-center gap-2">
              <SpaceIcon iconId={activeSpace.emoji} className="w-4 h-4" />
              <span>{activeSpace.name} Notes</span>
            </h2>
            <Suspense fallback={null}>
              <NotesWidget expanded />
            </Suspense>
          </section>
        </main>
      )}

      {activeNav === 'apps' && (
        <main
          className={`mx-auto w-full ${widthClass} pt-6 pb-16`}
          style={{ paddingInline: 'var(--ts-page-gutter)' }}
        >
          <section
            className="w-full max-w-5xl mx-auto p-6 rounded-3xl border backdrop-blur-md space-y-4"
            style={{
              backgroundColor: 'var(--ts-surface-primary)',
              borderColor: 'var(--ts-border)',
              boxShadow: 'var(--ts-shadow-soft)',
            }}
          >
            <h2 className="text-lg font-semibold font-ts-jakarta leading-[1.4] pb-0.5">
              Application Launcher
            </h2>
            <QuickAppsBar expanded />
          </section>
        </main>
      )}

      {activeNav === 'spaces' && (
        <main
          className={`mx-auto w-full ${widthClass} pt-6 pb-16`}
          style={{ paddingInline: 'var(--ts-page-gutter)' }}
        >
          <Suspense fallback={null}>
            <SpacesView />
          </Suspense>
        </main>
      )}

      {/* Overlays */}
      <CommandPalette />
      <OnboardingModal />
      <ToastStack />

      {editMode && (
        <Suspense fallback={null}>
          <CustomizationStudio />
        </Suspense>
      )}

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal />
        </Suspense>
      )}
    </div>
  );
};
