import type { StateStorage } from 'zustand/middleware'

function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('pocketbrowser', 1)
    open.onupgradeneeded = () => { open.result.createObjectStore('kv') }
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('kv', mode)
      const req = op(tx.objectStore('kv'))
      tx.oncomplete = () => { db.close(); resolve(req.result) }
      tx.onabort = () => { db.close(); reject(tx.error) }
    }
  })
}
const report = (error: unknown) => {
  console.error('Storage failed', error)
  globalThis.dispatchEvent?.(new Event('storage-error'))
}
export const idbStorage: StateStorage = {
  getItem: async (k) => ((await run('readonly', (s) => s.get(k))) as string | undefined) ?? null,
  setItem: async (k, v) => { await run('readwrite', (s) => s.put(v, k)).catch(report) },
  removeItem: async (k) => { await run('readwrite', (s) => s.delete(k)).catch(report) },
}
