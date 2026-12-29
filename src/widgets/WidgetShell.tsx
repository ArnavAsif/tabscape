import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  GripVertical,
  Copy,
  Trash2,
  Maximize2,
  Minimize2,
  Palette,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import type { WidgetInstance, WidgetType } from '@/types';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { Tooltip } from '@/components/Tooltip';

/** Role-aware default 12-column Bento spans so every widget has natural visual importance */
const DEFAULT_BENTO_SPAN: Record<WidgetType, string> = {
  weather: 'md:col-span-3 xl:col-span-4',
  todo: 'md:col-span-6 xl:col-span-5',
  'focus-timer': 'md:col-span-3 xl:col-span-3',
  notes: 'md:col-span-6 xl:col-span-5',
  calendar: 'md:col-span-3 xl:col-span-4',
  music: 'md:col-span-3 xl:col-span-3',
  'daily-goals': 'md:col-span-3 xl:col-span-4',
  habits: 'md:col-span-3 xl:col-span-4',
  quote: 'md:col-span-3 xl:col-span-4',
  calculator: 'md:col-span-3 xl:col-span-3',
  'world-clock': 'md:col-span-3 xl:col-span-4',
  countdown: 'md:col-span-3 xl:col-span-4',
  scratchpad: 'md:col-span-3 xl:col-span-5',
  'daily-progress': 'md:col-span-3 xl:col-span-4',
  'custom-text': 'md:col-span-3 xl:col-span-4',
  'custom-image': 'md:col-span-3 xl:col-span-4',
  'recent-sites': 'md:col-span-3 xl:col-span-4',
  'tab-overview': 'md:col-span-6 xl:col-span-5',
};

interface Props {
  widget: WidgetInstance;
  index: number;
  icon: React.ReactNode;
  children: React.ReactNode;
  onDragStart?: (id: string) => void;
  onDropOn?: (targetId: string) => void;
  onMoveBy?: (id: string, delta: -1 | 1) => void;
  headerRight?: React.ReactNode;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const WidgetShell: React.FC<Props> = ({
  widget,
  icon,
  children,
  onDragStart,
  onDropOn,
  onMoveBy,
  headerRight,
}) => {
  const editMode = useTabscapeStore((s) => s.editMode);
  const performanceMode = useTabscapeStore((s) => s.performanceMode);
  const updateWidget = useTabscapeStore((s) => s.updateWidget);
  const duplicateWidget = useTabscapeStore((s) => s.duplicateWidget);
  const removeWidget = useTabscapeStore((s) => s.removeWidget);
  const activeSpace = useActiveSpace();

  const [styleOpen, setStyleOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const ap = activeSpace.appearance;
  const opacity = widget.opacity ?? ap.widgetOpacity;
  const cardSurface = widget.cardBg
    ? hexToRgba(widget.cardBg, opacity)
    : 'var(--ts-widget-surface)';

  const shadowValue =
    ap.widgetShadow === 'none'
      ? 'none'
      : ap.widgetShadow === 'elevated'
      ? 'var(--ts-shadow-elevated)'
      : ap.widgetShadow === 'crisp'
      ? 'var(--ts-shadow-crisp)'
      : 'var(--ts-shadow-soft)';

  const blurPx = performanceMode === 'eco' ? 0 : Math.min(12, ap.glassBlur);

  const colSpanClass =
    widget.colSpan === 3
      ? 'md:col-span-6 xl:col-span-12'
      : widget.colSpan === 2
      ? 'md:col-span-6 xl:col-span-8'
      : DEFAULT_BENTO_SPAN[widget.type] ?? 'md:col-span-3 xl:col-span-4';

  const rowSpanClass = widget.rowSpan === 2 && !widget.collapsed ? 'row-span-2' : 'row-span-1';
  const accentTint = widget.accentColor || 'var(--ts-accent)';
  const hasAmbientHeaderTint =
    widget.type === 'weather' || widget.type === 'focus-timer' || widget.type === 'music';

  return (
    <article
      draggable={editMode}
      onDragStart={() => onDragStart?.(widget.id)}
      onDragOver={(e) => {
        if (!editMode) return;
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        if (!editMode) return;
        e.preventDefault();
        setDragOver(false);
        onDropOn?.(widget.id);
      }}
      className={`group/widget ts-card relative flex flex-col overflow-hidden ${colSpanClass} ${rowSpanClass}`}
      style={{
        backgroundColor: cardSurface,
        backgroundImage: hasAmbientHeaderTint
          ? `radial-gradient(120% 90% at 0% 0%, color-mix(in srgb, ${accentTint} 11%, transparent) 0%, transparent 58%)`
          : undefined,
        borderRadius: `${ap.widgetRadius}px`,
        boxShadow: dragOver
          ? `0 0 0 2.5px var(--ts-accent), ${shadowValue}`
          : editMode
          ? `0 0 0 1.5px var(--ts-focus-ring), ${shadowValue}`
          : `var(--ts-surface-highlight), ${shadowValue}`,
        border: '1px solid var(--ts-border)',
        backdropFilter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
        color: 'var(--ts-fg-primary)',
      }}
      data-testid={`widget-${widget.type}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {editMode && (
            <span
              className="cursor-grab active:cursor-grabbing p-1 -ml-1 rounded-lg opacity-65 hover:opacity-100"
              aria-hidden="true"
            >
              <GripVertical className="w-4 h-4" />
            </span>
          )}
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: `color-mix(in srgb, ${accentTint} 15%, transparent)`,
              color: accentTint,
            }}
          >
            {icon}
          </span>
          <h3 className="text-[15px] font-semibold tracking-tight truncate leading-[1.45] pb-0.5 font-ts-jakarta">
            {widget.title}
          </h3>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {headerRight}

          {editMode && (
            <>
              <Tooltip content="Move left">
                <button
                  type="button"
                  onClick={() => onMoveBy?.(widget.id, -1)}
                  aria-label={`Move ${widget.title} left`}
                  className="p-1.5 rounded-full ts-interactive cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
              <Tooltip content="Move right">
                <button
                  type="button"
                  onClick={() => onMoveBy?.(widget.id, 1)}
                  aria-label={`Move ${widget.title} right`}
                  className="p-1.5 rounded-full ts-interactive cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
              <Tooltip content={`Resize width (${widget.colSpan} col)`}>
                <button
                  type="button"
                  onClick={() =>
                    updateWidget(widget.id, {
                      colSpan: widget.colSpan === 1 ? 2 : widget.colSpan === 2 ? 3 : 1,
                    })
                  }
                  aria-label={`Resize ${widget.title}`}
                  className="p-1.5 rounded-full ts-interactive cursor-pointer"
                >
                  {widget.colSpan > 1 ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </Tooltip>
              <Tooltip content="Card tint">
                <button
                  type="button"
                  onClick={() => setStyleOpen((v) => !v)}
                  aria-label={`Style ${widget.title}`}
                  className="p-1.5 rounded-full ts-interactive cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
              <Tooltip content="Duplicate">
                <button
                  type="button"
                  onClick={() => duplicateWidget(widget.id)}
                  aria-label={`Duplicate ${widget.title}`}
                  className="p-1.5 rounded-full ts-interactive cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
              <Tooltip content="Hide widget">
                <button
                  type="button"
                  onClick={() => removeWidget(widget.id)}
                  aria-label={`Remove ${widget.title}`}
                  className="p-1.5 rounded-full text-rose-500 hover:bg-rose-500/15 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </Tooltip>
            </>
          )}

          <Tooltip content={widget.collapsed ? 'Expand' : 'Collapse'}>
            <button
              type="button"
              onClick={() => updateWidget(widget.id, { collapsed: !widget.collapsed })}
              aria-label={widget.collapsed ? `Expand ${widget.title}` : `Collapse ${widget.title}`}
              className={`p-1.5 rounded-full ts-interactive cursor-pointer transition-opacity ${
                widget.collapsed || editMode
                  ? 'opacity-90'
                  : 'opacity-45 group-hover/widget:opacity-100 focus-visible:opacity-100'
              }`}
            >
              {widget.collapsed ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Individual Widget Appearance Override (Edit Mode only) */}
      {editMode && styleOpen && (
        <div
          className="mx-4 mb-2.5 p-3 rounded-2xl border text-xs flex flex-wrap items-center gap-3"
          style={{
            borderColor: 'var(--ts-border)',
            backgroundColor: 'var(--ts-surface-elevated)',
          }}
        >
          <label className="flex items-center gap-1.5 font-medium">
            Accent
            <input
              type="color"
              value={widget.accentColor || ap.primaryColor}
              onChange={(e) => updateWidget(widget.id, { accentColor: e.target.value })}
              className="w-6 h-6 rounded cursor-pointer border-0"
            />
          </label>
          <label className="flex items-center gap-1.5 font-medium">
            Tint
            <input
              type="color"
              value={widget.cardBg || '#FFFFFF'}
              onChange={(e) => updateWidget(widget.id, { cardBg: e.target.value })}
              className="w-6 h-6 rounded cursor-pointer border-0"
            />
          </label>
          <label className="flex items-center gap-1.5 font-medium">
            Opacity
            <input
              type="range"
              min="0.6"
              max="1"
              step="0.05"
              value={opacity}
              onChange={(e) => updateWidget(widget.id, { opacity: Number(e.target.value) })}
              className="w-20"
            />
          </label>
          <button
            type="button"
            onClick={() => updateWidget(widget.id, { cardBg: undefined, opacity: undefined })}
            className="text-[11px] underline opacity-75 hover:opacity-100 cursor-pointer"
          >
            Auto
          </button>
        </div>
      )}

      {/* Body */}
      {!widget.collapsed && (
        <div className="px-5 pb-5 pt-1 flex-1 flex flex-col min-h-0">{children}</div>
      )}
    </article>
  );
};
