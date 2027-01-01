import { getPublicSiteBaseUrl } from '../data/shiurim/mediaUrl';
import { SlideBackground } from '../data/slideBackgrounds';
import { ShiurDefinition } from '../types';
import { hasShiurThemeChanged } from './shiurTheme';

export interface SerializedShiur extends Omit<ShiurDefinition, 'getSlideBackground'> {
  slideBackgrounds: Record<string, SlideBackground>;
  defaultSlideBackground: SlideBackground;
}

export interface ShiurManifestItem {
  id: string;
  addedAt: string;
  contentHash: string;
  path: string;
}

export interface ShiurManifest {
  version: number;
  generatedAt: string;
  items: ShiurManifestItem[];
}

interface StoredRemoteRecord {
  id: string;
  contentHash: string;
  fetchedAt: number;
  data: SerializedShiur;
}

export interface SyncResult {
  addedCount: number;
  updatedCount: number;
  catalog: ShiurDefinition[];
}

const DB_NAME = 'shiuram-catalog-db';
const DB_VERSION = 1;
const STORE_NAME = 'shiurim';

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readAllRecords(): Promise<StoredRemoteRecord[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? (req.result as StoredRemoteRecord[]) : [];
        resolve(rows);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    } finally {
      db.close();
    }
  });
}

async function saveRecords(records: StoredRemoteRecord[]): Promise<void> {
  if (records.length === 0) return;
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const rec of records) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    } finally {
      db.close();
    }
  });
}

export function hydrateShiur(serialized: SerializedShiur): ShiurDefinition {
  const { slideBackgrounds, defaultSlideBackground, ...rest } = serialized;
  const fallbackBg: SlideBackground = defaultSlideBackground ?? {
    src: serialized.heroImage,
    positionClass: 'object-center',
    label: serialized.heroImageAlt,
    isBright: false,
  };
  return {
    ...rest,
    getSlideBackground: (slideId: number) => slideBackgrounds?.[String(slideId)] ?? fallbackBg,
  };
}

export function mergeShiurCatalog(
  bundled: ShiurDefinition[],
  records: StoredRemoteRecord[]
): ShiurDefinition[] {
  const byId = new Map<string, ShiurDefinition>();
  for (const s of bundled) {
    byId.set(s.id, s);
  }
  for (const rec of records) {
    if (!rec?.data?.id) continue;
    const existing = byId.get(rec.data.id);
    if (!existing) {
      byId.set(rec.data.id, hydrateShiur(rec.data));
      continue;
    }
    // Override bundled shiur if the cached remote copy is newer, expanded, or updates accent theme
    const remote = rec.data;
    const isNewerDate = remote.addedAt > existing.addedAt;
    const isSameDate = remote.addedAt === existing.addedAt;
    const isExpanded =
      remote.transcript.length > existing.transcript.length ||
      remote.slides.length > existing.slides.length ||
      remote.chapters.length > existing.chapters.length;
    const hasNotShrunk =
      remote.transcript.length >= existing.transcript.length &&
      remote.slides.length >= existing.slides.length &&
      remote.chapters.length >= existing.chapters.length;
    const themeChanged = hasShiurThemeChanged(remote, existing);

    if (isNewerDate || (isSameDate && (isExpanded || (themeChanged && hasNotShrunk)))) {
      byId.set(rec.data.id, hydrateShiur(remote));
    }
  }
  return Array.from(byId.values()).sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

/** Pure local read from IndexedDB — performs ZERO network requests. */
export async function loadMergedLocalCatalog(
  bundled: ShiurDefinition[]
): Promise<ShiurDefinition[]> {
  const records = await readAllRecords();
  if (records.length === 0) return bundled;
  return mergeShiurCatalog(bundled, records);
}

/** Manually checks GitHub Pages feed, fetches only new/updated shiurim, saves & merges them. */
export async function checkAndSyncShiurim(bundled: ShiurDefinition[]): Promise<SyncResult> {
  const siteBaseUrl = getPublicSiteBaseUrl();
  const manifestUrl = `${siteBaseUrl}feed/shiurim-manifest.json?t=${Date.now()}`;
  const res = await fetch(manifestUrl, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const manifest = (await res.json()) as ShiurManifest;
  if (!manifest || !Array.isArray(manifest.items)) {
    throw new Error('Invalid manifest format');
  }

  const existingRecords = await readAllRecords();
  const existingById = new Map<string, StoredRemoteRecord>();
  for (const r of existingRecords) {
    existingById.set(r.id, r);
  }
  const bundledById = new Map<string, ShiurDefinition>();
  for (const s of bundled) {
    bundledById.set(s.id, s);
  }

  const toSave: StoredRemoteRecord[] = [];
  let addedCount = 0;
  let updatedCount = 0;

  for (const item of manifest.items) {
    if (!item?.id || !item?.path) continue;
    const cached = existingById.get(item.id);
    const bundledItem = bundledById.get(item.id);
    if (cached && cached.contentHash === item.contentHash) {
      continue;
    }

    const itemUrl = `${siteBaseUrl}${item.path.replace(/^\/+/, '')}?v=${encodeURIComponent(item.contentHash)}`;
    const itemRes = await fetch(itemUrl, { cache: 'no-store' });
    if (!itemRes.ok) continue;
    const data = (await itemRes.json()) as SerializedShiur;
    if (!data?.id) continue;

    const themeDiffersFromBundled = bundledItem
      ? hasShiurThemeChanged(data, bundledItem)
      : false;

    // Skip storing if bundled copy already matches the remote item identically
    if (
      bundledItem &&
      !cached &&
      bundledItem.addedAt === data.addedAt &&
      bundledItem.transcript.length === data.transcript.length &&
      bundledItem.slides.length === data.slides.length &&
      bundledItem.chapters.length === data.chapters.length &&
      bundledItem.title === data.title &&
      !themeDiffersFromBundled
    ) {
      continue;
    }

    const record: StoredRemoteRecord = {
      id: data.id,
      contentHash: item.contentHash,
      fetchedAt: Date.now(),
      data,
    };
    toSave.push(record);
    existingById.set(data.id, record);

    if (!bundledItem && !cached) {
      addedCount++;
    } else if (
      !bundledItem ||
      data.addedAt > bundledItem.addedAt ||
      data.transcript.length !== bundledItem.transcript.length ||
      data.slides.length !== bundledItem.slides.length ||
      data.chapters.length !== bundledItem.chapters.length ||
      themeDiffersFromBundled
    ) {
      updatedCount++;
    }
  }

  if (toSave.length > 0) {
    await saveRecords(toSave);
  }

  const merged = mergeShiurCatalog(bundled, Array.from(existingById.values()));
  return { addedCount, updatedCount, catalog: merged };
}
