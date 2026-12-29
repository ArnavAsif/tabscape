import React, { lazy, Suspense, useState } from 'react';
import {
  CloudSun,
  CheckSquare,
  FileText,
  Timer,
  Calendar,
  Music2,
  Calculator,
  Globe2,
  Hourglass,
  Flame,
  Quote,
  Target,
  Clipboard,
  Type,
  Image as ImageIcon,
  TrendingUp,
  History,
  AppWindow,
  Plus,
} from 'lucide-react';
import type { WidgetInstance, WidgetType } from '@/types';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { WIDGET_CATALOG } from '@/stores/defaults';
import { WidgetShell } from '@/widgets/WidgetShell';
import { WidgetErrorBoundary } from '@/components/WidgetErrorBoundary';
import { Modal } from '@/components/Modal';

// Lazy-load modular widget bundles for instant shell paint
const WeatherWidget = lazy(() => import('@/widgets/WeatherWidget'));
const TodoWidget = lazy(() => import('@/widgets/TodoWidget'));
const NotesWidget = lazy(() => import('@/widgets/NotesWidget'));
const FocusTimerWidget = lazy(() => import('@/widgets/FocusTimerWidget'));
const CalendarWidget = lazy(() => import('@/widgets/CalendarWidget'));
const MusicAmbientWidget = lazy(() => import('@/widgets/MusicAmbientWidget'));

const LazyAdditional = lazy(() =>
  import('@/widgets/AdditionalWidgets').then((m) => ({
    default: ({ widget }: { widget: WidgetInstance }) => {
      switch (widget.type) {
        case 'calculator':
          return <m.CalculatorWidget />;
        case 'world-clock':
          return <m.WorldClockWidget />;
        case 'countdown':
          return <m.CountdownWidget />;
        case 'habits':
          return <m.HabitsWidget />;
        case 'quote':
          return <m.QuoteWidget />;
        case 'daily-goals':
          return <m.DailyGoalsWidget />;
        case 'scratchpad':
          return <m.ScratchpadWidget />;
        case 'daily-progress':
          return <m.DailyProgressWidget />;
        case 'custom-text':
          return <m.CustomTextWidget widget={widget} />;
        case 'custom-image':
          return <m.CustomImageWidget widget={widget} />;
        case 'recent-sites':
          return <m.RecentSitesWidget />;
        case 'tab-overview':
          return <m.TabOverviewWidget />;
        default:
          return null;
      }
    },
  }))
);

function getWidgetIcon(type: WidgetType): React.ReactNode {
  const cls = 'w-4 h-4';
  switch (type) {
    case 'weather':
      return <CloudSun className={cls} />;
    case 'todo':
      return <CheckSquare className={cls} />;
    case 'notes':
      return <FileText className={cls} />;
    case 'focus-timer':
      return <Timer className={cls} />;
    case 'calendar':
      return <Calendar className={cls} />;
    case 'music':
      return <Music2 className={cls} />;
    case 'calculator':
      return <Calculator className={cls} />;
    case 'world-clock':
      return <Globe2 className={cls} />;
    case 'countdown':
      return <Hourglass className={cls} />;
    case 'habits':
      return <Flame className={cls} />;
    case 'quote':
      return <Quote className={cls} />;
    case 'daily-goals':
      return <Target className={cls} />;
    case 'scratchpad':
      return <Clipboard className={cls} />;
    case 'custom-text':
      return <Type className={cls} />;
    case 'custom-image':
      return <ImageIcon className={cls} />;
    case 'daily-progress':
      return <TrendingUp className={cls} />;
    case 'recent-sites':
      return <History className={cls} />;
    case 'tab-overview':
      return <AppWindow className={cls} />;
  }
}

const WidgetFallback: React.FC = () => (
  <div className="h-28 rounded-2xl bg-black/[0.04] dark:bg-white/[0.04] animate-pulse" />
);

export const WidgetGrid: React.FC = () => {
  const activeSpace = useActiveSpace();
  const editMode = useTabscapeStore((s) => s.editMode);
  const reorderWidgets = useTabscapeStore((s) => s.reorderWidgets);
  const addWidget = useTabscapeStore((s) => s.addWidget);

  const [dragId, setDragId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const enabledWidgets = activeSpace.widgets
    .filter((w) => w.enabled)
    .slice()
    .sort((a, b) => a.order - b.order);

  const handleMoveBy = (id: string, delta: -1 | 1) => {
    const idx = enabledWidgets.findIndex((w) => w.id === id);
    const target = enabledWidgets[idx + delta];
    if (target) reorderWidgets(id, target.id);
  };

  const renderWidgetBody = (widget: WidgetInstance) => {
    switch (widget.type) {
      case 'weather':
        return <WeatherWidget />;
      case 'todo':
        return <TodoWidget />;
      case 'notes':
        return <NotesWidget />;
      case 'focus-timer':
        return <FocusTimerWidget />;
      case 'calendar':
        return <CalendarWidget />;
      case 'music':
        return <MusicAmbientWidget />;
      default:
        return <LazyAdditional widget={widget} />;
    }
  };

  return (
    <section
      aria-label="Productivity Widgets"
      className={`w-full transition-all ${editMode ? 'ts-edit-grid p-3 rounded-3xl' : ''}`}
      data-testid="widget-grid"
    >
      <div
        className="grid grid-cols-1 md:grid-cols-6 xl:grid-cols-12 grid-flow-dense items-stretch"
        style={{ gap: `${Math.max(18, activeSpace.appearance.widgetGap)}px` }}
      >
        {enabledWidgets.map((widget, idx) => (
          <WidgetErrorBoundary key={widget.id} name={widget.title}>
            <WidgetShell
              widget={widget}
              index={idx}
              icon={getWidgetIcon(widget.type)}
              onDragStart={setDragId}
              onDropOn={(targetId) => {
                if (dragId && dragId !== targetId) reorderWidgets(dragId, targetId);
                setDragId(null);
              }}
              onMoveBy={handleMoveBy}
            >
              <Suspense fallback={<WidgetFallback />}>{renderWidgetBody(widget)}</Suspense>
            </WidgetShell>
          </WidgetErrorBoundary>
        ))}

        {editMode && (
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="md:col-span-3 xl:col-span-4 min-h-[180px] rounded-3xl border-2 border-dashed flex flex-col items-center justify-center gap-2 text-sm font-bold opacity-75 hover:opacity-100 transition cursor-pointer"
            style={{
              borderColor: activeSpace.appearance.accentColor,
              backgroundColor: 'var(--ts-surface)',
            }}
          >
            <span
              className="w-11 h-11 rounded-2xl flex items-center justify-center text-white"
              style={{ backgroundColor: activeSpace.appearance.accentColor }}
            >
              <Plus className="w-5 h-5" />
            </span>
            <span>Add Widget</span>
          </button>
        )}
      </div>

      {/* Widget Picker Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Productivity Widget"
        subtitle="Pick any modular widget to add to this Space."
        maxWidth="max-w-2xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {WIDGET_CATALOG.map((meta) => {
            const isActive = activeSpace.widgets.some((w) => w.type === meta.type && w.enabled);
            return (
              <button
                key={meta.type}
                type="button"
                onClick={() => {
                  addWidget(meta.type);
                  setAddModalOpen(false);
                }}
                className="flex items-start gap-3 p-3.5 rounded-2xl border text-left hover:scale-[1.01] transition cursor-pointer"
                style={{ borderColor: 'var(--ts-border)' }}
              >
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${meta.accentColor}22`, color: meta.accentColor }}
                >
                  {getWidgetIcon(meta.type)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{meta.title}</span>
                    {isActive && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs opacity-65 mt-0.5">{meta.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Modal>
    </section>
  );
};
