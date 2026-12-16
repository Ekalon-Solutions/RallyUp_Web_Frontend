import type { VendorScanPass } from '@/lib/vendorScanTypes';

const DB_NAME = 'rallyup-vendor-scan';
const DB_VERSION = 1;
const PASS_STORE = 'passes';
const QUEUE_STORE = 'pendingAttendance';
// cached guest lists older than this are ignored (stale refunds/cancellations, data minimisation)
const PASS_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const SESSION_COUNT_KEY = 'rallyup-vendor-scan-count';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PASS_STORE)) {
        db.createObjectStore(PASS_STORE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function cacheVendorPass(key: string, pass: VendorScanPass): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PASS_STORE, 'readwrite');
      tx.objectStore(PASS_STORE).put({ key, pass, cachedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    });
    db.close();
  } catch {
    /* non-blocking */
  }
}

export async function getCachedVendorPass(key: string): Promise<VendorScanPass | null> {
  try {
    const db = await openDb();
    const result = await new Promise<VendorScanPass | null>((resolve, reject) => {
      const tx = db.transaction(PASS_STORE, 'readonly');
      const req = tx.objectStore(PASS_STORE).get(key);
      req.onsuccess = () => {
        const r = req.result;
        resolve(r && Date.now() - (r.cachedAt ?? 0) <= PASS_MAX_AGE_MS ? r.pass : null);
      };
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export type PendingAttendance = {
  key: string;
  registrationId: string;
  attendeeId: string;
  clubId?: string;
  assignmentId?: string;
  gateZone?: string;
  scanMode?: 'check_in' | 'check_out';
  queuedAt: number;
};

/** Resolves true when the entry was persisted; false means the check-in was NOT queued. */
export async function queuePendingAttendance(entry: PendingAttendance): Promise<boolean> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readwrite');
      tx.objectStore(QUEUE_STORE).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function listPendingAttendance(): Promise<PendingAttendance[]> {
  try {
    const db = await openDb();
    const items = await new Promise<PendingAttendance[]>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readonly');
      const req = tx.objectStore(QUEUE_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return items;
  } catch {
    return [];
  }
}

export async function removePendingAttendance(key: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(QUEUE_STORE, 'readwrite');
      tx.objectStore(QUEUE_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    });
    db.close();
  } catch {
    /* non-blocking */
  }
}

export async function bulkCacheVendorPasses(
  entries: Array<{ key: string; pass: VendorScanPass }>
): Promise<number> {
  if (!entries.length) return 0;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PASS_STORE, 'readwrite');
      const store = tx.objectStore(PASS_STORE);
      const cachedAt = Date.now();
      for (const entry of entries) {
        store.put({ key: entry.key, pass: entry.pass, cachedAt });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    });
    db.close();
    return entries.length;
  } catch {
    return 0;
  }
}


export function getSessionScanCount(): number {
  if (typeof window === 'undefined') return 0;
  return parseInt(sessionStorage.getItem(SESSION_COUNT_KEY) || '0', 10) || 0;
}

export function incrementSessionScanCount(): number {
  if (typeof window === 'undefined') return 0;
  const next = getSessionScanCount() + 1;
  sessionStorage.setItem(SESSION_COUNT_KEY, String(next));
  return next;
}

export function resetSessionScanCount(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(SESSION_COUNT_KEY);
}

/** Wipe cached guest lists and the pending queue (call on vendor logout / assignment end). */
export async function clearVendorScanCache(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([PASS_STORE, QUEUE_STORE], 'readwrite');
      tx.objectStore(PASS_STORE).clear();
      tx.objectStore(QUEUE_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
    });
    db.close();
  } catch {
    /* non-blocking */
  }
}
