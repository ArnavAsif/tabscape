import type { LocalBookmark, LocalBookmarkFolder } from '@/types';
import { createId } from '@/utils/helpers';
import { normalizeUrl } from '@/utils/url';

export interface ChromeBookmarkNode {
  id: string;
  parentId: string | null;
  title: string;
  url?: string;
  index?: number;
  dateAdded?: number;
  children?: ChromeBookmarkNode[];
}

export interface ChromeBookmarkTreeIndex {
  /** Top-level Chrome roots such as Bookmarks Bar, Other Bookmarks, Mobile Bookmarks */
  roots: ChromeBookmarkNode[];
  byId: Map<string, ChromeBookmarkNode>;
  /** Full ancestor folder IDs from root folder down to this node */
  ancestorIdsById: Map<string, string[]>;
  totalBookmarks: number;
  totalFolders: number;
}

export interface ChromeBookmarkSearchHit {
  node: ChromeBookmarkNode;
  isFolder: boolean;
  /** Folder ID that directly contains this node (or the node's own ID if folder) */
  parentFolderId: string;
  /** Breadcrumb folder titles leading to this item, e.g. ["Bookmarks Bar", "UI Components"] */
  folderPath: string[];
}

function cloneNode(raw: chrome.bookmarks.BookmarkTreeNode): ChromeBookmarkNode {
  const isLink = typeof raw.url === 'string' && raw.url.length > 0;
  return {
    id: raw.id,
    parentId: raw.parentId ?? null,
    title: raw.title || (isLink ? raw.url! : 'Untitled Folder'),
    url: isLink ? raw.url : undefined,
    index: raw.index,
    dateAdded: raw.dateAdded,
    children: Array.isArray(raw.children) ? raw.children.map(cloneNode) : isLink ? undefined : [],
  };
}

/**
 * Builds an indexed hierarchical Chrome bookmark tree without flattening.
 * Preserves standalone links, Bookmark Bar folders, nested subfolders, empty folders,
 * exact original ordering, parent IDs, and node IDs.
 */
export function buildChromeBookmarkIndex(
  rawTree: chrome.bookmarks.BookmarkTreeNode[]
): ChromeBookmarkTreeIndex {
  const byId = new Map<string, ChromeBookmarkNode>();
  const ancestorIdsById = new Map<string, string[]>();
  let totalBookmarks = 0;
  let totalFolders = 0;

  // Chrome's getTree() returns a single invisible root node (id "0") whose children
  // are "Bookmarks Bar", "Other Bookmarks", "Mobile Bookmarks", etc.
  const topRaw =
    rawTree.length === 1 && Array.isArray(rawTree[0]?.children)
      ? rawTree[0]!.children!
      : rawTree;
  const roots = topRaw.map(cloneNode);

  const walk = (node: ChromeBookmarkNode, ancestors: string[]) => {
    byId.set(node.id, node);
    const chain = [...ancestors, node.id];
    ancestorIdsById.set(node.id, chain);
    if (node.url) {
      totalBookmarks += 1;
    } else {
      totalFolders += 1;
      for (const child of node.children ?? []) {
        walk(child, chain);
      }
    }
  };

  for (const r of roots) {
    walk(r, []);
  }

  return {
    roots,
    byId,
    ancestorIdsById,
    totalBookmarks,
    totalFolders,
  };
}

/** Count direct items (links + subfolders) inside a folder node */
export function getDirectFolderStats(folder: ChromeBookmarkNode): {
  links: number;
  subfolders: number;
  total: number;
} {
  const children = folder.children ?? [];
  let links = 0;
  let subfolders = 0;
  for (const c of children) {
    if (c.url) links += 1;
    else subfolders += 1;
  }
  return { links, subfolders, total: children.length };
}

/** Return breadcrumb folder nodes from root to the given folderId */
export function getChromeBreadcrumbs(
  index: ChromeBookmarkTreeIndex,
  folderId: string
): ChromeBookmarkNode[] {
  const chain = index.ancestorIdsById.get(folderId) ?? [];
  const out: ChromeBookmarkNode[] = [];
  for (const id of chain) {
    const node = index.byId.get(id);
    if (node && !node.url) out.push(node);
  }
  return out;
}

/**
 * Searches matching bookmarks and folders across the hierarchical Chrome tree
 * WITHOUT flattening the primary browsing structure.
 * Every hit includes its full human-readable folder path and parent folder ID.
 */
export function searchChromeBookmarkIndex(
  index: ChromeBookmarkTreeIndex,
  rawQuery: string,
  limit = 120
): ChromeBookmarkSearchHit[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  const hits: ChromeBookmarkSearchHit[] = [];

  const visit = (node: ChromeBookmarkNode, pathTitles: string[], parentFolderId: string) => {
    if (hits.length >= limit) return;
    const isFolder = !node.url;
    const titleMatch = node.title.toLowerCase().includes(q);
    const urlMatch = node.url ? node.url.toLowerCase().includes(q) : false;

    if (titleMatch || urlMatch) {
      hits.push({
        node,
        isFolder,
        parentFolderId: isFolder ? parentFolderId : parentFolderId,
        folderPath: pathTitles,
      });
    }

    if (isFolder && node.children) {
      const nextPath = [...pathTitles, node.title];
      for (const child of node.children) {
        visit(child, nextPath, node.id);
        if (hits.length >= limit) return;
      }
    }
  };

  for (const root of index.roots) {
    for (const child of root.children ?? []) {
      visit(child, [root.title], root.id);
      if (hits.length >= limit) break;
    }
  }

  return hits;
}

/**
 * Safely converts a Chrome bookmark tree into hierarchical Dashboard folders & bookmarks
 * without flattening into one folder, without duplicating existing folders/bookmarks on repeat
 * imports, and without modifying or deleting any existing user data.
 */
export function buildHierarchicalDashboardImport(
  index: ChromeBookmarkTreeIndex,
  existingFolders: LocalBookmarkFolder[],
  existingBookmarks: LocalBookmark[]
): {
  newFolders: LocalBookmarkFolder[];
  newBookmarks: LocalBookmark[];
  skippedDuplicates: number;
} {
  const FOLDER_PALETTE = ['#38BDF8', '#818CF8', '#34D399', '#F59E0B', '#F472B6', '#FB923C'];
  const newFolders: LocalBookmarkFolder[] = [];
  const newBookmarks: LocalBookmark[] = [];
  let skippedDuplicates = 0;

  // Lookup existing folders by (parentId + normalized name) so repeated imports merge cleanly
  const folderMap = new Map<string, string>();
  for (const f of existingFolders) {
    const key = `${f.parentId ?? 'root'}::${f.name.trim().toLowerCase()}`;
    folderMap.set(key, f.id);
  }

  // Lookup existing bookmarks by (folderId + normalized url)
  const existingUrlByFolder = new Set<string>();
  for (const b of existingBookmarks) {
    existingUrlByFolder.add(`${b.folderId}::${b.url.replace(/\/+$/, '').toLowerCase()}`);
  }

  let colorIdx = 0;
  const ensureFolder = (name: string, parentId: string | null): string => {
    const cleanName = name.trim() || 'Imported Folder';
    const key = `${parentId ?? 'root'}::${cleanName.toLowerCase()}`;
    const existing = folderMap.get(key);
    if (existing) return existing;

    const id = createId('bf');
    const color = FOLDER_PALETTE[colorIdx % FOLDER_PALETTE.length]!;
    colorIdx += 1;
    newFolders.push({ id, name: cleanName, color, parentId });
    folderMap.set(key, id);
    return id;
  };

  const nowBase = Date.now();
  let seq = 0;

  const walkImport = (node: ChromeBookmarkNode, targetParentId: string | null) => {
    if (node.url) {
      const safeUrl = normalizeUrl(node.url);
      if (!safeUrl) return;
      const folderId = targetParentId ?? existingFolders[0]?.id ?? 'bf_general';
      const dedupeKey = `${folderId}::${safeUrl.replace(/\/+$/, '').toLowerCase()}`;
      if (existingUrlByFolder.has(dedupeKey)) {
        skippedDuplicates += 1;
        return;
      }
      existingUrlByFolder.add(dedupeKey);
      newBookmarks.push({
        id: createId('lb'),
        title: node.title || safeUrl,
        url: safeUrl,
        folderId,
        favorite: false,
        createdAt: node.dateAdded ?? nowBase - seq++,
      });
      return;
    }

    const thisFolderId = ensureFolder(node.title, targetParentId);
    for (const child of node.children ?? []) {
      walkImport(child, thisFolderId);
    }
  };

  for (const root of index.roots) {
    // Only create root container if it actually has children (skip empty Mobile Bookmarks, etc.)
    if (!root.children || root.children.length === 0) continue;
    const rootFolderId = ensureFolder(root.title, null);
    for (const child of root.children) {
      walkImport(child, rootFolderId);
    }
  }

  return { newFolders, newBookmarks, skippedDuplicates };
}

/**
 * Event-driven real-time Chrome bookmark tree synchronization.
 * Listens to all 7 official Chrome bookmark events, defers refreshes during bulk imports,
 * debounces rapid bursts, and cleanly unsubscribes on unmount.
 */
export function subscribeChromeBookmarks(
  onTreeChange: () => void
): () => void {
  if (typeof chrome === 'undefined' || !chrome.bookmarks) {
    return () => {};
  }

  let importing = false;
  let timer: number | null = null;

  const scheduleRefresh = () => {
    if (importing) return;
    if (timer !== null) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = null;
      onTreeChange();
    }, 90);
  };

  const onImportBegan = () => {
    importing = true;
  };
  const onImportEnded = () => {
    importing = false;
    scheduleRefresh();
  };

  chrome.bookmarks.onCreated?.addListener(scheduleRefresh);
  chrome.bookmarks.onRemoved?.addListener(scheduleRefresh);
  chrome.bookmarks.onChanged?.addListener(scheduleRefresh);
  chrome.bookmarks.onMoved?.addListener(scheduleRefresh);
  chrome.bookmarks.onChildrenReordered?.addListener(scheduleRefresh);
  chrome.bookmarks.onImportBegan?.addListener(onImportBegan);
  chrome.bookmarks.onImportEnded?.addListener(onImportEnded);

  return () => {
    if (timer !== null) window.clearTimeout(timer);
    chrome.bookmarks.onCreated?.removeListener(scheduleRefresh);
    chrome.bookmarks.onRemoved?.removeListener(scheduleRefresh);
    chrome.bookmarks.onChanged?.removeListener(scheduleRefresh);
    chrome.bookmarks.onMoved?.removeListener(scheduleRefresh);
    chrome.bookmarks.onChildrenReordered?.removeListener(scheduleRefresh);
    chrome.bookmarks.onImportBegan?.removeListener(onImportBegan);
    chrome.bookmarks.onImportEnded?.removeListener(onImportEnded);
  };
}
