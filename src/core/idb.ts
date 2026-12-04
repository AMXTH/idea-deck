/** Tiny IndexedDB key-value store for ideas and photos (images are too big for localStorage). Falls back to memory. */
const mem = new Map<string, unknown>();
let dbp: Promise<IDBDatabase | null> | null = null;
function db(): Promise<IDBDatabase | null> {
  if (!dbp) dbp = new Promise((res) => {
    try { const r = indexedDB.open('idea-deck', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch { res(null); }
  });
  return dbp;
}
export async function idbGet<T>(k: string): Promise<T | undefined> {
  const d = await db(); if (!d) return mem.get(k) as T | undefined;
  return new Promise((res) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result as T); r.onerror = () => res(undefined); });
}
export async function idbSet(k: string, v: unknown): Promise<void> {
  const d = await db(); if (!d) { mem.set(k, v); return; }
  return new Promise((res) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => res(); });
}
