import { useReducer, useEffect } from 'preact/hooks';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { emptyState, iso } from './core.js';
const KEY = 'okoshko', native = Capacitor.isNativePlatform();
export let S = emptyState();
const subs = new Set();
let timer = null, dirty = false;
const raw = { get: async () => native ? (await Preferences.get({ key: KEY })).value : localStorage.getItem(KEY), set: async v => native ? Preferences.set({ key: KEY, value: v }) : localStorage.setItem(KEY, v) };
export async function load() {
  let text = null;
  try { text = await raw.get(); } catch (e) { console.warn('read', e); }
  if (text) try { const o = JSON.parse(text), e = emptyState(); S = { ...e, ...o, settings: { ...e.settings, ...o.settings, card: { ...e.settings.card, ...o.settings?.card } }, premium: { ...e.premium, ...o.premium } }; }
  catch { try { native ? await Preferences.set({ key: KEY + '-damaged', value: text }) : localStorage.setItem(KEY + '-damaged', text); } catch {} }
  const t = iso(new Date()); if (!S.premium.seen || S.premium.seen < t) { S = { ...S, premium: { ...S.premium, seen: t } }; dirty = true; save(); }
}
let failed = () => {};
export const onSaveFail = f => { failed = f; };
export async function save() { clearTimeout(timer); if (!dirty) return; dirty = false; try { await raw.set(JSON.stringify(S)); } catch (e) { dirty = true; failed(e); } }
export function update(fn) { const n = fn(S); if (!n || n === S) return; S = { ...S, ...n }; dirty = true; clearTimeout(timer); timer = setTimeout(save, 150); subs.forEach(f => f()); }
export const setSettings = p => update(s => ({ settings: { ...s.settings, ...p } }));
export function useStore() { const [, f] = useReducer(x => x + 1, 0); useEffect(() => { subs.add(f); return () => subs.delete(f); }, []); return S; }
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
window.addEventListener('pagehide', save);
