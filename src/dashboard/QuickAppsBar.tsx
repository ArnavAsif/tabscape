import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  ExternalLink,
  Pencil,
  Trash2,
  Copy,
  Pin,
  FolderPlus,
  LayoutGrid,
  List,
  Rows3,
  CheckSquare,
  Upload,
  MoreHorizontal,
} from 'lucide-react';
import type { ShortcutItem, ShortcutViewMode } from '@/types';
import { useActiveSpace, useTabscapeStore } from '@/stores/useTabscapeStore';
import { SHORTCUT_PRESETS } from '@/stores/defaults';
import { AppIcon } from '@/icons/AppIcon';
import { matchBrandIcon } from '@/icons/BrandIcons';
import { Modal } from '@/components/Modal';
import { Tooltip } from '@/components/Tooltip';
import { getDomainLabel, normalizeUrl } from '@/utils/url';
import { optimizeImageFile, saveMediaBlob } from '@/storage/indexedDb';

interface Props {
  expanded?: boolean;
}

/**
 * Refined Application Launcher (Quick Apps & Shortcuts):
 * - Authentic bundled SVG brand icons + cached origin favicons + clean neutral fallback
 * - Zero distracting pin badges stamped on icons
 * - Clean hover/focus overflow & right-click context menu
 * - Progressive disclosure: keeps Home dashboard calm & clean while exposing full folders/views in Apps view
 */
export const QuickAppsBar: React.FC<Props> = memo(({ expanded = false }) => {
  const activeSpace = useActiveSpace();
  const openLinksInNewTab = useTabscapeStore((s) => s.openLinksInNewTab);
  const addShortcut = useTabscapeStore((s) => s.addShortcut);
  const updateShortcut = useTabscapeStore((s) => s.updateShortcut);
  const deleteShortcut = useTabscapeStore((s) => s.deleteShortcut);
  const duplicateShortcut = useTabscapeStore((s) => s.duplicateShortcut);
  const reorderShortcuts = useTabscapeStore((s) => s.reorderShortcuts);
  const setShortcutView = useTabscapeStore((s) => s.setShortcutView);
  const addShortcutFolder = useTabscapeStore((s) => s.addShortcutFolder);
  const pushToast = useTabscapeStore((s) => s.pushToast);

  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [multiSelect, setMultiSelect] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [contextMenu, setContextMenu] = useState<{ item: ShortcutItem; x: number; y: number } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShortcutItem | null>(null);
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Form state
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [folderId, setFolderId] = useState<string>('');
  const [customIconMediaId, setCustomIconMediaId] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!contextMenu) return;
    const onClose = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null);
    };
    document.addEventListener('mousedown', onClose);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClose);
      document.removeEventListener('keydown', onKey);
    };
  }, [contextMenu]);

  const [isDarkSurface, setIsDarkSurface] = useState(
    () =>
      typeof document !== 'undefined' &&
      (document.documentElement.dataset.scheme === 'dark' ||
        activeSpace.appearance.colorScheme === 'dark')
  );

  // Stay in sync instantaneously whenever the adaptive appearance engine flips data-scheme
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => {
      setIsDarkSurface(document.documentElement.dataset.scheme === 'dark');
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-scheme'],
    });
    return () => obs.disconnect();
  }, [activeSpace.appearance.colorScheme, activeSpace.appearance.themeId]);

  const shortcuts = useMemo(() => {
    const sorted = activeSpace.shortcuts
      .slice()
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || a.order - b.order);
    if (!selectedFolder) return sorted;
    return sorted.filter((sc) => sc.folderId === selectedFolder);
  }, [activeSpace.shortcuts, selectedFolder]);

  const usedFolders = useMemo(
    () =>
      activeSpace.shortcutFolders.filter((f) =>
        activeSpace.shortcuts.some((sc) => sc.folderId === f.id)
      ),
    [activeSpace.shortcutFolders, activeSpace.shortcuts]
  );

  const openAdd = () => {
    setEditingItem(null);
    setTitle('');
    setUrl('');
    setFolderId(selectedFolder ?? '');
    setCustomIconMediaId(null);
    setModalOpen(true);
  };

  const openEdit = (item: ShortcutItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setUrl(item.url);
    setFolderId(item.folderId ?? '');
    setCustomIconMediaId(item.customIconMediaId ?? null);
    setModalOpen(true);
  };

  const openItemMenu = (item: ShortcutItem, clientX: number, clientY: number) => {
    const x = Math.min(window.innerWidth - 188, Math.max(12, clientX));
    const y = Math.min(window.innerHeight - 210, Math.max(12, clientY));
    setContextMenu({ item, x, y });
  };

  const handleSaveShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = normalizeUrl(url);
    if (!safeUrl) {
      pushToast('Please enter a valid http/https website URL.', 'error');
      return;
    }
    const cleanTitle = title.trim() || getDomainLabel(safeUrl);
    const detectedBrand = matchBrandIcon(undefined, safeUrl);
    if (editingItem) {
      updateShortcut(editingItem.id, {
        title: cleanTitle,
        url: safeUrl,
        folderId: folderId || null,
        customIconMediaId,
        iconPreset: customIconMediaId ? undefined : detectedBrand?.key ?? editingItem.iconPreset,
      });
      pushToast('Shortcut updated.', 'success');
    } else {
      addShortcut({
        title: cleanTitle,
        url: safeUrl,
        bgColor: '#6D5DF6',
        textColor: '#FFFFFF',
        folderId: folderId || null,
        customIconMediaId,
        iconPreset: customIconMediaId ? undefined : detectedBrand?.key,
      });
      pushToast('App added to launcher.', 'success');
    }
    setModalOpen(false);
  };

  const handleIconUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const optimized = await optimizeImageFile(file);
      const rec = await saveMediaBlob({
        kind: 'icon',
        name: file.name,
        blob: optimized,
        maxSizeMb: 5,
      });
      setCustomIconMediaId(rec.id);
      pushToast('Custom icon uploaded.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Icon upload failed.', 'error');
    }
  };

  const openSelectedShortcuts = () => {
    const targets = activeSpace.shortcuts.filter((s) => selectedIds.includes(s.id));
    for (const sc of targets) {
      window.open(sc.url, '_blank', 'noopener,noreferrer');
    }
    setMultiSelect(false);
    setSelectedIds([]);
  };

  const view: ShortcutViewMode = expanded ? 'grid' : activeSpace.shortcutView;
  const iconSize = activeSpace.appearance.iconSize;
  const iconStyle = activeSpace.appearance.iconStyle;
  const showFilterRow = expanded || usedFolders.length > 0;

  return (
    <section
      aria-label="Quick Apps and Shortcuts"
      className={
        view === 'dock' && !showFilterRow
          ? 'w-fit max-w-full mx-auto flex flex-col items-center'
          : 'w-full max-w-[min(92vw,1160px)] mx-auto flex flex-col items-center'
      }
      data-testid="quick-apps"
    >
      {/* Progressive disclosure: only show folder pills & view controls in Apps tab or when user has categorized folders */}
      {showFilterRow && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedFolder(null)}
              className="px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer"
              style={{
                backgroundColor: !selectedFolder
                  ? 'var(--ts-primary)'
                  : 'var(--ts-surface-primary)',
                color: !selectedFolder ? 'var(--ts-primary-fg)' : 'var(--ts-fg-primary)',
                borderColor: !selectedFolder ? 'transparent' : 'var(--ts-border)',
              }}
            >
              All ({activeSpace.shortcuts.length})
            </button>
            {(expanded ? activeSpace.shortcutFolders : usedFolders).map((f) => {
              const active = selectedFolder === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedFolder(f.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--ts-primary)' : 'var(--ts-surface-primary)',
                    color: active ? 'var(--ts-primary-fg)' : 'var(--ts-fg-primary)',
                    borderColor: active ? 'transparent' : 'var(--ts-border)',
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: active ? 'currentColor' : f.color }}
                  />
                  {f.name}
                </button>
              );
            })}
            {expanded && (
              <button
                type="button"
                onClick={() => setFolderModalOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ts-interactive cursor-pointer"
                style={{
                  borderColor: 'var(--ts-border)',
                  backgroundColor: 'var(--ts-surface-primary)',
                }}
              >
                <FolderPlus className="w-3.5 h-3.5" /> New Folder
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {multiSelect && selectedIds.length > 0 && (
              <button
                type="button"
                onClick={openSelectedShortcuts}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--ts-accent)',
                  color: 'var(--ts-accent-fg)',
                }}
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open {selectedIds.length}
              </button>
            )}
            {expanded && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMultiSelect((v) => !v);
                    setSelectedIds([]);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ts-interactive cursor-pointer"
                  style={{
                    backgroundColor: multiSelect
                      ? 'var(--ts-accent-soft)'
                      : 'var(--ts-surface-primary)',
                    borderColor: 'var(--ts-border)',
                  }}
                >
                  <CheckSquare className="w-3.5 h-3.5" /> Select
                </button>
                <div
                  className="inline-flex items-center p-0.5 rounded-full border"
                  style={{
                    backgroundColor: 'var(--ts-surface-primary)',
                    borderColor: 'var(--ts-border)',
                  }}
                >
                  {(
                    [
                      ['dock', Rows3, 'Dock view'],
                      ['grid', LayoutGrid, 'Grid view'],
                      ['list', List, 'List view'],
                    ] as const
                  ).map(([mode, Icon, label]) => (
                    <Tooltip key={mode} content={label}>
                      <button
                        type="button"
                        onClick={() => setShortcutView(mode)}
                        aria-label={label}
                        className="p-1.5 rounded-full transition-colors cursor-pointer"
                        style={
                          activeSpace.shortcutView === mode
                            ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                            : { color: 'var(--ts-fg-muted)' }
                        }
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    </Tooltip>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Content-Aware Floating Launcher Surface (fits icon count naturally, scrolls smoothly if many apps) */}
      <div
        className={
          view === 'dock'
            ? 'inline-flex items-center gap-1 sm:gap-1.5 px-3 sm:px-3.5 py-2.5 rounded-[26px] border backdrop-blur-md max-w-[min(92vw,1120px)] overflow-x-auto no-scrollbar'
            : view === 'list'
            ? 'w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5'
            : view === 'compact'
            ? 'flex flex-wrap items-center justify-center gap-2'
            : 'w-full grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3'
        }
        style={
          view === 'dock'
            ? {
                backgroundColor: 'var(--ts-surface-primary)',
                borderColor: 'var(--ts-border)',
                boxShadow: 'var(--ts-surface-highlight), var(--ts-shadow-elevated)',
              }
            : undefined
        }
        data-testid="quick-apps-dock-surface"
      >
        {shortcuts.map((item) => {
          const isChecked = selectedIds.includes(item.id);
          return (
            <div
              key={item.id}
              draggable
              onDragStart={() => setDragId(item.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragId && dragId !== item.id) reorderShortcuts(dragId, item.id);
                setDragId(null);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                openItemMenu(item, e.clientX, e.clientY);
              }}
              className={`group relative ts-app-tile ${
                view === 'list'
                  ? 'flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border'
                  : view === 'compact'
                  ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-full border'
                  : view === 'dock'
                  ? 'shrink-0 flex flex-col items-center justify-center gap-1.5 px-1.5 py-2 rounded-2xl w-[82px] sm:w-[92px]'
                  : 'flex flex-col items-center justify-center gap-2 px-2 py-2.5 rounded-2xl w-[90px] sm:w-[96px]'
              }`}
              style={
                view === 'list' || view === 'compact'
                  ? {
                      backgroundColor: 'var(--ts-surface-primary)',
                      borderColor: isChecked ? 'var(--ts-accent)' : 'var(--ts-border)',
                    }
                  : isChecked
                  ? { backgroundColor: 'var(--ts-accent-soft)' }
                  : undefined
              }
            >
              <a
                href={item.url}
                target={openLinksInNewTab ? '_blank' : '_self'}
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (multiSelect) {
                    e.preventDefault();
                    setSelectedIds((prev) =>
                      prev.includes(item.id)
                        ? prev.filter((x) => x !== item.id)
                        : [...prev, item.id]
                    );
                  }
                }}
                className={
                  view === 'list' || view === 'compact'
                    ? 'flex items-center gap-2.5 min-w-0 flex-1 no-underline text-inherit'
                    : 'flex flex-col items-center gap-1.5 w-full no-underline text-inherit'
                }
              >
                <AppIcon
                  title={item.title}
                  url={item.url}
                  presetKey={item.iconPreset}
                  customIconMediaId={item.customIconMediaId}
                  size={view === 'compact' ? 'sm' : iconSize}
                  shape={iconStyle}
                  isDarkSurface={isDarkSurface}
                />
                <span
                  className="text-[12.5px] font-medium truncate w-full text-center leading-[1.4] py-0.5"
                  style={{ color: 'var(--ts-fg-primary)' }}
                >
                  {item.title}
                </span>
              </a>

              {/* Subtle secondary menu trigger — visible only on hover or keyboard focus */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const rect = e.currentTarget.getBoundingClientRect();
                  openItemMenu(item, rect.left, rect.bottom + 6);
                }}
                aria-label={`More options for ${item.title}`}
                className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1 rounded-full transition-opacity duration-150 ts-interactive cursor-pointer"
                style={{ backgroundColor: 'var(--ts-surface-elevated)' }}
              >
                <MoreHorizontal className="w-3 h-3" />
              </button>
            </div>
          );
        })}

        {/* Refined Add App Button */}
        <button
          type="button"
          onClick={openAdd}
          aria-label="Add website shortcut"
          className={`ts-app-tile cursor-pointer ${
            view === 'list'
              ? 'flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-dashed text-xs font-medium'
              : view === 'dock'
              ? 'shrink-0 flex flex-col items-center justify-center gap-1.5 px-1.5 py-2 rounded-2xl w-[82px] sm:w-[92px]'
              : 'flex flex-col items-center justify-center gap-2 px-2 py-2.5 rounded-2xl w-[90px] sm:w-[96px]'
          }`}
          style={{
            borderColor: 'var(--ts-border)',
            color: 'var(--ts-fg-muted)',
          }}
        >
          <span
            className="w-[var(--ts-dock-icon)] h-[var(--ts-dock-icon)] rounded-[17px] border border-dashed flex items-center justify-center transition-colors"
            style={{
              borderColor: 'var(--ts-border)',
              backgroundColor: 'var(--ts-surface-secondary)',
            }}
          >
            <Plus className="w-5 h-5" />
          </span>
          <span className="text-[12.5px] font-medium leading-[1.4] py-0.5">Add App</span>
        </button>
      </div>

      {/* Adaptive Context Menu */}
      {contextMenu && (
        <div
          ref={menuRef}
          role="menu"
          className="fixed z-[75] w-44 rounded-2xl border p-1.5 text-xs"
          style={{
            top: `${contextMenu.y}px`,
            left: `${contextMenu.x}px`,
            backgroundColor: 'var(--ts-surface-elevated)',
            borderColor: 'var(--ts-border)',
            boxShadow: 'var(--ts-shadow-elevated)',
          }}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              window.open(contextMenu.item.url, '_blank', 'noopener,noreferrer');
              setContextMenu(null);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl ts-menu-item cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 opacity-70" /> Open in new tab
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              updateShortcut(contextMenu.item.id, { pinned: !contextMenu.item.pinned });
              setContextMenu(null);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl ts-menu-item cursor-pointer"
          >
            <Pin className="w-3.5 h-3.5 opacity-70" />
            {contextMenu.item.pinned ? 'Unpin app' : 'Pin to front'}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = contextMenu.item;
              setContextMenu(null);
              openEdit(target);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl ts-menu-item cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 opacity-70" /> Edit app
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              duplicateShortcut(contextMenu.item.id);
              setContextMenu(null);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl ts-menu-item cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 opacity-70" /> Duplicate
          </button>
          <div className="h-px my-1" style={{ backgroundColor: 'var(--ts-divider)' }} />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              deleteShortcut(contextMenu.item.id);
              setContextMenu(null);
            }}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-rose-500 hover:bg-rose-500/10 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Remove
          </button>
        </div>
      )}

      {/* Add / Edit App Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit App Shortcut' : 'Add App Shortcut'}
        subtitle="Authentic brand icons are matched automatically by website domain."
      >
        <form onSubmit={handleSaveShortcut} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs font-medium" style={{ color: 'var(--ts-fg-secondary)' }}>
              App Name
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Spotify"
                className="mt-1.5 w-full px-3 py-2 text-sm ts-input"
              />
            </label>
            <label className="block text-xs font-medium" style={{ color: 'var(--ts-fg-secondary)' }}>
              Website URL
              <input
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://open.spotify.com"
                className="mt-1.5 w-full px-3 py-2 text-sm ts-input"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <label className="block text-xs font-medium" style={{ color: 'var(--ts-fg-secondary)' }}>
              Category Folder
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 text-sm ts-select"
              >
                <option value="">None</option>
                {activeSpace.shortcutFolders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium" style={{ color: 'var(--ts-fg-secondary)' }}>
              Custom Icon (Optional)
              <span
                className="mt-1.5 inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-xl border text-xs font-medium ts-interactive cursor-pointer"
                style={{ borderColor: 'var(--ts-border)' }}
              >
                <Upload className="w-3.5 h-3.5" />
                {customIconMediaId ? 'Custom icon uploaded' : 'Upload PNG / WebP / SVG'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleIconUpload(e.target.files?.[0])}
                />
              </span>
            </label>
          </div>

          {!editingItem && (
            <div>
              <div
                className="text-xs font-semibold mb-2"
                style={{ color: 'var(--ts-fg-muted)' }}
              >
                Popular Applications
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto pr-1">
                {SHORTCUT_PRESETS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => {
                      addShortcut({
                        title: p.title,
                        url: p.url,
                        iconPreset: p.key,
                        bgColor: p.bgColor,
                        textColor: p.textColor,
                        folderId: folderId || null,
                      });
                      setModalOpen(false);
                      pushToast(`Added ${p.title}.`, 'success');
                    }}
                    className="flex items-center gap-2 p-2 rounded-xl border text-left ts-menu-item cursor-pointer"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    <AppIcon
                      title={p.title}
                      url={p.url}
                      presetKey={p.key}
                      size="sm"
                      shape="rounded"
                      isDarkSurface={isDarkSurface}
                    />
                    <span className="text-xs font-medium truncate">{p.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-full text-xs font-semibold border ts-interactive cursor-pointer"
              style={{ borderColor: 'var(--ts-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--ts-primary)',
                color: 'var(--ts-primary-fg)',
              }}
            >
              {editingItem ? 'Save Changes' : 'Add App'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Folder Modal */}
      <Modal
        open={folderModalOpen}
        onClose={() => setFolderModalOpen(false)}
        title="New Shortcut Folder"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newFolderName.trim()) return;
            addShortcutFolder(newFolderName.trim(), activeSpace.appearance.accentColor);
            setNewFolderName('');
            setFolderModalOpen(false);
          }}
          className="space-y-4"
        >
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Folder name (e.g. Design, AI, Work)"
            className="w-full px-3.5 py-2.5 text-sm ts-input"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFolderModalOpen(false)}
              className="px-4 py-2 rounded-full text-xs font-semibold border ts-interactive cursor-pointer"
              style={{ borderColor: 'var(--ts-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--ts-primary)',
                color: 'var(--ts-primary-fg)',
              }}
            >
              Create Folder
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
});

QuickAppsBar.displayName = 'QuickAppsBar';
