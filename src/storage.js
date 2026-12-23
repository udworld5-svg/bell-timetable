// Bell: one small storage module. IndexedDB first, localStorage as fallback,
// and a small in-memory map as a last resort so the app never crashes.

export const DB_NAME = 'bell-db';
export const STORE_NAME = 'kv';
export const STATE_KEY = 'state';
export const LOCAL_KEY = 'bell:state:v1';

export function safeLocalStorage() {
  try {
    const ls = globalThis.localStorage;
    if (!ls) return null;
    const probe = '__bell_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return null;
  }
}

function openDatabase(idb, dbName) {
  return new Promise((resolve, reject) => {
    let request;
    try {
      request = idb.open(dbName, 1);
    } catch (error) {
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open IndexedDB'));
    request.onblocked = () => reject(new Error('IndexedDB is blocked'));
  });
}

function runRequest(db, mode, makeRequest) {
  return new Promise((resolve, reject) => {
    let tx;
    try {
      tx = db.transaction(STORE_NAME, mode);
    } catch (error) {
      reject(error);
      return;
    }
    let request;
    try {
      request = makeRequest(tx.objectStore(STORE_NAME));
    } catch (error) {
      reject(error);
      return;
    }
    let result;
    request.onsuccess = () => {
      result = request.result;
    };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
  });
}

export function createStorage(options = {}) {
  const idb = options.idb !== undefined ? options.idb : globalThis.indexedDB;
  const ls = options.ls !== undefined ? options.ls : safeLocalStorage();
  const dbName = options.dbName || DB_NAME;
  const memory = new Map();
  let backend = 'memory'; // 'indexeddb' | 'localstorage' | 'memory'
  let dbPromise = null;
  let opened = false;

  async function getDb() {
    if (!idb || typeof idb.open !== 'function') return null;
    if (!dbPromise) {
      dbPromise = openDatabase(idb, dbName).then((db) => {
        opened = true;
        return db;
      });
    }
    try {
      return await dbPromise;
    } catch {
      dbPromise = null;
      opened = false;
      return null;
    }
  }

  function lsRead() {
    if (!ls) return undefined;
    try {
      return ls.getItem(LOCAL_KEY);
    } catch {
      return undefined;
    }
  }

  function lsWrite(value) {
    if (!ls) return false;
    try {
      ls.setItem(LOCAL_KEY, value);
      return true;
    } catch {
      return false;
    }
  }

  return {
    get backend() {
      return backend;
    },

    get databaseOpened() {
      return opened;
    },

    // Returns the saved state object, or null when nothing valid is stored.
    async load() {
      const db = await getDb();
      if (db) {
        try {
          const raw = await runRequest(db, 'readonly', (store) => store.get(STATE_KEY));
          backend = 'indexeddb';
          if (typeof raw === 'string') return JSON.parse(raw);
          // IndexedDB is empty. Maybe an earlier copy was saved to localStorage.
          const fallback = lsRead();
          if (typeof fallback === 'string') {
            try {
              return JSON.parse(fallback);
            } catch {
              return null;
            }
          }
          return null;
        } catch {
          // Fall through to localStorage.
        }
      }
      const raw = lsRead();
      if (typeof raw === 'string') {
        try {
          const parsed = JSON.parse(raw);
          backend = 'localstorage';
          return parsed;
        } catch {
          backend = 'localstorage';
          return null;
        }
      }
      if (ls) backend = 'localstorage';
      return null;
    },

    // Saves the state and returns the backend that was used.
    async save(state) {
      const raw = JSON.stringify(state);
      const db = await getDb();
      if (db) {
        try {
          await runRequest(db, 'readwrite', (store) => store.put(raw, STATE_KEY));
          backend = 'indexeddb';
          return 'indexeddb';
        } catch {
          // Fall through to localStorage.
        }
      }
      if (lsWrite(raw)) {
        backend = 'localstorage';
        return 'localstorage';
      }
      memory.set(STATE_KEY, raw);
      backend = 'memory';
      return 'memory';
    },

    async clear() {
      try {
        if (ls) ls.removeItem(LOCAL_KEY);
      } catch {
        // ignore
      }
      memory.clear();
      const db = await getDb();
      if (db) {
        try {
          await runRequest(db, 'readwrite', (store) => store.delete(STATE_KEY));
        } catch {
          // ignore
        }
      }
    },

    // Size of the in-memory copy. Only grows when both real backends fail.
    memorySize() {
      return memory.size;
    },
  };
}
