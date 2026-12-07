// Photos and videos stay on this phone, in IndexedDB.
const DB_NAME = 'liftr-media';
const STORE = 'files';
let dbPromise = null;
const urlCache = new Map();

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('No storage')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function tx(mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    const out = fn(store);
    t.oncomplete = () => resolve(out && out.result !== undefined ? out.result : out);
    t.onerror = () => reject(t.error);
  });
}

// Shrink photos so they load fast and fit storage.
export async function compressImage(file, max = 1280, quality = 0.85) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise((res) => canvas.toBlob((b) => res(b || file), 'image/jpeg', quality));
  } catch (e) {
    return file;
  }
}

export async function saveMedia(key, blob) {
  await tx('readwrite', (s) => s.put(blob, key));
  if (urlCache.has(key)) { URL.revokeObjectURL(urlCache.get(key)); urlCache.delete(key); }
}

export async function getMediaBlob(key) {
  if (!key) return null;
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (e) {
    return null;
  }
}

export async function getMediaURL(key) {
  if (!key) return null;
  if (urlCache.has(key)) return urlCache.get(key);
  const blob = await getMediaBlob(key);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urlCache.set(key, url);
  return url;
}

// Copy a saved photo or video to another slot. Never blocks the flow if storage fails.
export async function copyMedia(from, to) {
  try {
    const blob = await getMediaBlob(from);
    if (blob) await saveMedia(to, blob);
    return !!blob;
  } catch (e) {
    return false;
  }
}

export async function deleteMedia(key) {
  try { await tx('readwrite', (s) => s.delete(key)); } catch (e) { /* ignore */ }
  if (urlCache.has(key)) { URL.revokeObjectURL(urlCache.get(key)); urlCache.delete(key); }
}

export async function clearMedia() {
  try { await tx('readwrite', (s) => s.clear()); } catch (e) { /* ignore */ }
  urlCache.forEach((u) => URL.revokeObjectURL(u));
  urlCache.clear();
}
