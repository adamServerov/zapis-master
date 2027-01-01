// Pure rules of the app: no screen and no storage code here, so every rule can be tested.
export const FREE_CLIENTS = 25;
export const TRIAL_DAYS = 14;

export const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((fromIso(b) - fromIso(a)) / 864e5);
export const weekday = s => fromIso(s).getDay();
export const weekStart = s => addDays(s, -((weekday(s) + 6) % 7));
export const hm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const toMin = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
export const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const defaultHours = () => ({ 0: null, 1: [600, 1200], 2: [600, 1200], 3: [600, 1200], 4: [600, 1200], 5: [600, 1200], 6: [600, 1080] });

export const emptyState = () => ({
  v: 1,
  clients: [], services: [], visits: [], waits: [], photos: [],
  settings: {
    ready: false, lang: null, name: '', place: '', phone: '', currency: '₽', trade: '',
    hours: defaultHours(), daysOff: [], step: 30, remindBefore: 30, evening: 1140,
    theme: 'auto', card: { style: 'day', title: '', days: 5 }, templates: {}, lastBackup: null,
  },
  premium: { trialStart: null, key: null, seen: null },
});

// ---------- day schedule ----------
export const takesTime = v => v.status !== 'canceled' && v.status !== 'noshow';
export const visitsOn = (s, date) => s.visits.filter(v => v.date === date).sort((a, b) => a.start - b.start);
export const workHours = (s, date) => (s.settings.daysOff.includes(date) ? null : s.settings.hours[weekday(date)] || null);

export function overlaps(s, { id, date, start, dur, status }) {
  if (status && !takesTime({ status })) return [];
  return visitsOn(s, date).filter(v => v.id !== id && takesTime(v) && v.start < start + dur && start < v.start + v.dur);
}

export function freeGaps(s, date, now = new Date()) {
  const hours = workHours(s, date);
  if (!hours || date < iso(now)) return [];
  let [from, to] = hours;
  if (date === iso(now)) {
    const step = s.settings.step;
    from = Math.max(from, Math.ceil(nowMin(now) / step) * step);
  }
  const gaps = [];
  for (const v of visitsOn(s, date).filter(takesTime)) {
    if (v.start > from) gaps.push([from, Math.min(v.start, to)]);
    from = Math.max(from, v.start + v.dur);
    if (from >= to) break;
  }
  if (from < to) gaps.push([from, to]);
  return gaps.filter(([a, b]) => b > a);
}

export function freeStarts(s, date, dur, now = new Date()) {
  const out = [];
  for (const [a, b] of freeGaps(s, date, now)) for (let t = a; t + dur <= b; t += s.settings.step) out.push(t);
  return out;
}

// Times for the picture that is posted for clients: starts that can all be taken, one after another.
export function windowsFor(s, date, dur, now = new Date()) {
  const out = [];
  for (const [a, b] of freeGaps(s, date, now)) for (let t = a; t + dur <= b; t += dur) out.push(t);
  return out;
}

export function repeatVisit(s, visit, everyWeeks, times) {
  const made = [], busy = [];
  for (let i = 1; i <= times; i++) {
    const v = { ...visit, id: uid(), date: addDays(visit.date, i * 7 * everyWeeks), status: 'planned', reminded: false };
    if (!workHours(s, v.date) || overlaps(s, v).length) busy.push(v.date); else made.push(v);
  }
  return { made, busy };
}

// A planned visit that has already ended counts as done, so the master does not have to tick each one.
export function statusOf(v, now = new Date()) {
  if (v.kind === 'block' || v.status !== 'planned') return v.status;
  const today = iso(now);
  return v.date < today || (v.date === today && v.start + v.dur <= nowMin(now)) ? 'done' : 'planned';
}

// ---------- clients ----------
export function normalPhone(p) {
  let d = String(p || '').replace(/[^\d+]/g, '');
  if (!d) return '';
  if (/^8\d{10}$/.test(d)) d = '+7' + d.slice(1);
  else if (/^7\d{10}$/.test(d)) d = '+' + d;
  else if (/^9\d{9}$/.test(d)) d = '+7' + d;
  return d.startsWith('+') ? '+' + d.slice(1).replace(/\+/g, '') : d.replace(/\+/g, '');
}
export const showPhone = p => { const m = /^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/.exec(p || ''); return m ? `+7 ${m[1]} ${m[2]}-${m[3]}-${m[4]}` : p || ''; };

export function findClients(s, q) {
  const text = q.trim().toLowerCase().replace(/ё/g, 'е'), digits = q.replace(/\D/g, '').replace(/^8(?=\d)/, '');
  return s.clients
    .filter(c => !text || c.name.toLowerCase().replace(/ё/g, 'е').includes(text) || (digits.length > 2 && c.phone.replace(/\D/g, '').includes(digits)))
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}

export function clientInfo(s, id, now = new Date()) {
  const all = s.visits.filter(v => v.clientId === id).sort((a, b) => (a.date + hm(a.start)).localeCompare(b.date + hm(b.start)));
  const done = all.filter(v => statusOf(v, now) === 'done');
  const next = all.find(v => statusOf(v, now) === 'planned') || null;
  const gaps = done.slice(1).map((v, i) => daysBetween(done[i].date, v.date)).filter(n => n > 0).sort((a, b) => a - b);
  const c = s.clients.find(x => x.id === id);
  const every = c?.every || (gaps.length >= 2 ? gaps[gaps.length >> 1] : 30);
  return {
    all, done, next, every,
    last: done.at(-1) || null,
    spent: done.reduce((n, v) => n + (v.price || 0), 0),
    noshows: all.filter(v => v.status === 'noshow').length,
  };
}

// Clients whose usual break has passed and who have no next visit.
export function dueClients(s, now = new Date()) {
  const today = iso(now);
  return s.clients.map(c => ({ c, i: clientInfo(s, c.id, now) }))
    .filter(({ c, i }) => i.last && !i.next && c.askedOn !== today)
    .map(({ c, i }) => ({ client: c, last: i.last.date, passed: daysBetween(i.last.date, today), every: i.every }))
    .filter(x => x.passed >= x.every && x.passed <= 365)
    .sort((a, b) => (b.passed - b.every) - (a.passed - a.every));
}

// ---------- money ----------
export function monthStats(s, month, now = new Date()) {
  const r = { earned: 0, expected: 0, visits: 0, planned: 0, noshows: 0, services: [], clients: [], days: {} };
  const by = new Map(), who = new Map();
  for (const v of s.visits) {
    if (v.kind === 'block' || !v.date.startsWith(month)) continue;
    const st = statusOf(v, now);
    if (st === 'noshow') r.noshows++;
    if (st === 'planned') { r.expected += v.price || 0; r.planned++; }
    if (st !== 'done') continue;
    r.earned += v.price || 0; r.visits++;
    r.days[v.date] = (r.days[v.date] || 0) + (v.price || 0);
    who.set(v.clientId, (who.get(v.clientId) || 0) + (v.price || 0));
    const parts = v.items?.length ? v.items : [{ name: '', price: v.price || 0 }];
    const full = parts.reduce((n, p) => n + (p.price || 0), 0);
    for (const p of parts) {
      const share = full ? (v.price || 0) * (p.price || 0) / full : (v.price || 0) / parts.length;
      const x = by.get(p.name) || { name: p.name, sum: 0, count: 0 };
      x.sum += share; x.count++; by.set(p.name, x);
    }
  }
  r.average = r.visits ? Math.round(r.earned / r.visits) : 0;
  r.services = [...by.values()].map(x => ({ ...x, sum: Math.round(x.sum) })).sort((a, b) => b.sum - a.sum);
  r.clients = [...who].map(([id, sum]) => ({ id, sum })).sort((a, b) => b.sum - a.sum).slice(0, 5);
  return r;
}
export const shiftMonth = (m, n) => { const [y, k] = m.split('-').map(Number); const d = new Date(y, k - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };

const cell = x => { let t = String(x ?? ''); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
export function visitsCsv(s, head, names, now = new Date()) {
  const rows = s.visits.filter(v => v.kind !== 'block').sort((a, b) => (a.date + hm(a.start)).localeCompare(b.date + hm(b.start))).map(v => {
    const c = s.clients.find(x => x.id === v.clientId);
    return [v.date, hm(v.start), v.dur, c?.name, c?.phone, (v.items || []).map(i => i.name).join(', '), v.price || 0, names[statusOf(v, now)], v.note];
  });
  return '\ufeff' + [head, ...rows].map(r => r.map(cell).join(';')).join('\r\n');
}

// ---------- messages ----------
export const fill = (text, data) => text.replace(/\{(\w+)\}/g, (m, k) => (data[k] === undefined ? m : data[k])).replace(/[ \t]+([,.!?])/g, '$1').replace(/[ \t]{2,}/g, ' ').trim();

// ---------- reminders for the master ----------
export function plannedReminders(s, now = new Date(), limit = 60) {
  const list = [], { remindBefore, evening } = s.settings, today = iso(now);
  const at = (date, m) => { const d = fromIso(date); d.setMinutes(m); return d; };
  if (remindBefore !== null) for (const v of s.visits) {
    if (v.kind === 'block' || v.status !== 'planned' || v.date < today) continue;
    list.push({ type: 'visit', at: at(v.date, v.start - remindBefore), visit: v });
  }
  if (evening !== null) {
    const days = new Set(s.visits.filter(v => v.kind !== 'block' && v.status === 'planned' && v.date > today).map(v => v.date));
    for (const d of days) list.push({ type: 'evening', at: at(addDays(d, -1), evening), date: d, count: visitsOn(s, d).filter(v => v.kind !== 'block' && v.status === 'planned').length });
  }
  return list.filter(x => x.at > now).sort((a, b) => a.at - b.at).slice(0, limit);
}

// ---------- premium ----------
// "seen" is the latest day the app was opened; turning the phone clock back does not bring days back.
export function premiumState(p, key, now = new Date()) {
  const today = [iso(now), p.seen || ''].sort().at(-1);
  if (key?.ok && (key.forever || key.until >= today)) return { on: true, by: 'key', until: key.forever ? null : key.until, forever: !!key.forever };
  if (p.trialStart) {
    const until = addDays(p.trialStart, TRIAL_DAYS - 1);
    if (today <= until) return { on: true, by: 'trial', until, left: daysBetween(today, until) + 1 };
    return { on: false, trialUsed: true, expired: key?.ok ? key.until : null };
  }
  return { on: false, trialUsed: false, expired: key?.ok ? key.until : null };
}
export const canAddClient = (s, on, play) => on || play || s.clients.length < FREE_CLIENTS;

// ---------- backup ----------
export const makeBackup = (s, now = new Date()) => JSON.stringify({ app: 'okoshko', v: 1, saved: now.toISOString(), data: { clients: s.clients, services: s.services, visits: s.visits, waits: s.waits || [], settings: s.settings } });
export function readBackup(text) {
  let b; try { b = JSON.parse(text); } catch { return null; }
  const d = b?.data, str = x => typeof x === 'string';
  if (b?.app !== 'okoshko' || !d || ![d.clients, d.services, d.visits].every(Array.isArray) || !d.settings?.hours) return null;
  if (!d.clients.every(c => str(c?.id) && str(c.name))) return null;
  if (!d.services.every(c => str(c?.id) && str(c.name) && c.dur > 0)) return null;
  if (!d.visits.every(v => str(v?.id) && /^\d{4}-\d\d-\d\d$/.test(v.date) && Number.isFinite(v.start) && v.dur > 0)) return null;
  const e = emptyState();
  return { waits: Array.isArray(d.waits) ? d.waits.filter(w => str(w?.id) && str(w.clientId)) : [], clients: d.clients.map(c => ({ phone: '', note: '', ...c })), services: d.services, visits: d.visits.map(v => ({ items: [], price: 0, note: '', status: 'planned', ...v })), settings: { ...e.settings, ...d.settings, card: { ...e.settings.card, ...d.settings.card } } };
}
