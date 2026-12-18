// Armazenamento local (IndexedDB) com fallback para memória.
const DB = 'tutor-ingles'
const STORE = 'kv'
let dbp

function open() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }
  return dbp
}

const mem = new Map()

export async function get(key, fallback) {
  try {
    const db = await open()
    const v = await new Promise((res, rej) => {
      const r = db.transaction(STORE).objectStore(STORE).get(key)
      r.onsuccess = () => res(r.result)
      r.onerror = () => rej(r.error)
    })
    return v === undefined ? fallback : v
  } catch {
    return mem.has(key) ? mem.get(key) : fallback
  }
}

export async function set(key, value) {
  mem.set(key, value)
  try {
    const db = await open()
    await new Promise((res, rej) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(value, key)
      tx.oncomplete = res
      tx.onerror = () => rej(tx.error)
    })
  } catch {
    /* sem IndexedDB: fica só em memória */
  }
}

export async function clearAll() {
  mem.clear()
  try {
    const db = await open()
    await new Promise((res) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).clear()
      tx.oncomplete = res
    })
  } catch { /* ignore */ }
}
