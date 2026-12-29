import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Copy,
  Trash2,
  Star,
  Clock,
  ArrowUp,
  ArrowDown,
  Pencil,
  Check,
} from 'lucide-react';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { BUILTIN_THEMES } from '@/themes/presets';
import { SPACE_ICON_OPTIONS, SpaceIcon } from '@/icons/SpaceIcons';
import { Modal } from '@/components/Modal';

export const SpacesView: React.FC = () => {
  const spaces = useTabscapeStore((s) => s.spaces);
  const activeSpace = useActiveSpace();
  const setActiveSpace = useTabscapeStore((s) => s.setActiveSpace);
  const setActiveNav = useTabscapeStore((s) => s.setActiveNav);
  const createSpace = useTabscapeStore((s) => s.createSpace);
  const renameSpace = useTabscapeStore((s) => s.renameSpace);
  const duplicateSpace = useTabscapeStore((s) => s.duplicateSpace);
  const deleteSpace = useTabscapeStore((s) => s.deleteSpace);
  const reorderSpaces = useTabscapeStore((s) => s.reorderSpaces);
  const setDefaultSpace = useTabscapeStore((s) => s.setDefaultSpace);
  const updateSpaceSchedule = useTabscapeStore((s) => s.updateSpaceSchedule);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [iconId, setIconId] = useState('rocket');
  const [color, setColor] = useState('#635BFF');
  const [themeId, setThemeId] = useState('color-splash');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createSpace(name.trim(), iconId, color, themeId);
    setName('');
    setCreateOpen(false);
  };

  return (
    <section
      aria-label="Dashboard Spaces"
      className="w-full max-w-5xl mx-auto p-5 sm:p-6 rounded-3xl border backdrop-blur-md space-y-5"
      style={{
        backgroundColor: 'var(--ts-surface)',
        borderColor: 'var(--ts-border)',
        boxShadow: 'var(--ts-shadow-soft)',
      }}
      data-testid="spaces-view"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold font-ts-outfit flex items-center gap-2">
            <Layers className="w-5 h-5" style={{ color: activeSpace.appearance.accentColor }} />
            Dashboard Spaces
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--ts-text-muted)' }}>
            Separate environments with their own wallpaper, widgets, shortcuts, tasks, notes, and
            theme. Switch instantly with <kbd className="px-1.5 py-0.5 rounded border">Alt+1..6</kbd>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white cursor-pointer"
          style={{ backgroundColor: activeSpace.appearance.primaryColor }}
        >
          <Plus className="w-4 h-4" /> New Space
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {spaces.map((sp, idx) => {
          const isActive = sp.id === activeSpace.id;
          const themeName =
            BUILTIN_THEMES.find((t) => t.id === sp.appearance.themeId)?.name ?? 'Custom';
          const enabledWidgets = sp.widgets.filter((w) => w.enabled).length;

          return (
            <div
              key={sp.id}
              className="flex flex-col justify-between gap-3 p-4 rounded-3xl border transition"
              style={{
                backgroundColor: 'var(--ts-surface-solid)',
                borderColor: isActive ? sp.color : 'var(--ts-border)',
                boxShadow: isActive ? `0 0 0 2px ${sp.color}55` : undefined,
              }}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${sp.color}20`, color: sp.color }}
                    >
                      <SpaceIcon iconId={sp.emoji} className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      {renamingId === sp.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            renameSpace(sp.id, renameDraft);
                            setRenamingId(null);
                          }}
                          className="flex items-center gap-1"
                        >
                          <input
                            type="text"
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            className="w-28 px-2 py-0.5 text-xs font-semibold ts-input"
                          />
                          <button type="submit" className="p-1 text-emerald-500 cursor-pointer">
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : (
                        <div className="text-sm font-extrabold truncate flex items-center gap-1.5">
                          <span>{sp.name}</span>
                          {sp.isDefault && (
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                          )}
                        </div>
                      )}
                      <div className="text-[11px] opacity-65">
                        {themeName} · {enabledWidgets} widgets · {sp.shortcuts.length} apps
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10">
                    Alt+{idx + 1}
                  </span>
                </div>

                {/* Optional Schedule Toggle */}
                <div className="flex items-center justify-between gap-2 text-[11px] px-2.5 py-1.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                  <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                    <Clock className="w-3 h-3 opacity-65" />
                    <input
                      type="checkbox"
                      checked={Boolean(sp.schedule?.enabled)}
                      onChange={(e) =>
                        updateSpaceSchedule(sp.id, {
                          enabled: e.target.checked,
                          startHour: sp.schedule?.startHour ?? 9,
                          endHour: sp.schedule?.endHour ?? 17,
                        })
                      }
                    />
                    Auto-switch
                  </label>
                  {sp.schedule?.enabled && (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={23}
                        value={sp.schedule.startHour}
                        onChange={(e) =>
                          updateSpaceSchedule(sp.id, {
                            ...sp.schedule!,
                            startHour: Number(e.target.value) || 0,
                          })
                        }
                        className="w-10 px-1 py-0.5 rounded border bg-transparent text-center"
                      />
                      <span>–</span>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        value={sp.schedule.endHour}
                        onChange={(e) =>
                          updateSpaceSchedule(sp.id, {
                            ...sp.schedule!,
                            endHour: Number(e.target.value) || 0,
                          })
                        }
                        className="w-10 px-1 py-0.5 rounded border bg-transparent text-center"
                      />
                      <span>h</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 pt-2 border-t" style={{ borderColor: 'var(--ts-border)' }}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSpace(sp.id);
                    setActiveNav('home');
                  }}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: isActive ? '#10B981' : sp.color }}
                >
                  {isActive ? 'Active Space' : 'Open Space'}
                </button>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => reorderSpaces(idx, idx - 1)}
                    disabled={idx === 0}
                    title="Move earlier"
                    className="p-1.5 rounded-full hover:bg-black/5 disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => reorderSpaces(idx, idx + 1)}
                    disabled={idx === spaces.length - 1}
                    title="Move later"
                    className="p-1.5 rounded-full hover:bg-black/5 disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(sp.id);
                      setRenameDraft(sp.name);
                    }}
                    title="Rename Space"
                    className="p-1.5 rounded-full hover:bg-black/5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDefaultSpace(sp.id)}
                    title="Set as default Space"
                    className="p-1.5 rounded-full hover:bg-black/5 cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateSpace(sp.id)}
                    title="Duplicate Space"
                    className="p-1.5 rounded-full hover:bg-black/5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSpace(sp.id)}
                    title="Delete Space"
                    className="p-1.5 rounded-full hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Space">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex items-center gap-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Space name (e.g. Writing, Side Project)"
              className="flex-1 px-3 py-2 text-sm ts-input"
            />
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-10 h-10 rounded-xl cursor-pointer border-0"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SPACE_ICON_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setIconId(opt.id)}
                aria-label={opt.label}
                className="p-2 rounded-xl border transition-colors cursor-pointer"
                style={{
                  borderColor: iconId === opt.id ? 'var(--ts-primary)' : 'var(--ts-border)',
                  backgroundColor: iconId === opt.id ? 'var(--ts-accent-soft)' : 'transparent',
                }}
              >
                <opt.Icon className="w-4 h-4" />
              </button>
            ))}
          </div>

          <label className="block text-xs font-semibold">
            Starter Theme
            <select
              value={themeId}
              onChange={(e) => setThemeId(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border bg-transparent text-sm"
              style={{ borderColor: 'var(--ts-border)' }}
            >
              {BUILTIN_THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer"
              style={{ borderColor: 'var(--ts-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: activeSpace.appearance.primaryColor }}
            >
              Create Space
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
};
