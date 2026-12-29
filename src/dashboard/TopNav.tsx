import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Bookmark,
  CheckSquare,
  FileText,
  LayoutGrid,
  Layers,
  Palette,
  SlidersHorizontal,
  Settings,
  Sun,
  Moon,
  Wand2,
  Search,
  ChevronDown,
} from 'lucide-react';
import type { AdaptiveAppearanceMode, NavSection } from '@/types';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { BUILTIN_THEMES } from '@/themes/presets';
import { Tooltip } from '@/components/Tooltip';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'notes', label: 'Notes', icon: FileText },
  { id: 'apps', label: 'Apps', icon: LayoutGrid },
  { id: 'spaces', label: 'Spaces', icon: Layers },
];

export const TopNav: React.FC = () => {
  const activeNav = useTabscapeStore((s) => s.activeNav);
  const setActiveNav = useTabscapeStore((s) => s.setActiveNav);
  const editMode = useTabscapeStore((s) => s.editMode);
  const enterEditMode = useTabscapeStore((s) => s.enterEditMode);
  const openSettings = useTabscapeStore((s) => s.openSettings);
  const setCommandPaletteOpen = useTabscapeStore((s) => s.setCommandPaletteOpen);
  const applyTheme = useTabscapeStore((s) => s.applyTheme);
  const updateAppearance = useTabscapeStore((s) => s.updateAppearance);
  const greeting = useTabscapeStore((s) => s.greeting);
  const spaces = useTabscapeStore((s) => s.spaces);
  const setActiveSpace = useTabscapeStore((s) => s.setActiveSpace);
  const activeSpace = useActiveSpace();

  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [spaceMenuOpen, setSpaceMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!themeMenuOpen && !spaceMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
        setSpaceMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setThemeMenuOpen(false);
        setSpaceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [themeMenuOpen, spaceMenuOpen]);

  const navPos = activeSpace.appearance.navPosition;
  const apMode: AdaptiveAppearanceMode = activeSpace.appearance.appearanceMode ?? 'auto';

  const containerClass =
    navPos === 'bottom'
      ? 'fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(96vw,1120px)]'
      : navPos === 'left'
      ? 'fixed left-3 top-1/2 -translate-y-1/2 z-40 flex-col'
      : 'sticky top-4 z-40 w-full max-w-[1160px] mx-auto px-4';

  if (navPos === 'left') {
    return (
      <nav aria-label="Primary navigation" className={containerClass}>
        <div
          className="flex flex-col items-center gap-1 p-1.5 rounded-full border backdrop-blur-md"
          style={{
            backgroundColor: 'var(--ts-nav-surface)',
            borderColor: 'var(--ts-border)',
            boxShadow: 'var(--ts-shadow-soft)',
          }}
        >
          <Tooltip content="Tabscape Home" side="top">
            <button
              type="button"
              onClick={() => setActiveNav('home')}
              aria-label="Tabscape Home"
              className="w-9 h-9 rounded-full flex items-center justify-center mb-0.5 ts-interactive cursor-pointer"
            >
              <img src="/icons/icon-32.png" alt="Tabscape" className="w-6 h-6 rounded-lg" />
            </button>
          </Tooltip>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeNav === id;
            return (
              <Tooltip key={id} content={label} side="top">
                <button
                  type="button"
                  onClick={() => setActiveNav(id)}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                    active ? '' : 'ts-interactive'
                  }`}
                  style={
                    active
                      ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                      : undefined
                  }
                >
                  <Icon className="w-4 h-4" />
                </button>
              </Tooltip>
            );
          })}
          <div className="w-5 h-px my-1" style={{ backgroundColor: 'var(--ts-divider)' }} />
          <Tooltip content="Edit layout" side="top">
            <button
              type="button"
              onClick={() => enterEditMode()}
              aria-label="Customize dashboard"
              className="w-9 h-9 rounded-full flex items-center justify-center ts-interactive cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </Tooltip>
          <Tooltip content="Customize & Settings" side="top">
            <button
              type="button"
              onClick={() => openSettings('background')}
              aria-label="Open settings"
              className="w-9 h-9 rounded-full flex items-center justify-center ts-interactive cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      </nav>
    );
  }

  return (
    <header className={containerClass} ref={menuRef}>
      <nav
        aria-label="Primary navigation"
        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-full border backdrop-blur-md transition-colors duration-150"
        style={{
          backgroundColor: 'var(--ts-nav-surface)',
          borderColor: 'var(--ts-border)',
          boxShadow: 'var(--ts-shadow-soft)',
        }}
      >
        {/* Brand + Active Space pill */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveNav('home')}
            className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full ts-interactive cursor-pointer"
            aria-label="Tabscape Home"
          >
            <img src="/icons/icon-32.png" alt="" className="w-6 h-6 rounded-lg" />
            <span
              className="font-semibold text-[13.5px] tracking-tight hidden sm:inline font-ts-outfit"
              style={{ color: 'var(--ts-fg-primary)' }}
            >
              Tabscape
            </span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setSpaceMenuOpen((v) => !v);
                setThemeMenuOpen(false);
              }}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ts-interactive cursor-pointer"
              style={{
                borderColor: 'var(--ts-border)',
                color: 'var(--ts-fg-secondary)',
              }}
              aria-label="Switch dashboard space"
              aria-expanded={spaceMenuOpen}
            >
              <span className="text-[13px] leading-none">{activeSpace.emoji}</span>
              <span>{activeSpace.name}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {spaceMenuOpen && (
              <div
                className="absolute left-0 mt-2 w-56 rounded-2xl border p-1.5 z-50"
                style={{
                  backgroundColor: 'var(--ts-surface-elevated)',
                  borderColor: 'var(--ts-border)',
                  boxShadow: 'var(--ts-shadow-elevated)',
                }}
              >
                <div
                  className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--ts-fg-muted)' }}
                >
                  Spaces · Alt+1–6
                </div>
                {spaces.map((sp, i) => {
                  const isCurrent = sp.id === activeSpace.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        setActiveSpace(sp.id);
                        setSpaceMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium ts-menu-item cursor-pointer"
                      style={
                        isCurrent
                          ? { backgroundColor: 'var(--ts-accent-soft)', fontWeight: 600 }
                          : undefined
                      }
                    >
                      <span className="flex items-center gap-2">
                        <span>{sp.emoji}</span>
                        <span>{sp.name}</span>
                      </span>
                      <span className="text-[10px]" style={{ color: 'var(--ts-fg-muted)' }}>
                        Alt+{i + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Center Navigation Pills */}
        <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveNav(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                  active ? '' : 'ts-interactive'
                }`}
                style={
                  active
                    ? {
                        backgroundColor: 'var(--ts-primary)',
                        color: 'var(--ts-primary-fg)',
                        fontWeight: 600,
                      }
                    : { color: 'var(--ts-fg-secondary)' }
                }
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-0.5 shrink-0">
          <Tooltip content="Command Palette (Ctrl+K)">
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open Command Palette"
              className="p-2 rounded-full ts-interactive cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          </Tooltip>

          {/* Theme & Adaptive Appearance Quick Switcher */}
          <div className="relative">
            <Tooltip content="Appearance & Themes">
              <button
                type="button"
                onClick={() => {
                  setThemeMenuOpen((v) => !v);
                  setSpaceMenuOpen(false);
                }}
                aria-label="Switch Theme"
                aria-expanded={themeMenuOpen}
                className="p-2 rounded-full ts-interactive cursor-pointer"
              >
                <Palette className="w-4 h-4" />
              </button>
            </Tooltip>

            {themeMenuOpen && (
              <div
                className="absolute right-0 mt-2 w-72 rounded-2xl border p-3 z-50 space-y-3"
                style={{
                  backgroundColor: 'var(--ts-surface-elevated)',
                  borderColor: 'var(--ts-border)',
                  boxShadow: 'var(--ts-shadow-elevated)',
                }}
              >
                {/* Auto / Light / Dark Segmented Control */}
                <div>
                  <div
                    className="text-[11px] font-semibold mb-1.5"
                    style={{ color: 'var(--ts-fg-muted)' }}
                  >
                    Adaptive Appearance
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
                        ['auto', 'Auto', Wand2],
                        ['light', 'Light', Sun],
                        ['dark', 'Dark', Moon],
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
                              ...(mode !== 'auto' ? { colorScheme: mode } : {}),
                            })
                          }
                          className="flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--ts-primary)',
                                  color: 'var(--ts-primary-fg)',
                                }
                              : { color: 'var(--ts-fg-secondary)' }
                          }
                        >
                          <Icon className="w-3 h-3" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Curated Themes */}
                <div>
                  <div
                    className="text-[11px] font-semibold mb-1.5"
                    style={{ color: 'var(--ts-fg-muted)' }}
                  >
                    Themes
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                    {BUILTIN_THEMES.map((t) => {
                      const selected = activeSpace.appearance.themeId === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            applyTheme(t.id);
                            setThemeMenuOpen(false);
                          }}
                          className="flex flex-col gap-1.5 p-2 rounded-xl border text-left ts-menu-item cursor-pointer"
                          style={{
                            borderColor: selected ? 'var(--ts-primary)' : 'var(--ts-border)',
                            backgroundColor: selected ? 'var(--ts-accent-soft)' : 'transparent',
                          }}
                        >
                          <div className="flex gap-1">
                            {t.swatches.map((hex, i) => (
                              <span
                                key={i}
                                className="w-3 h-3 rounded-full border border-black/15"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] font-semibold truncate">{t.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Edit Layout */}
          <Tooltip content="Edit widgets & layout">
            <button
              type="button"
              onClick={() => enterEditMode()}
              aria-label="Open Customization Studio"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors duration-150 cursor-pointer"
              style={{
                backgroundColor: editMode ? 'var(--ts-accent)' : 'var(--ts-accent-soft)',
                color: editMode ? 'var(--ts-accent-fg)' : 'var(--ts-accent)',
              }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Customize</span>
            </button>
          </Tooltip>

          {/* Settings */}
          <Tooltip content="Settings & Wallpapers">
            <button
              type="button"
              onClick={() => openSettings('background')}
              aria-label="Open Settings"
              className="p-2 rounded-full ts-interactive cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </Tooltip>

          {/* Profile Avatar */}
          <Tooltip content={`Profile · ${greeting.userName}`}>
            <button
              type="button"
              onClick={() => openSettings('settings')}
              aria-label="User profile settings"
              className="w-7 h-7 ml-0.5 rounded-full flex items-center justify-center text-xs font-semibold overflow-hidden border transition-transform duration-150 hover:scale-105 cursor-pointer"
              style={{
                borderColor: 'var(--ts-border)',
                backgroundColor: 'var(--ts-primary)',
                color: 'var(--ts-primary-fg)',
              }}
            >
              {greeting.avatarDataUrl ? (
                <img
                  src={greeting.avatarDataUrl}
                  alt={greeting.userName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{greeting.avatarEmoji || greeting.userName.slice(0, 1).toUpperCase()}</span>
              )}
            </button>
          </Tooltip>
        </div>
      </nav>
    </header>
  );
};
