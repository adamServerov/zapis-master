import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
export const native = Capacitor.isNativePlatform();
export const onBack = f => native && App.addListener('backButton', () => { if (!f()) App.minimizeApp(); });
export const onResume = f => native ? App.addListener('resume', f) : document.addEventListener('visibilitychange', () => !document.hidden && f());
export const tick = () => { if (native) Haptics.impact({ style: ImpactStyle.Light }).catch(() => {}); };
// tel:, sms:, messengers and web pages are handed to the phone, which opens the right app.
export const openUrl = url => { if (native || !/^https?:/.test(url)) location.href = url; else window.open(url, '_blank', 'noopener'); };
export async function shareText(text) {
  try { if (native) await Share.share({ text }); else if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); return 'copied'; } return 'ok'; }
  catch { return 'closed'; }
}
export async function copyText(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
const toBase64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
export async function shareFile(name, blob) {
  if (native) {
    const { uri } = await Filesystem.writeFile({ path: name, data: await toBase64(blob), directory: Directory.Cache });
    try { await Share.share({ files: [uri] }); return 'ok'; } catch (e) { if (/cancel/i.test(e?.message || '')) return 'closed'; throw e; }
  }
  const file = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return 'ok'; } catch { return 'closed'; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); return 'saved';
}
export const pickText = () => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = native ? '*/*' : '.json,application/json'; i.onchange = async () => ok(i.files[0] ? await i.files[0].text() : null); i.oncancel = () => ok(null); i.click(); });
export async function notifyState() { if (!native) return 'none'; try { return (await LocalNotifications.checkPermissions()).display; } catch { return 'none'; } }
export async function askNotify() { if (!native) return 'none'; try { return (await LocalNotifications.requestPermissions()).display; } catch { return 'none'; } }
let queue = Promise.resolve();
export function setReminders(list) {
  if (!native) return;
  queue = queue.then(async () => {
    if (await notifyState() !== 'granted') return;
    await LocalNotifications.createChannel({ id: 'visits', name: list.channel, importance: 4, visibility: 0 });
    const old = (await LocalNotifications.getPending()).notifications; if (old.length) await LocalNotifications.cancel({ notifications: old.map(n => ({ id: n.id })) });
    // Without the right to exact alarms, ask Android for an approximate time instead of opening its settings page.
    const exact = await LocalNotifications.checkExactNotificationSetting().then(r => r.exact_alarm === 'granted', () => false);
    if (list.items.length) await LocalNotifications.schedule({ notifications: list.items.map((n, i) => ({ id: i + 1, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true }, isExactNotification: exact, channelId: 'visits', smallIcon: 'ic_stat_okoshko', iconColor: '#0E6A58', extra: { date: n.date } })) });
  }).catch(e => console.warn('reminders', e));
}
export const onNotifyTap = f => native && LocalNotifications.addListener('localNotificationActionPerformed', e => f(e.notification.extra?.date));
// Text that the owner sends here from a messenger with "Share" or from the text selection menu.
const Shared = native ? registerPlugin('Shared') : null;
export const takeShared = async () => { if (native) try { return (await Shared.take()).text || ''; } catch { return ''; } const t = new URLSearchParams(location.search).get('text') || ''; if (t) history.replaceState(null, '', location.pathname); return t; };
