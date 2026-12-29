import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Folder,
  FolderOpen,
  FolderPlus,
  Plus,
  Search,
  Star,
  Trash2,
  LayoutGrid,
  List,
  Download,
  Upload,
  AlertTriangle,
  RefreshCw,
  Pencil,
  ChevronRight,
  ArrowLeft,
  X,
  CornerUpRight,
} from 'lucide-react';
import type { LocalBookmark, LocalBookmarkFolder } from '@/types';
import { useTabscapeStore } from '@/stores/useTabscapeStore';
import { hasPermission, requestPermission } from '@/permissions/permissions';
import {
  buildChromeBookmarkIndex,
  buildHierarchicalDashboardImport,
  getChromeBreadcrumbs,
  getDirectFolderStats,
  searchChromeBookmarkIndex,
  subscribeChromeBookmarks,
  type ChromeBookmarkNode,
  type ChromeBookmarkTreeIndex,
} from '@/services/chromeBookmarks';
import { getDomainLabel, normalizeUrl } from '@/utils/url';
import { AppIcon } from '@/icons/AppIcon';
import { Modal } from '@/components/Modal';
import { Tooltip } from '@/components/Tooltip';

/**
 * Viewport-Aware Hierarchical Bookmark Manager:
 * - Chrome Bookmarks tab: Live native Chrome bookmark tree (Bookmark Bar, Other Bookmarks,
 *   standalone links & nested folders in original Chrome order), breadcrumbs, Back nav,
 *   folder-path search, and real-time Chrome bookmark event sync.
 * - Dashboard Bookmarks tab: Tabscape-managed bookmarks with nested folder support, favorites,
 *   recently added, duplicate detector, JSON export/import, and hierarchy-preserving Chrome import.
 */
export const BookmarksView: React.FC = () => {
  const bookmarks = useTabscapeStore((s) => s.localBookmarks);
  const folders = useTabscapeStore((s) => s.localBookmarkFolders);
  const openLinksInNewTab = useTabscapeStore((s) => s.openLinksInNewTab);
  const addLocalBookmark = useTabscapeStore((s) => s.addLocalBookmark);
  const updateLocalBookmark = useTabscapeStore((s) => s.updateLocalBookmark);
  const deleteLocalBookmark = useTabscapeStore((s) => s.deleteLocalBookmark);
  const addLocalBookmarkFolder = useTabscapeStore((s) => s.addLocalBookmarkFolder);
  const updateLocalBookmarkFolder = useTabscapeStore((s) => s.updateLocalBookmarkFolder);
  const deleteLocalBookmarkFolder = useTabscapeStore((s) => s.deleteLocalBookmarkFolder);
  const batchImportLocalBookmarks = useTabscapeStore((s) => s.batchImportLocalBookmarks);
  const pushToast = useTabscapeStore((s) => s.pushToast);

  const [sourceTab, setSourceTab] = useState<'chrome' | 'local'>('chrome');
  const [chromeGranted, setChromeGranted] = useState(false);
  const [chromeIndex, setChromeIndex] = useState<ChromeBookmarkTreeIndex | null>(null);
  const [chromeFolderId, setChromeFolderId] = useState<string | null>(null);

  const [localView, setLocalView] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [showDuplicatesOnly, setShowDuplicatesOnly] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(80);
  const [isDarkSurface, setIsDarkSurface] = useState(
    () => typeof document !== 'undefined' && document.documentElement.dataset.scheme === 'dark'
  );

  // Modals
  const [bmModal, setBmModal] = useState(false);
  const [editingBm, setEditingBm] = useState<LocalBookmark | null>(null);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [folderId, setFolderId] = useState(folders[0]?.id ?? 'bf_general');
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState('#38BDF8');

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => setIsDarkSurface(document.documentElement.dataset.scheme === 'dark');
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-scheme'] });
    return () => obs.disconnect();
  }, []);

  const loadChromeBookmarks = useCallback(async () => {
    const ok = await hasPermission('bookmarks');
    setChromeGranted(ok);
    if (!ok) {
      setSourceTab((cur) => (cur === 'chrome' ? 'local' : cur));
      return;
    }
    if (typeof chrome !== 'undefined' && chrome.bookmarks?.getTree) {
      try {
        const tree = await chrome.bookmarks.getTree();
        const indexed = buildChromeBookmarkIndex(tree);
        setChromeIndex(indexed);
        setChromeFolderId((cur) => {
          if (cur && indexed.byId.has(cur)) return cur;
          return indexed.roots[0]?.id ?? null;
        });
      } catch {
        // ignore if Chrome bookmarks temporarily unavailable
      }
    }
  }, []);

  useEffect(() => {
    loadChromeBookmarks();
  }, [loadChromeBookmarks]);

  // Real-time event-driven Chrome bookmark synchronization (zero polling)
  useEffect(() => {
    if (!chromeGranted) return;
    return subscribeChromeBookmarks(() => {
      void loadChromeBookmarks();
    });
  }, [chromeGranted, loadChromeBookmarks]);

  // Chrome active folder children (preserves exact original order: standalone links & folders interleaved!)
  const activeChromeFolder: ChromeBookmarkNode | null = useMemo(() => {
    if (!chromeIndex) return null;
    if (chromeFolderId && chromeIndex.byId.has(chromeFolderId)) {
      const node = chromeIndex.byId.get(chromeFolderId)!;
      if (!node.url) return node;
    }
    return chromeIndex.roots[0] ?? null;
  }, [chromeIndex, chromeFolderId]);

  const chromeBreadcrumbs = useMemo(() => {
    if (!chromeIndex || !activeChromeFolder) return [];
    return getChromeBreadcrumbs(chromeIndex, activeChromeFolder.id);
  }, [chromeIndex, activeChromeFolder]);

  const chromeSearchHits = useMemo(() => {
    if (!chromeIndex || !search.trim()) return [];
    return searchChromeBookmarkIndex(chromeIndex, search);
  }, [chromeIndex, search]);

  // Dashboard bookmarks helpers (supports nested local folders via parentId!)
  const localFolderMap = useMemo(() => {
    const m = new Map<string, LocalBookmarkFolder>();
    for (const f of folders) m.set(f.id, f);
    return m;
  }, [folders]);

  const getLocalFolderPath = useCallback(
    (fId: string): string[] => {
      const path: string[] = [];
      let cur: string | null | undefined = fId;
      let guard = 0;
      while (cur && guard < 12) {
        const f = localFolderMap.get(cur);
        if (!f) break;
        path.unshift(f.name);
        cur = f.parentId;
        guard += 1;
      }
      return path;
    },
    [localFolderMap]
  );

  const duplicateUrls = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of bookmarks) {
      const key = b.url.replace(/\/+$/, '').toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return new Set([...counts.entries()].filter(([, c]) => c > 1).map(([k]) => k));
  }, [bookmarks]);

  const localSubfoldersOfView = useMemo(() => {
    if (localView === 'all' || localView === 'favorites' || localView === 'recent' || search.trim()) {
      return [];
    }
    return folders.filter((f) => f.parentId === localView);
  }, [folders, localView, search]);

  const filteredLocal = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookmarks
      .filter((b) => {
        if (!q) {
          if (localView === 'favorites' && !b.favorite) return false;
          if (
            localView !== 'all' &&
            localView !== 'favorites' &&
            localView !== 'recent' &&
            b.folderId !== localView
          ) {
            return false;
          }
        }
        if (showDuplicatesOnly) {
          const key = b.url.replace(/\/+$/, '').toLowerCase();
          if (!duplicateUrls.has(key)) return false;
        }
        if (q) {
          const pathText = getLocalFolderPath(b.folderId).join(' / ').toLowerCase();
          return (
            b.title.toLowerCase().includes(q) ||
            b.url.toLowerCase().includes(q) ||
            pathText.includes(q)
          );
        }
        return true;
      })
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [bookmarks, localView, search, showDuplicatesOnly, duplicateUrls, getLocalFolderPath]);

  const hasLegacyFlattenedImport = useMemo(
    () => folders.some((f) => f.name.toLowerCase() === 'chrome import' && !f.parentId),
    [folders]
  );

  const handleImportFromChrome = () => {
    if (!chromeIndex) return;
    const { newFolders, newBookmarks, skippedDuplicates } = buildHierarchicalDashboardImport(
      chromeIndex,
      folders,
      bookmarks
    );
    if (newFolders.length === 0 && newBookmarks.length === 0) {
      pushToast(
        skippedDuplicates > 0
          ? `All ${skippedDuplicates} Chrome bookmarks are already in your Dashboard.`
          : 'No Chrome bookmarks found to import.',
        'info'
      );
      return;
    }
    batchImportLocalBookmarks(newFolders, newBookmarks);
    pushToast(
      `Imported ${newBookmarks.length} bookmarks across ${newFolders.length} folders${
        skippedDuplicates > 0 ? ` (${skippedDuplicates} duplicates skipped)` : ''
      }.`,
      'success'
    );
    setSourceTab('local');
    if (newFolders[0]) setLocalView(newFolders[0].id);
  };

  const handleSaveBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = normalizeUrl(url);
    if (!safeUrl) {
      pushToast('Please enter a valid http/https URL.', 'error');
      return;
    }
    if (editingBm) {
      updateLocalBookmark(editingBm.id, {
        title: title.trim() || getDomainLabel(safeUrl),
        url: safeUrl,
        folderId,
      });
      pushToast('Bookmark updated.', 'success');
    } else {
      addLocalBookmark({
        title: title.trim() || getDomainLabel(safeUrl),
        url: safeUrl,
        folderId,
        favorite: false,
      });
      pushToast('Bookmark saved.', 'success');
    }
    setBmModal(false);
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ folders, bookmarks }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const dlUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = 'tabscape-bookmarks.json';
    a.click();
    URL.revokeObjectURL(dlUrl);
  };

  const handleImportJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.bookmarks)) throw new Error('Invalid bookmark file.');
      let count = 0;
      for (const b of parsed.bookmarks) {
        const safe = typeof b.url === 'string' ? normalizeUrl(b.url) : null;
        if (!safe) continue;
        addLocalBookmark({
          title: typeof b.title === 'string' ? b.title : getDomainLabel(safe),
          url: safe,
          folderId: folders[0]?.id ?? 'bf_general',
          favorite: Boolean(b.favorite),
        });
        count++;
      }
      pushToast(`Imported ${count} bookmarks.`, 'success');
    } catch {
      pushToast('Invalid bookmark JSON file.', 'error');
    }
  };

  const activeChromeChildren = activeChromeFolder?.children ?? [];
  const rootFoldersOnly = useMemo(() => folders.filter((f) => !f.parentId), [folders]);

  const localBreadcrumbs = useMemo(() => {
    if (localView === 'all' || localView === 'favorites' || localView === 'recent') return [];
    const trail: LocalBookmarkFolder[] = [];
    let cur: string | null | undefined = localView;
    let guard = 0;
    while (cur && guard < 12) {
      const f = localFolderMap.get(cur);
      if (!f) break;
      trail.unshift(f);
      cur = f.parentId;
      guard += 1;
    }
    return trail;
  }, [localView, localFolderMap]);

  return (
    <section
      aria-label="Bookmark Manager"
      className="w-full h-[calc(100dvh-6.25rem)] min-h-[460px] max-h-[840px] rounded-[28px] border backdrop-blur-md flex flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--ts-surface-primary)',
        borderColor: 'var(--ts-border)',
        boxShadow: 'var(--ts-surface-highlight), var(--ts-shadow-elevated)',
        color: 'var(--ts-fg-primary)',
      }}
      data-testid="bookmarks-view"
    >
      {/* Sticky Header Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b shrink-0"
        style={{ borderColor: 'var(--ts-divider)' }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg sm:text-xl font-bold font-ts-jakarta flex items-center gap-2 leading-[1.4] pb-0.5">
            <Bookmark className="w-5 h-5" style={{ color: 'var(--ts-primary)' }} />
            <span>Bookmarks</span>
          </h2>

          {/* Clear Chrome vs Dashboard Tab Separation */}
          <div
            className="inline-flex p-1 rounded-full border text-xs font-semibold"
            style={{
              borderColor: 'var(--ts-border)',
              backgroundColor: 'var(--ts-surface-secondary)',
            }}
            role="tablist"
            aria-label="Bookmark source"
          >
            <button
              type="button"
              role="tab"
              aria-selected={sourceTab === 'chrome'}
              onClick={() => {
                setSourceTab('chrome');
                setSearch('');
              }}
              className="px-3.5 py-1.5 rounded-full transition-colors cursor-pointer leading-[1.3]"
              style={
                sourceTab === 'chrome'
                  ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                  : { color: 'var(--ts-fg-secondary)' }
              }
              data-testid="bookmarks-tab-chrome"
            >
              Chrome {chromeIndex ? `(${chromeIndex.totalBookmarks})` : ''}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceTab === 'local'}
              onClick={() => {
                setSourceTab('local');
                setSearch('');
              }}
              className="px-3.5 py-1.5 rounded-full transition-colors cursor-pointer leading-[1.3]"
              style={
                sourceTab === 'local'
                  ? { backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }
                  : { color: 'var(--ts-fg-secondary)' }
              }
              data-testid="bookmarks-tab-dashboard"
            >
              Dashboard ({bookmarks.length})
            </button>
          </div>
        </div>

        {/* Search + View Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-2 px-3.5 py-2 rounded-full border"
            style={{
              borderColor: 'var(--ts-border)',
              backgroundColor: 'var(--ts-surface-secondary)',
            }}
          >
            <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--ts-fg-muted)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleLimit(80);
              }}
              placeholder={
                sourceTab === 'chrome' ? 'Search Chrome folders & links…' : 'Search Dashboard bookmarks…'
              }
              aria-label="Search bookmarks"
              className="ts-bare-input text-[13px] w-44 sm:w-56"
              data-testid="bookmarks-search-input"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear bookmark search"
                className="p-0.5 rounded-full ts-interactive cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {sourceTab === 'local' && duplicateUrls.size > 0 && (
            <button
              type="button"
              onClick={() => setShowDuplicatesOnly((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
              style={{
                borderColor: showDuplicatesOnly ? '#F59E0B' : 'var(--ts-border)',
                backgroundColor: showDuplicatesOnly ? 'rgba(245, 158, 11, 0.14)' : 'transparent',
              }}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              <span>Duplicates ({duplicateUrls.size})</span>
            </button>
          )}

          <Tooltip content={layout === 'grid' ? 'Switch to List view' : 'Switch to Grid view'}>
            <button
              type="button"
              onClick={() => setLayout(layout === 'grid' ? 'list' : 'grid')}
              aria-label="Toggle bookmark layout"
              className="p-2 rounded-full border ts-interactive cursor-pointer"
              style={{ borderColor: 'var(--ts-border)' }}
            >
              {layout === 'grid' ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
            </button>
          </Tooltip>

          {sourceTab === 'local' && (
            <>
              <Tooltip content="Export Dashboard Bookmarks JSON">
                <button
                  type="button"
                  onClick={handleExportJson}
                  aria-label="Export Bookmarks JSON"
                  className="p-2 rounded-full border ts-interactive cursor-pointer"
                  style={{ borderColor: 'var(--ts-border)' }}
                >
                  <Download className="w-4 h-4" />
                </button>
              </Tooltip>

              <Tooltip content="Import Bookmarks JSON">
                <label
                  aria-label="Import Bookmarks JSON"
                  className="p-2 rounded-full border ts-interactive cursor-pointer inline-flex items-center"
                  style={{ borderColor: 'var(--ts-border)' }}
                >
                  <Upload className="w-4 h-4" />
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => handleImportJson(e.target.files?.[0])}
                  />
                </label>
              </Tooltip>

              <button
                type="button"
                onClick={() => {
                  setEditingBm(null);
                  setTitle('');
                  setUrl('');
                  setFolderId(
                    localView !== 'all' && localView !== 'favorites' && localView !== 'recent'
                      ? localView
                      : folders[0]?.id ?? 'bf_general'
                  );
                  setBmModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--ts-primary)',
                  color: 'var(--ts-primary-fg)',
                }}
              >
                <Plus className="w-4 h-4" />
                <span>Add Bookmark</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Split Workspace (Scrolls internally; never forces page scroll) */}
      {sourceTab === 'chrome' && !chromeGranted ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-10 gap-3.5">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center"
            style={{ backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }}
          >
            <FolderOpen className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold font-ts-jakarta leading-[1.4] pb-0.5">
            Browse Your Native Chrome Bookmarks
          </h3>
          <p className="text-[13px] max-w-md leading-relaxed" style={{ color: 'var(--ts-fg-muted)' }}>
            View your Bookmark Bar, Other Bookmarks, and nested folders in their exact original
            hierarchy with real-time sync. Tabscape never modifies or reorganizes your Chrome
            bookmarks automatically.
          </p>
          <button
            type="button"
            onClick={async () => {
              const ok = await requestPermission('bookmarks');
              if (ok) {
                setChromeGranted(true);
                await loadChromeBookmarks();
              } else {
                pushToast('Bookmark permission was not granted. Dashboard bookmarks remain ready.', 'info');
              }
            }}
            className="mt-1 px-5 py-2.5 rounded-full text-[13px] font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }}
          >
            Connect Chrome Bookmarks
          </button>
        </div>
      ) : (
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[240px_1fr]">
          {/* Left Navigation Rail (Independent Scroll) */}
          <aside
            className="border-b md:border-b-0 md:border-r p-3.5 overflow-y-auto space-y-1.5"
            style={{ borderColor: 'var(--ts-divider)' }}
          >
            {sourceTab === 'chrome' && chromeIndex ? (
              <>
                <div
                  className="px-2.5 pt-1 pb-1.5 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--ts-fg-muted)' }}
                >
                  Chrome Roots
                </div>
                {chromeIndex.roots.map((root) => {
                  const active = chromeBreadcrumbs[0]?.id === root.id && !search.trim();
                  const stats = getDirectFolderStats(root);
                  return (
                    <button
                      key={root.id}
                      type="button"
                      onClick={() => {
                        setChromeFolderId(root.id);
                        setSearch('');
                        setVisibleLimit(80);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ts-menu-item"
                      style={
                        active
                          ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                          : undefined
                      }
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Folder className="w-4 h-4 shrink-0" />
                        <span className="truncate leading-[1.35]">{root.title}</span>
                      </span>
                      <span className="text-[11px] tabular-nums opacity-65 shrink-0">
                        {stats.total}
                      </span>
                    </button>
                  );
                })}

                <div
                  className="mt-4 pt-3.5 border-t space-y-2 px-1"
                  style={{ borderColor: 'var(--ts-divider)' }}
                >
                  <div className="text-[11px] leading-relaxed" style={{ color: 'var(--ts-fg-muted)' }}>
                    Live sync active · {chromeIndex.totalFolders} folders,{' '}
                    {chromeIndex.totalBookmarks} links.
                  </div>
                  <button
                    type="button"
                    onClick={handleImportFromChrome}
                    className="w-full py-2 px-3 rounded-xl text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--ts-accent-soft)',
                      color: 'var(--ts-accent)',
                    }}
                  >
                    {hasLegacyFlattenedImport
                      ? 'Re-import Hierarchy to Dashboard'
                      : 'Copy Hierarchy to Dashboard'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadChromeBookmarks()}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border text-xs font-medium ts-interactive cursor-pointer"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh Tree</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                {[
                  { id: 'all', name: 'All Bookmarks', color: 'var(--ts-primary)' },
                  { id: 'favorites', name: 'Favorites', color: '#F59E0B' },
                  { id: 'recent', name: 'Recently Added', color: '#38BDF8' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setLocalView(f.id);
                      setSearch('');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ts-menu-item"
                    style={
                      localView === f.id && !search.trim()
                        ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                        : undefined
                    }
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: f.color }} />
                    <span className="truncate leading-[1.35]">{f.name}</span>
                  </button>
                ))}

                <div
                  className="pt-3 pb-1 px-2.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--ts-fg-muted)' }}
                >
                  <span>Folders</span>
                  <Tooltip content="New folder">
                    <button
                      type="button"
                      onClick={() => setNewFolderOpen(true)}
                      aria-label="Create bookmark folder"
                      className="p-1 rounded-lg ts-interactive cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                    </button>
                  </Tooltip>
                </div>

                {rootFoldersOnly.map((f) => {
                  const childCount =
                    bookmarks.filter((b) => b.folderId === f.id).length +
                    folders.filter((sub) => sub.parentId === f.id).length;
                  const active = localView === f.id && !search.trim();
                  return (
                    <div
                      key={f.id}
                      className="group flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium transition-colors"
                      style={
                        active
                          ? { backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)', fontWeight: 600 }
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setLocalView(f.id);
                          setSearch('');
                        }}
                        className="flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <Folder className="w-4 h-4 shrink-0" style={{ color: f.color }} />
                        <span className="truncate leading-[1.35]">{f.name}</span>
                      </button>
                      <span className="text-[11px] tabular-nums opacity-55 mr-1 group-hover:hidden">
                        {childCount}
                      </span>
                      <div className="hidden group-hover:flex items-center gap-1 shrink-0">
                        <input
                          type="color"
                          value={f.color}
                          onChange={(e) => updateLocalBookmarkFolder(f.id, { color: e.target.value })}
                          title="Folder color"
                          className="w-4 h-4 rounded cursor-pointer border-0"
                        />
                        {f.id !== 'bf_general' && (
                          <button
                            type="button"
                            onClick={() => deleteLocalBookmarkFolder(f.id)}
                            aria-label={`Delete folder ${f.name}`}
                            className="p-0.5 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </aside>

          {/* Right Content Pane: Breadcrumbs + Scrollable Hierarchy / Results */}
          <div className="flex flex-col min-h-0">
            {/* Folder Navigation & Breadcrumb Sub-Bar */}
            <div
              className="flex items-center justify-between gap-2 px-5 py-2.5 border-b shrink-0"
              style={{
                borderColor: 'var(--ts-divider)',
                backgroundColor: 'var(--ts-surface-secondary)',
              }}
            >
              {search.trim() ? (
                <div className="flex items-center justify-between w-full text-xs">
                  <span style={{ color: 'var(--ts-fg-secondary)' }}>
                    Search results for <strong style={{ color: 'var(--ts-fg-primary)' }}>&ldquo;{search}&rdquo;</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="font-semibold hover:underline cursor-pointer"
                    style={{ color: 'var(--ts-accent)' }}
                  >
                    Return to folder
                  </button>
                </div>
              ) : sourceTab === 'chrome' && activeChromeFolder ? (
                <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar">
                  {chromeBreadcrumbs.length > 1 && (
                    <Tooltip content="Up one folder">
                      <button
                        type="button"
                        onClick={() => {
                          const parent = chromeBreadcrumbs[chromeBreadcrumbs.length - 2];
                          if (parent) setChromeFolderId(parent.id);
                        }}
                        aria-label="Back to parent folder"
                        className="p-1.5 rounded-lg ts-interactive cursor-pointer shrink-0 mr-1"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    </Tooltip>
                  )}
                  <nav aria-label="Chrome bookmark breadcrumb" className="flex items-center gap-1 text-[13px] min-w-0">
                    {chromeBreadcrumbs.map((crumb, idx) => {
                      const isLast = idx === chromeBreadcrumbs.length - 1;
                      return (
                        <React.Fragment key={crumb.id}>
                          {idx > 0 && (
                            <ChevronRight className="w-3.5 h-3.5 opacity-45 shrink-0" />
                          )}
                          <button
                            type="button"
                            onClick={() => setChromeFolderId(crumb.id)}
                            className={`px-2 py-0.5 rounded-lg whitespace-nowrap leading-[1.35] cursor-pointer ${
                              isLast ? 'font-semibold' : 'ts-interactive'
                            }`}
                            style={{
                              color: isLast ? 'var(--ts-fg-primary)' : 'var(--ts-fg-muted)',
                            }}
                          >
                            {crumb.title}
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </nav>
                  <span
                    className="ml-auto text-xs tabular-nums shrink-0 pl-2"
                    style={{ color: 'var(--ts-fg-muted)' }}
                  >
                    {activeChromeChildren.length} {activeChromeChildren.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  {localBreadcrumbs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const parent = localBreadcrumbs[localBreadcrumbs.length - 2];
                        if (parent) setLocalView(parent.id);
                      }}
                      aria-label="Back to parent folder"
                      className="p-1.5 rounded-lg ts-interactive cursor-pointer shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  )}
                  <span className="text-[13px] font-semibold leading-[1.35] truncate">
                    {localBreadcrumbs.length > 0
                      ? localBreadcrumbs.map((f) => f.name).join(' / ')
                      : localView === 'favorites'
                      ? 'Favorites'
                      : localView === 'recent'
                      ? 'Recently Added'
                      : 'All Dashboard Bookmarks'}
                  </span>
                  <span
                    className="ml-auto text-xs tabular-nums shrink-0"
                    style={{ color: 'var(--ts-fg-muted)' }}
                  >
                    {filteredLocal.length + localSubfoldersOfView.length} items
                  </span>
                </div>
              )}
            </div>

            {/* Scrollable Items Container */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3">
              {/* CHROME SEARCH RESULTS (with Folder Path + Jump-to-Folder) */}
              {sourceTab === 'chrome' && search.trim() ? (
                chromeSearchHits.length === 0 ? (
                  <div className="py-12 text-center text-[13px]" style={{ color: 'var(--ts-fg-muted)' }}>
                    No Chrome bookmarks or folders match &ldquo;{search}&rdquo;.
                  </div>
                ) : (
                  <div
                    className={
                      layout === 'grid'
                        ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5'
                        : 'flex flex-col gap-1.5'
                    }
                  >
                    {chromeSearchHits.slice(0, visibleLimit).map((hit) =>
                      hit.isFolder ? (
                        <button
                          key={hit.node.id}
                          type="button"
                          onClick={() => {
                            setChromeFolderId(hit.node.id);
                            setSearch('');
                          }}
                          className="group flex items-center gap-3 p-3 rounded-2xl border text-left ts-interactive cursor-pointer"
                          style={{
                            backgroundColor: 'var(--ts-surface-secondary)',
                            borderColor: 'var(--ts-border)',
                          }}
                        >
                          <span
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: 'var(--ts-accent-soft)', color: 'var(--ts-accent)' }}
                          >
                            <Folder className="w-5 h-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-semibold truncate leading-[1.35]">
                              {hit.node.title}
                            </div>
                            <div
                              className="text-[11.5px] truncate leading-[1.35] mt-0.5"
                              style={{ color: 'var(--ts-fg-muted)' }}
                            >
                              {hit.folderPath.join(' / ')}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 opacity-45 shrink-0" />
                        </button>
                      ) : (
                        <div
                          key={hit.node.id}
                          className="group flex items-center justify-between gap-2.5 p-3 rounded-2xl border transition-colors"
                          style={{
                            backgroundColor: 'var(--ts-surface-elevated)',
                            borderColor: 'var(--ts-border)',
                          }}
                        >
                          <a
                            href={hit.node.url}
                            target={openLinksInNewTab ? '_blank' : '_self'}
                            rel={openLinksInNewTab ? 'noopener noreferrer' : undefined}
                            title={hit.node.title}
                            className="flex items-center gap-3 min-w-0 flex-1 no-underline text-inherit"
                          >
                            <AppIcon
                              title={hit.node.title}
                              url={hit.node.url!}
                              size="sm"
                              shape="rounded"
                              isDarkSurface={isDarkSurface}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-[13px] font-semibold truncate leading-[1.35]">
                                {hit.node.title}
                              </div>
                              <div
                                className="text-[11.5px] truncate leading-[1.35] mt-0.5"
                                style={{ color: 'var(--ts-fg-muted)' }}
                              >
                                {hit.folderPath.join(' / ')}
                              </div>
                            </div>
                          </a>
                          <Tooltip content={`Open folder: ${hit.folderPath.join(' / ')}`}>
                            <button
                              type="button"
                              onClick={() => {
                                setChromeFolderId(hit.parentFolderId);
                                setSearch('');
                              }}
                              aria-label={`Open folder for ${hit.node.title}`}
                              className="p-1.5 rounded-xl ts-interactive shrink-0 cursor-pointer"
                            >
                              <CornerUpRight className="w-3.5 h-3.5" />
                            </button>
                          </Tooltip>
                        </div>
                      )
                    )}
                  </div>
                )
              ) : sourceTab === 'chrome' && activeChromeFolder ? (
                /* CHROME HIERARCHICAL FOLDER BROWSER (exact original order: links + subfolders) */
                activeChromeChildren.length === 0 ? (
                  <div className="py-14 flex flex-col items-center justify-center text-center gap-2">
                    <FolderOpen className="w-9 h-9 opacity-35" />
                    <div className="text-[13.5px] font-semibold">This folder is empty</div>
                    <p className="text-xs" style={{ color: 'var(--ts-fg-muted)' }}>
                      Bookmarks added to &ldquo;{activeChromeFolder.title}&rdquo; in Chrome will
                      appear here automatically.
                    </p>
                  </div>
                ) : (
                  <div
                    className={
                      layout === 'grid'
                        ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5'
                        : 'flex flex-col gap-1.5'
                    }
                    data-testid="chrome-bookmarks-list"
                  >
                    {activeChromeChildren.slice(0, visibleLimit).map((node) => {
                      if (!node.url) {
                        const stats = getDirectFolderStats(node);
                        return (
                          <button
                            key={node.id}
                            type="button"
                            onClick={() => {
                              setChromeFolderId(node.id);
                              setVisibleLimit(80);
                            }}
                            title={node.title}
                            className="group flex items-center justify-between gap-3 p-3 rounded-2xl border text-left transition-colors ts-interactive cursor-pointer"
                            style={{
                              backgroundColor: 'var(--ts-surface-secondary)',
                              borderColor: 'var(--ts-border)',
                            }}
                            data-testid={`chrome-folder-${node.id}`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span
                                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: 'var(--ts-accent-soft)',
                                  color: 'var(--ts-accent)',
                                }}
                              >
                                <Folder className="w-5 h-5" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-[13.5px] font-semibold truncate leading-[1.35]">
                                  {node.title}
                                </div>
                                <div
                                  className="text-[11.5px] leading-[1.35] mt-0.5"
                                  style={{ color: 'var(--ts-fg-muted)' }}
                                >
                                  {stats.total === 0
                                    ? 'Empty folder'
                                    : `${stats.total} ${stats.total === 1 ? 'item' : 'items'}`}
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 opacity-45 group-hover:opacity-90 shrink-0" />
                          </button>
                        );
                      }

                      return (
                        <a
                          key={node.id}
                          href={node.url}
                          target={openLinksInNewTab ? '_blank' : '_self'}
                          rel={openLinksInNewTab ? 'noopener noreferrer' : undefined}
                          title={node.title}
                          className="group flex items-center gap-3 p-3 rounded-2xl border no-underline text-inherit transition-colors ts-interactive"
                          style={{
                            backgroundColor: 'var(--ts-surface-elevated)',
                            borderColor: 'var(--ts-border)',
                          }}
                          data-testid={`chrome-link-${node.id}`}
                        >
                          <AppIcon
                            title={node.title}
                            url={node.url}
                            size="sm"
                            shape="rounded"
                            isDarkSurface={isDarkSurface}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-[13.5px] font-medium truncate leading-[1.35]">
                              {node.title}
                            </div>
                            <div
                              className="text-[11.5px] truncate leading-[1.35] mt-0.5"
                              style={{ color: 'var(--ts-fg-muted)' }}
                            >
                              {getDomainLabel(node.url)}
                            </div>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                )
              ) : (
                /* DASHBOARD BOOKMARKS (with nested subfolder support & path search) */
                filteredLocal.length === 0 && localSubfoldersOfView.length === 0 ? (
                  <div className="py-14 text-center text-[13px]" style={{ color: 'var(--ts-fg-muted)' }}>
                    {search.trim()
                      ? `No Dashboard bookmarks match "${search}".`
                      : 'No bookmarks in this folder yet.'}
                  </div>
                ) : (
                  <div
                    className={
                      layout === 'grid'
                        ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5'
                        : 'flex flex-col gap-1.5'
                    }
                  >
                    {localSubfoldersOfView.map((sub) => {
                      const cnt =
                        bookmarks.filter((b) => b.folderId === sub.id).length +
                        folders.filter((c) => c.parentId === sub.id).length;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setLocalView(sub.id)}
                          className="group flex items-center justify-between gap-3 p-3 rounded-2xl border text-left ts-interactive cursor-pointer"
                          style={{
                            backgroundColor: 'var(--ts-surface-secondary)',
                            borderColor: 'var(--ts-border)',
                          }}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span
                              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                              style={{ backgroundColor: `${sub.color}22`, color: sub.color }}
                            >
                              <Folder className="w-5 h-5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-[13.5px] font-semibold truncate leading-[1.35]">
                                {sub.name}
                              </div>
                              <div
                                className="text-[11.5px] leading-[1.35] mt-0.5"
                                style={{ color: 'var(--ts-fg-muted)' }}
                              >
                                {cnt} {cnt === 1 ? 'item' : 'items'}
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 opacity-45 shrink-0" />
                        </button>
                      );
                    })}

                    {filteredLocal.slice(0, visibleLimit).map((bm) => {
                      const pathLabel = getLocalFolderPath(bm.folderId).join(' / ');
                      return (
                        <div
                          key={bm.id}
                          className="group flex items-center justify-between gap-2.5 p-3 rounded-2xl border transition-colors"
                          style={{
                            backgroundColor: 'var(--ts-surface-elevated)',
                            borderColor: 'var(--ts-border)',
                          }}
                        >
                          <a
                            href={bm.url}
                            target={openLinksInNewTab ? '_blank' : '_self'}
                            rel={openLinksInNewTab ? 'noopener noreferrer' : undefined}
                            title={bm.title}
                            className="flex items-center gap-3 min-w-0 flex-1 no-underline text-inherit"
                          >
                            <AppIcon
                              title={bm.title}
                              url={bm.url}
                              size="sm"
                              shape="rounded"
                              isDarkSurface={isDarkSurface}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-[13.5px] font-medium truncate leading-[1.35]">
                                {bm.title}
                              </div>
                              <div
                                className="text-[11.5px] truncate leading-[1.35] mt-0.5"
                                style={{ color: 'var(--ts-fg-muted)' }}
                              >
                                {search.trim() && pathLabel
                                  ? `${pathLabel} · ${getDomainLabel(bm.url)}`
                                  : getDomainLabel(bm.url)}
                              </div>
                            </div>
                          </a>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateLocalBookmark(bm.id, { favorite: !bm.favorite })}
                              aria-label="Favorite bookmark"
                              className={`p-1.5 rounded-lg ts-interactive cursor-pointer ${
                                bm.favorite
                                  ? 'opacity-100'
                                  : 'opacity-0 group-hover:opacity-80 focus-visible:opacity-100'
                              }`}
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  bm.favorite ? 'fill-amber-400 text-amber-400' : ''
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBm(bm);
                                setTitle(bm.title);
                                setUrl(bm.url);
                                setFolderId(bm.folderId);
                                setBmModal(true);
                              }}
                              aria-label={`Edit ${bm.title}`}
                              className="opacity-0 group-hover:opacity-80 focus-visible:opacity-100 p-1.5 rounded-lg ts-interactive cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteLocalBookmark(bm.id)}
                              aria-label={`Delete ${bm.title}`}
                              className="opacity-0 group-hover:opacity-80 focus-visible:opacity-100 p-1.5 rounded-lg hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}

              {/* Windowed pagination for very large collections */}
              {((sourceTab === 'chrome' && !search.trim() && activeChromeChildren.length > visibleLimit) ||
                (sourceTab === 'local' && filteredLocal.length > visibleLimit)) && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((v) => v + 80)}
                    className="px-4 py-2 rounded-full text-xs font-semibold border ts-interactive cursor-pointer"
                    style={{ borderColor: 'var(--ts-border)' }}
                  >
                    Load more items
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Bookmark Modal */}
      <Modal
        open={bmModal}
        onClose={() => setBmModal(false)}
        title={editingBm ? 'Edit Bookmark' : 'Add Bookmark'}
      >
        <form onSubmit={handleSaveBookmark} className="space-y-3">
          <label className="block text-xs font-semibold">
            Title
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Site title"
              className="mt-1 w-full px-3 py-2 text-sm ts-input"
            />
          </label>
          <label className="block text-xs font-semibold">
            URL
            <input
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="mt-1 w-full px-3 py-2 text-sm ts-input"
            />
          </label>
          <label className="block text-xs font-semibold">
            Folder
            <select
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm ts-select"
            >
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {getLocalFolderPath(f.id).join(' / ')}
                </option>
              ))}
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBmModal(false)}
              className="px-4 py-2 rounded-full text-xs font-semibold border ts-interactive cursor-pointer"
              style={{ borderColor: 'var(--ts-border)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }}
            >
              Save
            </button>
          </div>
        </form>
      </Modal>

      {/* New Folder Modal */}
      <Modal
        open={newFolderOpen}
        onClose={() => setNewFolderOpen(false)}
        title="New Bookmark Folder"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newFolderName.trim()) return;
            addLocalBookmarkFolder({
              name: newFolderName.trim(),
              color: newFolderColor,
              parentId:
                localView !== 'all' && localView !== 'favorites' && localView !== 'recent'
                  ? localView
                  : null,
            });
            setNewFolderName('');
            setNewFolderOpen(false);
          }}
          className="space-y-4"
        >
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={newFolderColor}
              onChange={(e) => setNewFolderColor(e.target.value)}
              className="w-10 h-10 rounded-xl cursor-pointer border-0"
            />
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name…"
              className="flex-1 px-3 py-2 text-sm ts-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--ts-primary)', color: 'var(--ts-primary-fg)' }}
            >
              Create Folder
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
};
