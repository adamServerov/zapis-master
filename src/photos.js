// Before-and-after photos: kept as small files next to the app's data, never sent anywhere by the app itself.
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
const native = Capacitor.isNativePlatform(), path = id => `photos/${id}.jpg`, memory = new Map();
const db = () => new Promise((ok, no) => { const r = indexedDB.open('okoshko-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async (mode, f) => { const d = await db(); try { return await new Promise((ok, no) => { const r = f(d.transaction('p', mode).objectStore('p')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } finally { d.close(); } };
export const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export const pickPhoto = () => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => ok(i.files[0] || null); i.oncancel = () => ok(null); i.click(); });
/** Makes the photo small enough (1400 px) and saves it. */
export async function savePhoto(id, file) {
  const url = URL.createObjectURL(file); let img; try { img = await loadImage(url); } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  const data = cv.toDataURL('image/jpeg', .86); if (native) await Filesystem.writeFile({ path: path(id), data: data.split(',')[1], directory: Directory.Data, recursive: true }); else await run('readwrite', s => s.put(data, id)); memory.set(id, data); return data;
}
export async function getPhoto(id) { if (memory.has(id)) return memory.get(id); try { const d = native ? 'data:image/jpeg;base64,' + (await Filesystem.readFile({ path: path(id), directory: Directory.Data })).data : await run('readonly', s => s.get(id)); if (d) memory.set(id, d); return d || null; } catch { return null; } }
export async function dropPhotos(ids) { for (const id of ids) { memory.delete(id); try { native ? await Filesystem.deleteFile({ path: path(id), directory: Directory.Data }) : await run('readwrite', s => s.delete(id)); } catch { /* already gone */ } } }
