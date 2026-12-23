import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { createStorage, LOCAL_KEY, STATE_KEY } from '../../src/storage.js';

function fakeLS(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    dump: () => Object.fromEntries(map),
  };
}

const sample = { hello: 'bell', count: 3, list: [1, 2, 3] };
let dbCounter = 0;
function freshDbName() {
  dbCounter += 1;
  return `bell-test-db-${Date.now()}-${dbCounter}`;
}

describe('storage with IndexedDB', () => {
  let dbName;
  beforeEach(() => {
    dbName = freshDbName();
  });

  it('saves to IndexedDB and loads the same state from a new instance', async () => {
    const ls = fakeLS();
    const a = createStorage({ idb: globalThis.indexedDB, ls, dbName });
    expect(await a.load()).toBeNull();
    expect(await a.save(sample)).toBe('indexeddb');
    expect(a.backend).toBe('indexeddb');
    expect(a.databaseOpened).toBe(true);

    const b = createStorage({ idb: globalThis.indexedDB, ls: fakeLS(), dbName });
    expect(await b.load()).toEqual(sample);
    expect(b.backend).toBe('indexeddb');
    expect(b.databaseOpened).toBe(true);
  });

  it('overwrites the saved state', async () => {
    const s = createStorage({ idb: globalThis.indexedDB, ls: fakeLS(), dbName });
    await s.save(sample);
    await s.save({ hello: 'again' });
    expect(await s.load()).toEqual({ hello: 'again' });
  });

  it('clears the saved state', async () => {
    const s = createStorage({ idb: globalThis.indexedDB, ls: fakeLS(), dbName });
    await s.save(sample);
    await s.clear();
    expect(await s.load()).toBeNull();
  });

  it('reads an old localStorage copy when IndexedDB is still empty', async () => {
    const ls = fakeLS({ [LOCAL_KEY]: JSON.stringify({ from: 'localStorage' }) });
    const s = createStorage({ idb: globalThis.indexedDB, ls, dbName });
    expect(await s.load()).toEqual({ from: 'localStorage' });
  });

  it('returns null for broken JSON in localStorage', async () => {
    const ls = fakeLS({ [LOCAL_KEY]: '{broken' });
    const s = createStorage({ idb: globalThis.indexedDB, ls, dbName });
    expect(await s.load()).toBeNull();
  });
});

describe('storage fallback', () => {
  it('uses localStorage when IndexedDB is missing', async () => {
    const ls = fakeLS();
    const s = createStorage({ idb: null, ls, dbName: freshDbName() });
    expect(await s.save(sample)).toBe('localstorage');
    expect(s.backend).toBe('localstorage');
    expect(JSON.parse(ls.dump()[LOCAL_KEY])).toEqual(sample);

    const again = createStorage({ idb: null, ls, dbName: freshDbName() });
    expect(await again.load()).toEqual(sample);
    expect(again.backend).toBe('localstorage');
  });

  it('uses localStorage when IndexedDB cannot open', async () => {
    const ls = fakeLS();
    const brokenIdb = { open() { throw new Error('IndexedDB is blocked'); } };
    const s = createStorage({ idb: brokenIdb, ls, dbName: freshDbName() });
    expect(await s.save(sample)).toBe('localstorage');
    expect(s.databaseOpened).toBe(false);
    expect(await s.load()).toEqual(sample);
  });

  it('clears localStorage too', async () => {
    const ls = fakeLS();
    const s = createStorage({ idb: null, ls, dbName: freshDbName() });
    await s.save(sample);
    await s.clear();
    expect(ls.getItem(LOCAL_KEY)).toBeNull();
    expect(await s.load()).toBeNull();
  });

  it('falls back to memory when both IndexedDB and localStorage are unavailable', async () => {
    const throwingLS = {
      getItem() { throw new Error('blocked'); },
      setItem() { throw new Error('blocked'); },
      removeItem() { throw new Error('blocked'); },
    };
    const s = createStorage({ idb: null, ls: throwingLS, dbName: freshDbName() });
    expect(await s.save(sample)).toBe('memory');
    expect(s.backend).toBe('memory');
    expect(s.memorySize()).toBe(1);
    await s.clear();
    expect(s.memorySize()).toBe(0);
  });

  it('falls back to memory when localStorage is full', async () => {
    const fullLS = {
      getItem: () => null,
      setItem() { throw new Error('QuotaExceededError'); },
      removeItem() {},
    };
    const s = createStorage({ idb: null, ls: fullLS, dbName: freshDbName() });
    expect(await s.save(sample)).toBe('memory');
    expect(s.memorySize()).toBe(1);
  });

  it('uses localStorage when IndexedDB exists but a write fails', async () => {
    const failingDb = {
      transaction() { throw new Error('transaction failed'); },
      objectStoreNames: { contains: () => true },
    };
    const failingIdb = {
      open() {
        const request = {};
        setTimeout(() => {
          request.result = failingDb;
          if (request.onsuccess) request.onsuccess();
        }, 0);
        return request;
      },
    };
    const ls = fakeLS();
    const s = createStorage({ idb: failingIdb, ls, dbName: freshDbName() });
    expect(await s.save(sample)).toBe('localstorage');
    expect(s.databaseOpened).toBe(true);
    expect(s.backend).toBe('localstorage');
    expect(await s.load()).toEqual(sample);
  });
});

export { STATE_KEY };
