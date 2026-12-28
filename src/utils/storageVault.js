const DB_NAME = 'apex_gym_vault_v1';
const STORE_NAME = 'snapshots';
let vaultTimer = null;

function openVaultDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    } catch (err) {
      reject(err);
    }
  });
}

export async function mirrorStateToVault(stateObj) {
  if (typeof indexedDB === 'undefined' || !stateObj || typeof stateObj !== 'object') return false;
  if (vaultTimer) clearTimeout(vaultTimer);
  return new Promise((resolve) => {
    vaultTimer = setTimeout(async () => {
      try {
        const db = await openVaultDb();
        if (!db) return resolve(false);
        const now = Date.now();
        const ym = new Date(now).toISOString().slice(0, 7);
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put({ key: 'latest', updatedAt: now, payload: stateObj });
        store.put({ key: `archive_${ym}`, updatedAt: now, payload: stateObj });
        tx.oncomplete = () => {
          try { db.close(); } catch {}
          resolve(true);
        };
        tx.onerror = () => {
          try { db.close(); } catch {}
          resolve(false);
        };
      } catch {
        resolve(false);
      }
    }, 350);
  });
}

export async function restoreStateFromVault() {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openVaultDb();
    if (!db) return null;
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get('latest');
      req.onsuccess = () => {
        const out = req.result?.payload || null;
        try { db.close(); } catch {}
        resolve(out);
      };
      req.onerror = () => {
        try { db.close(); } catch {}
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

export function getStorageVaultStats(storageKey = 'apex_gym_complete_single_v1', stateObj = null) {
  let localStorageBytes = 0;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(storageKey) || '';
      localStorageBytes = raw.length * 2;
    }
  } catch {}
  return {
    localStorageKb: Number((localStorageBytes / 1024).toFixed(1)),
    indexedDbSupported: typeof indexedDB !== 'undefined',
    workoutsCount: Array.isArray(stateObj?.workoutHistory) ? stateObj.workoutHistory.length : 0,
    daysCount: stateObj?.dailyLogs ? Object.keys(stateObj.dailyLogs).length : 0,
    synced: typeof indexedDB !== 'undefined'
  };
}
