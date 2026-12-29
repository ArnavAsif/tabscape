import type { MediaRecord } from '@/types';
import { createId } from '@/utils/helpers';

const DB_NAME = 'tabscape_media_db';
const DB_VERSION = 1;
const STORE_MEDIA = 'media';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        const store = db.createObjectStore(STORE_MEDIA, { keyPath: 'id' });
        store.createIndex('kind', 'kind', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Failed to open IndexedDB'));
    };
  });
  return dbPromise;
}

export function resetDbConnectionForTests(): void {
  dbPromise = null;
}

export async function saveMediaBlob(params: {
  id?: string;
  kind: MediaRecord['kind'];
  name: string;
  blob: Blob;
  maxSizeMb?: number;
}): Promise<MediaRecord> {
  const maxBytes = (params.maxSizeMb ?? 80) * 1024 * 1024;
  if (params.blob.size > maxBytes) {
    throw new Error(
      `File exceeds the configured upload limit of ${params.maxSizeMb ?? 80} MB.`
    );
  }
  const db = await openDb();
  const record: MediaRecord = {
    id: params.id ?? createId(params.kind),
    kind: params.kind,
    name: params.name,
    mimeType: params.blob.type || 'application/octet-stream',
    size: params.blob.size,
    createdAt: Date.now(),
    blob: params.blob,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    const store = tx.objectStore(STORE_MEDIA);
    const req = store.put(record);
    req.onsuccess = () => resolve(record);
    req.onerror = () => {
      const err = req.error;
      if (err && err.name === 'QuotaExceededError') {
        reject(new Error('Browser storage quota exceeded. Delete unused media and try again.'));
      } else {
        reject(err ?? new Error('Failed to save media to IndexedDB'));
      }
    };
  });
}

export async function getMediaRecord(id: string): Promise<MediaRecord | null> {
  if (!id) return null;
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readonly');
      const req = tx.objectStore(STORE_MEDIA).get(id);
      req.onsuccess = () => resolve((req.result as MediaRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function listMediaRecords(kind?: MediaRecord['kind']): Promise<Omit<MediaRecord, 'blob'>[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readonly');
      const store = tx.objectStore(STORE_MEDIA);
      const source = kind ? store.index('kind').getAll(kind) : store.getAll();
      source.onsuccess = () => {
        const rows = (source.result as MediaRecord[]) ?? [];
        resolve(
          rows
            .map(({ blob: _blob, ...meta }) => meta)
            .sort((a, b) => b.createdAt - a.createdAt)
        );
      };
      source.onerror = () => reject(source.error);
    });
  } catch {
    return [];
  }
}

export async function deleteMediaRecord(id: string): Promise<void> {
  if (!id) return;
  revokeManagedUrl(id);
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    const req = tx.objectStore(STORE_MEDIA).delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function clearAllMedia(): Promise<void> {
  revokeAllManagedUrls();
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    const req = tx.objectStore(STORE_MEDIA).clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getMediaStorageUsage(): Promise<{
  totalBytes: number;
  count: number;
  byKind: Record<string, number>;
  quotaBytes: number | null;
  usageBytes: number | null;
}> {
  const list = await listMediaRecords();
  const byKind: Record<string, number> = {};
  let totalBytes = 0;
  for (const item of list) {
    totalBytes += item.size;
    byKind[item.kind] = (byKind[item.kind] ?? 0) + item.size;
  }
  let quotaBytes: number | null = null;
  let usageBytes: number | null = null;
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      quotaBytes = est.quota ?? null;
      usageBytes = est.usage ?? null;
    } catch {
      // ignore
    }
  }
  return { totalBytes, count: list.length, byKind, quotaBytes, usageBytes };
}

// Reference-counted Object URL cache to prevent leaks across renders
const activeUrls = new Map<string, { url: string; refs: number }>();

export async function acquireMediaObjectUrl(id: string): Promise<string | null> {
  const existing = activeUrls.get(id);
  if (existing) {
    existing.refs += 1;
    return existing.url;
  }
  const rec = await getMediaRecord(id);
  if (!rec) return null;
  const url = URL.createObjectURL(rec.blob);
  activeUrls.set(id, { url, refs: 1 });
  return url;
}

export function releaseMediaObjectUrl(id: string): void {
  const existing = activeUrls.get(id);
  if (!existing) return;
  existing.refs -= 1;
  if (existing.refs <= 0) {
    URL.revokeObjectURL(existing.url);
    activeUrls.delete(id);
  }
}

export function revokeManagedUrl(id: string): void {
  const existing = activeUrls.get(id);
  if (existing) {
    URL.revokeObjectURL(existing.url);
    activeUrls.delete(id);
  }
}

export function revokeAllManagedUrls(): void {
  for (const entry of activeUrls.values()) {
    URL.revokeObjectURL(entry.url);
  }
  activeUrls.clear();
}

/**
 * Optionally downscale very large images (> 2560px) to WebP/JPEG for snappy New Tab rendering.
 * Preserves GIF animations without flattening.
 */
export async function optimizeImageFile(file: File): Promise<Blob> {
  const allowed = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/avif',
    'image/gif',
  ];
  if (file.type && !allowed.includes(file.type.toLowerCase())) {
    throw new Error('Unsupported image format. Please use JPG, PNG, WebP, AVIF, or GIF.');
  }
  if (file.type === 'image/gif' || typeof createImageBitmap === 'undefined') {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 2560;
    if (bitmap.width <= maxDim && bitmap.height <= maxDim && file.size <= 3.5 * 1024 * 1024) {
      bitmap.close();
      return file;
    }
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const optimized = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', 0.88)
    );
    return optimized && optimized.size < file.size ? optimized : file;
  } catch {
    return file;
  }
}

/**
 * Generates a static WebP/JPEG poster frame from an uploaded video file for instant first paint & Eco Mode.
 */
export async function extractVideoPoster(file: File): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  const video = document.createElement('video');
  const url = URL.createObjectURL(file);
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error('Video metadata timeout')), 6000);
      video.onloadeddata = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('Unsupported video codec or corrupted video file.'));
      };
    });

    if (video.duration && Number.isFinite(video.duration)) {
      video.currentTime = Math.min(0.5, video.duration / 4);
      await new Promise<void>((resolve) => {
        const done = () => resolve();
        video.onseeked = done;
        window.setTimeout(done, 800);
      });
    }

    const w = Math.min(1280, video.videoWidth || 1280);
    const h = Math.round((w / (video.videoWidth || 16)) * (video.videoHeight || 9)) || 720;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, w, h);
    return await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', 0.82)
    );
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

export async function exportAllMediaAsJson(): Promise<
  Array<{ id: string; kind: MediaRecord['kind']; name: string; mimeType: string; dataBase64: string }>
> {
  const db = await openDb();
  const rows = await new Promise<MediaRecord[]>((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readonly');
    const req = tx.objectStore(STORE_MEDIA).getAll();
    req.onsuccess = () => resolve((req.result as MediaRecord[]) ?? []);
    req.onerror = () => reject(req.error);
  });

  const out: Array<{
    id: string;
    kind: MediaRecord['kind'];
    name: string;
    mimeType: string;
    dataBase64: string;
  }> = [];

  for (const row of rows) {
    const buf = await row.blob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    out.push({
      id: row.id,
      kind: row.kind,
      name: row.name,
      mimeType: row.mimeType,
      dataBase64: btoa(binary),
    });
  }
  return out;
}

export async function importMediaFromJson(
  items: Array<{ id: string; kind: MediaRecord['kind']; name: string; mimeType: string; dataBase64: string }>
): Promise<void> {
  for (const item of items) {
    if (!item || typeof item.dataBase64 !== 'string') continue;
    const binary = atob(item.dataBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: item.mimeType || 'application/octet-stream' });
    await saveMediaBlob({
      id: item.id,
      kind: item.kind,
      name: item.name,
      blob,
      maxSizeMb: 250,
    });
  }
}
