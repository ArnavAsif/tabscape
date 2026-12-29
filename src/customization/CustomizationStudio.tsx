import React, { useState } from 'react';
import {
  Undo2,
  Redo2,
  Check,
  X,
  RotateCcw,
  SlidersHorizontal,
  Palette,
  Layout,
  Type,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react';
import type { AppearanceSettings } from '@/types';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';

const CURATED_PALETTES: Array<{ name: string; primary: string; accent: string }> = [
  { name: 'Color Splash', primary: '#FF6B6B', accent: '#7C5CFA' },
  { name: 'Sunset Pop', primary: '#F97316', accent: '#EC4899' },
  { name: 'Ocean Breeze', primary: '#0EA5E9', accent: '#6366F1' },
  { name: 'Botanical', primary: '#2D6A4F', accent: '#52B788' },
  { name: 'Editorial', primary: '#C25E3E', accent: '#2F5D50' },
  { name: 'Cyber Mint', primary: '#22D3EE', accent: '#4ADE80' },
];

export const CustomizationStudio: React.FC = () => {
  const editMode = useTabscapeStore((s) => s.editMode);
  const undoCount = useTabscapeStore((s) => s.editUndoStack.length);
  const redoCount = useTabscapeStore((s) => s.editRedoStack.length);
  const saveEditMode = useTabscapeStore((s) => s.saveEditMode);
  const cancelEditMode = useTabscapeStore((s) => s.cancelEditMode);
  const undoEdit = useTabscapeStore((s) => s.undoEdit);
  const redoEdit = useTabscapeStore((s) => s.redoEdit);
  const resetWidgetPositions = useTabscapeStore((s) => s.resetWidgetPositions);
  const updateAppearance = useTabscapeStore((s) => s.updateAppearance);
  const openSettings = useTabscapeStore((s) => s.openSettings);
  const activeSpace = useActiveSpace();

  const [drawerOpen, setDrawerOpen] = useState(true);
  const [tab, setTab] = useState<'colors' | 'cards' | 'layout' | 'type'>('colors');

  if (!editMode) return null;

  const ap = activeSpace.appearance;

  return (
    <>
      {/* Top Floating Edit Mode Bar */}
      <div
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex flex-wrap items-center justify-center gap-2 px-4 py-2.5 rounded-full border shadow-2xl backdrop-blur-md"
        style={{
          backgroundColor: 'var(--ts-surface-solid)',
          borderColor: ap.accentColor,
        }}
        data-testid="edit-mode-toolbar"
      >
        <span className="text-xs font-extrabold px-2 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" style={{ color: ap.accentColor }} />
          Studio Edit Mode
        </span>

        <button
          type="button"
          onClick={undoEdit}
          disabled={undoCount === 0}
          title="Undo"
          aria-label="Undo edit"
          className="p-2 rounded-full border disabled:opacity-35 hover:bg-black/5 cursor-pointer"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={redoEdit}
          disabled={redoCount === 0}
          title="Redo"
          aria-label="Redo edit"
          className="p-2 rounded-full border disabled:opacity-35 hover:bg-black/5 cursor-pointer"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={resetWidgetPositions}
          title="Reset widget grid"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border hover:bg-black/5 cursor-pointer"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Grid
        </button>

        <button
          type="button"
          onClick={() => openSettings('wallpapers')}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border hover:bg-black/5 cursor-pointer"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <ImageIcon className="w-3.5 h-3.5" /> Background
        </button>

        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
          style={{
            borderColor: 'var(--ts-border)',
            backgroundColor: drawerOpen ? `${ap.accentColor}20` : 'transparent',
          }}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" /> Controls
        </button>

        <button
          type="button"
          onClick={cancelEditMode}
          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold border hover:bg-rose-500 hover:text-white cursor-pointer"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <X className="w-3.5 h-3.5" /> Cancel
        </button>

        <button
          type="button"
          onClick={saveEditMode}
          className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full text-xs font-bold text-white cursor-pointer"
          style={{ backgroundColor: '#10B981' }}
        >
          <Check className="w-3.5 h-3.5" /> Save
        </button>
      </div>

      {/* Slide-over Appearance Drawer */}
      {drawerOpen && (
        <aside
          aria-label="Visual Appearance Controls"
          className="fixed right-4 top-20 bottom-24 w-80 z-40 rounded-3xl border shadow-2xl flex flex-col overflow-hidden"
          style={{
            backgroundColor: 'var(--ts-surface-solid)',
            borderColor: 'var(--ts-border)',
          }}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--ts-border)' }}>
            <span className="text-xs font-extrabold uppercase tracking-wider">Appearance Studio</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Hide appearance controls"
              className="p-1 rounded-full hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Sub-tabs */}
          <div className="grid grid-cols-4 gap-1 p-2 border-b text-[11px] font-bold" style={{ borderColor: 'var(--ts-border)' }}>
            {(
              [
                ['colors', 'Colors', Palette],
                ['cards', 'Cards', SlidersHorizontal],
                ['layout', 'Layout', Layout],
                ['type', 'Type', Type],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className="flex flex-col items-center gap-1 py-1.5 rounded-xl transition cursor-pointer"
                style={
                  tab === id
                    ? { backgroundColor: `${ap.accentColor}20`, color: ap.accentColor }
                    : { opacity: 0.65 }
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="p-4 overflow-y-auto space-y-4 text-xs">
            {tab === 'colors' && (
              <>
                <div className="space-y-2">
                  <div className="font-bold opacity-75">Predefined Palettes</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CURATED_PALETTES.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() =>
                          updateAppearance({ primaryColor: p.primary, accentColor: p.accent })
                        }
                        className="flex items-center gap-2 p-2 rounded-xl border text-left hover:scale-[1.01] cursor-pointer"
                        style={{ borderColor: 'var(--ts-border)' }}
                      >
                        <span className="flex -space-x-1">
                          <span className="w-4 h-4 rounded-full" style={{ backgroundColor: p.primary }} />
                          <span className="w-4 h-4 rounded-full" style={{ backgroundColor: p.accent }} />
                        </span>
                        <span className="font-semibold truncate">{p.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="flex flex-col gap-1 font-semibold">
                    Primary
                    <input
                      type="color"
                      value={ap.primaryColor}
                      onChange={(e) => updateAppearance({ primaryColor: e.target.value })}
                      className="w-full h-9 rounded-xl cursor-pointer border-0"
                    />
                  </label>
                  <label className="flex flex-col gap-1 font-semibold">
                    Accent
                    <input
                      type="color"
                      value={ap.accentColor}
                      onChange={(e) => updateAppearance({ accentColor: e.target.value })}
                      className="w-full h-9 rounded-xl cursor-pointer border-0"
                    />
                  </label>
                  <label className="flex flex-col gap-1 font-semibold">
                    Card BG
                    <input
                      type="color"
                      value={ap.widgetBg}
                      onChange={(e) => updateAppearance({ widgetBg: e.target.value })}
                      className="w-full h-9 rounded-xl cursor-pointer border-0"
                    />
                  </label>
                </div>

                <label className="block font-semibold">
                  Appearance Mode
                  <select
                    value={ap.appearanceMode ?? 'dark'}
                    onChange={(e) => {
                      const nextMode = e.target.value as 'dark' | 'auto' | 'light';
                      updateAppearance({
                        appearanceMode: nextMode,
                        colorScheme: nextMode === 'light' ? 'light' : 'dark',
                      });
                    }}
                    className="mt-1 w-full px-3 py-2 rounded-xl border bg-transparent"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    <option value="dark">Dark Mode</option>
                    <option value="auto">Auto (Dark-First Adaptive)</option>
                    <option value="light">Light Mode</option>
                  </select>
                </label>
              </>
            )}

            {tab === 'cards' && (
              <>
                <label className="block font-semibold">
                  Card Opacity ({Math.round(ap.widgetOpacity * 100)}%)
                  <input
                    type="range"
                    min="0.5"
                    max="1"
                    step="0.02"
                    value={ap.widgetOpacity}
                    onChange={(e) => updateAppearance({ widgetOpacity: Number(e.target.value) })}
                    className="w-full mt-1"
                  />
                </label>

                <label className="block font-semibold">
                  Border Radius ({ap.widgetRadius}px)
                  <input
                    type="range"
                    min="8"
                    max="32"
                    step="2"
                    value={ap.widgetRadius}
                    onChange={(e) => updateAppearance({ widgetRadius: Number(e.target.value) })}
                    className="w-full mt-1"
                  />
                </label>

                <label className="block font-semibold">
                  Glass Blur ({ap.glassBlur}px)
                  <input
                    type="range"
                    min="0"
                    max="20"
                    step="2"
                    value={ap.glassBlur}
                    onChange={(e) => updateAppearance({ glassBlur: Number(e.target.value) })}
                    className="w-full mt-1"
                  />
                </label>

                <label className="block font-semibold">
                  Card Shadow
                  <select
                    value={ap.widgetShadow}
                    onChange={(e) =>
                      updateAppearance({
                        widgetShadow: e.target.value as AppearanceSettings['widgetShadow'],
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border bg-transparent"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    <option value="none">None</option>
                    <option value="soft">Soft</option>
                    <option value="elevated">Elevated</option>
                    <option value="crisp">Crisp</option>
                  </select>
                </label>

                <label className="flex items-center justify-between font-semibold cursor-pointer">
                  <span>Show Card Borders</span>
                  <input
                    type="checkbox"
                    checked={ap.widgetBorder}
                    onChange={(e) => updateAppearance({ widgetBorder: e.target.checked })}
                  />
                </label>

                <label className="flex items-center justify-between font-semibold cursor-pointer">
                  <span>Card Hover Elevation</span>
                  <input
                    type="checkbox"
                    checked={ap.hoverEffects}
                    onChange={(e) => updateAppearance({ hoverEffects: e.target.checked })}
                  />
                </label>

                <label className="flex items-center justify-between font-semibold cursor-pointer">
                  <span>Dock Icon Magnification</span>
                  <input
                    type="checkbox"
                    checked={ap.dockMagnification}
                    onChange={(e) => updateAppearance({ dockMagnification: e.target.checked })}
                  />
                </label>
              </>
            )}

            {tab === 'layout' && (
              <>
                <label className="block font-semibold">
                  Navigation Position
                  <select
                    value={ap.navPosition}
                    onChange={(e) =>
                      updateAppearance({
                        navPosition: e.target.value as AppearanceSettings['navPosition'],
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border bg-transparent"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    <option value="top">Floating Top</option>
                    <option value="bottom">Floating Bottom</option>
                    <option value="left">Compact Left Rail</option>
                  </select>
                </label>

                <label className="block font-semibold">
                  Clock Alignment
                  <select
                    value={ap.clockPosition}
                    onChange={(e) =>
                      updateAppearance({
                        clockPosition: e.target.value as AppearanceSettings['clockPosition'],
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border bg-transparent"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    <option value="center">Centered</option>
                    <option value="left">Left Aligned</option>
                    <option value="right">Right Aligned</option>
                  </select>
                </label>

                <label className="block font-semibold">
                  Search Bar Position
                  <select
                    value={ap.searchPosition}
                    onChange={(e) =>
                      updateAppearance({
                        searchPosition: e.target.value as AppearanceSettings['searchPosition'],
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border bg-transparent"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    <option value="below-clock">Below Clock</option>
                    <option value="above-clock">Above Clock</option>
                    <option value="top-compact">Compact Top</option>
                  </select>
                </label>

                <label className="block font-semibold">
                  Content Width
                  <select
                    value={ap.contentAlignment}
                    onChange={(e) =>
                      updateAppearance({
                        contentAlignment: e.target.value as AppearanceSettings['contentAlignment'],
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border bg-transparent"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    <option value="center">Focused (1160px)</option>
                    <option value="wide">Wide (1380px)</option>
                    <option value="full">Full Width</option>
                  </select>
                </label>

                <label className="block font-semibold">
                  Widget Gap ({ap.widgetGap}px)
                  <input
                    type="range"
                    min="12"
                    max="28"
                    step="2"
                    value={ap.widgetGap}
                    onChange={(e) => updateAppearance({ widgetGap: Number(e.target.value) })}
                    className="w-full mt-1"
                  />
                </label>
              </>
            )}

            {tab === 'type' && (
              <>
                <label className="block font-semibold">
                  Typography Family
                  <select
                    value={ap.fontFamily}
                    onChange={(e) =>
                      updateAppearance({
                        fontFamily: e.target.value as AppearanceSettings['fontFamily'],
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border bg-transparent"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    <option value="dm-sans">DM Sans</option>
                    <option value="space-grotesk">Space Grotesk</option>
                    <option value="jakarta">Plus Jakarta Sans</option>
                    <option value="outfit">Outfit Geometric</option>
                    <option value="fraunces">Fraunces Editorial</option>
                    <option value="mono">JetBrains Mono</option>
                  </select>
                </label>

                <label className="block font-semibold">
                  Text Scale ({Math.round(ap.fontSizeScale * 100)}%)
                  <input
                    type="range"
                    min="0.85"
                    max="1.25"
                    step="0.05"
                    value={ap.fontSizeScale}
                    onChange={(e) => updateAppearance({ fontSizeScale: Number(e.target.value) })}
                    className="w-full mt-1"
                  />
                </label>

                <label className="block font-semibold">
                  App Icon Shape
                  <select
                    value={ap.iconStyle}
                    onChange={(e) =>
                      updateAppearance({
                        iconStyle: e.target.value as AppearanceSettings['iconStyle'],
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border bg-transparent"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    <option value="squircle">Squircle</option>
                    <option value="rounded">Rounded Square</option>
                    <option value="circle">Circle</option>
                    <option value="minimal">Minimal</option>
                  </select>
                </label>

                <label className="block font-semibold">
                  App Icon Size
                  <select
                    value={ap.iconSize}
                    onChange={(e) =>
                      updateAppearance({
                        iconSize: e.target.value as AppearanceSettings['iconSize'],
                      })
                    }
                    className="mt-1 w-full px-3 py-2 rounded-xl border bg-transparent"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    <option value="sm">Small</option>
                    <option value="md">Medium</option>
                    <option value="lg">Large</option>
                  </select>
                </label>
              </>
            )}
          </div>
        </aside>
      )}
    </>
  );
};

export default CustomizationStudio;
