import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Globe,
  CheckSquare,
  FileText,
  Layers,
  Palette,
  Settings,
  SlidersHorizontal,
  Bookmark,
  ArrowRight,
} from 'lucide-react';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { BUILTIN_THEMES } from '@/themes/presets';

interface PaletteAction {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC = () => {
  const open = useTabscapeStore((s) => s.commandPaletteOpen);
  const setOpen = useTabscapeStore((s) => s.setCommandPaletteOpen);
  const spaces = useTabscapeStore((s) => s.spaces);
  const localBookmarks = useTabscapeStore((s) => s.localBookmarks);
  const openLinksInNewTab = useTabscapeStore((s) => s.openLinksInNewTab);
  const setActiveSpace = useTabscapeStore((s) => s.setActiveSpace);
  const setActiveNav = useTabscapeStore((s) => s.setActiveNav);
  const applyTheme = useTabscapeStore((s) => s.applyTheme);
  const enterEditMode = useTabscapeStore((s) => s.enterEditMode);
  const openSettings = useTabscapeStore((s) => s.openSettings);
  const activeSpace = useActiveSpace();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const actions = useMemo<PaletteAction[]>(() => {
    const list: PaletteAction[] = [];

    const openUrl = (url: string) => {
      if (openLinksInNewTab) window.open(url, '_blank', 'noopener,noreferrer');
      else window.location.assign(url);
    };

    // Core Dashboard Tools
    list.push(
      {
        id: 'act-customize',
        group: 'Actions',
        label: 'Open Customization Studio (Edit Mode)',
        subtitle: 'Drag, resize, and restyle widgets',
        icon: <SlidersHorizontal className="w-4 h-4 text-violet-500" />,
        run: () => enterEditMode(),
      },
      {
        id: 'act-settings',
        group: 'Actions',
        label: 'Open Settings',
        subtitle: 'Preferences, wallpapers, storage, backup',
        icon: <Settings className="w-4 h-4 text-sky-500" />,
        run: () => openSettings('general'),
      },
      {
        id: 'act-bg',
        group: 'Actions',
        label: 'Change Wallpaper or Video Background',
        subtitle: 'Settings → Wallpapers',
        icon: <Palette className="w-4 h-4 text-rose-500" />,
        run: () => openSettings('wallpapers'),
      }
    );

    // Shortcuts
    for (const sc of activeSpace.shortcuts) {
      list.push({
        id: `sc-${sc.id}`,
        group: 'Shortcuts',
        label: sc.title,
        subtitle: sc.url,
        icon: <Globe className="w-4 h-4 text-sky-500" />,
        run: () => openUrl(sc.url),
      });
    }

    // Local Bookmarks
    for (const bm of localBookmarks) {
      list.push({
        id: `bm-${bm.id}`,
        group: 'Bookmarks',
        label: bm.title,
        subtitle: bm.url,
        icon: <Bookmark className="w-4 h-4 text-rose-500" />,
        run: () => openUrl(bm.url),
      });
    }

    // Tasks
    for (const task of activeSpace.tasks) {
      list.push({
        id: `task-${task.id}`,
        group: 'Tasks',
        label: task.title,
        subtitle: `${task.completed ? 'Completed' : 'Open'} · ${task.category}`,
        icon: <CheckSquare className="w-4 h-4 text-emerald-500" />,
        run: () => setActiveNav('tasks'),
      });
    }

    // Notes
    for (const note of activeSpace.notes) {
      list.push({
        id: `note-${note.id}`,
        group: 'Notes',
        label: note.title || 'Untitled Note',
        subtitle: note.content.slice(0, 60),
        icon: <FileText className="w-4 h-4 text-amber-500" />,
        run: () => setActiveNav('notes'),
      });
    }

    // Spaces
    for (const sp of spaces) {
      list.push({
        id: `space-${sp.id}`,
        group: 'Spaces',
        label: `Switch Space: ${sp.name}`,
        subtitle: `${sp.widgets.filter((w) => w.enabled).length} widgets configured`,
        icon: <Layers className="w-4 h-4 text-indigo-500" />,
        run: () => setActiveSpace(sp.id),
      });
    }

    // Themes
    for (const t of BUILTIN_THEMES) {
      list.push({
        id: `theme-${t.id}`,
        group: 'Themes',
        label: `Apply Theme: ${t.name}`,
        subtitle: t.description,
        icon: <Palette className="w-4 h-4 text-pink-500" />,
        run: () => applyTheme(t.id),
      });
    }

    return list;
  }, [
    activeSpace,
    spaces,
    localBookmarks,
    openLinksInNewTab,
    enterEditMode,
    openSettings,
    setActiveNav,
    setActiveSpace,
    applyTheme,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 14);
    return actions
      .filter(
        (a) =>
          a.label.toLowerCase().includes(q) ||
          a.group.toLowerCase().includes(q) ||
          (a.subtitle?.toLowerCase().includes(q) ?? false)
      )
      .slice(0, 20);
  }, [actions, query]);

  if (!open) return null;

  const runSelected = (item?: PaletteAction) => {
    const target = item ?? filtered[selectedIndex];
    if (!target) return;
    setOpen(false);
    target.run();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/40 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div
        className="w-full max-w-xl rounded-3xl border overflow-hidden shadow-2xl"
        style={{
          backgroundColor: 'var(--ts-surface-solid)',
          borderColor: 'var(--ts-border)',
        }}
      >
        <div
          className="flex items-center gap-3 px-5 py-4 border-b"
          style={{ borderColor: 'var(--ts-border)' }}
        >
          <Search className="w-4 h-4 opacity-50" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
              else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                runSelected();
              }
            }}
            placeholder="Jump to bookmarks, shortcuts, tasks, notes, spaces, themes…"
            aria-label="Command palette search"
            className="ts-bare-input flex-1 text-sm font-normal"
          />
          <kbd className="text-[11px] px-2 py-0.5 rounded-lg border opacity-60">ESC</kbd>
        </div>

        <div className="max-h-[54vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm opacity-60">
              No matching commands, items, or themes.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => runSelected(item)}
                onMouseEnter={() => setSelectedIndex(idx)}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left transition cursor-pointer"
                style={{
                  backgroundColor:
                    idx === selectedIndex
                      ? `${activeSpace.appearance.accentColor}1A`
                      : 'transparent',
                }}
              >
                <span className="shrink-0">{item.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">{item.label}</div>
                  {item.subtitle && (
                    <div
                      className="text-xs truncate"
                      style={{ color: 'var(--ts-text-muted)' }}
                    >
                      {item.subtitle}
                    </div>
                  )}
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 opacity-70">
                  {item.group}
                </span>
                {idx === selectedIndex && <ArrowRight className="w-3.5 h-3.5 opacity-60" />}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
