// The clever part of the app, without any server: understands a dictated or pasted phrase, finds who can take
// an empty time, warns about no-shows, and packs free times into a link. No screen code here, so it can be tested.
import * as C from './core.js';

const low = s => String(s || '').toLowerCase().replace(/ё/g, 'е');
const MONTHS = ['январ', 'феврал', 'март', 'апрел', 'ма[йя]', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
const MONTHS_EN = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = [['воскресень[а-я]*', 'вс', 'sunday'], ['понедельник[а-я]*', 'пн', 'monday'], ['вторник[а-я]*', 'вт', 'tuesday'], ['сред[ауеы]', 'ср', 'wednesday'], ['четверг[а-я]*', 'чт', 'thursday'], ['пятниц[а-я]*', 'пт', 'friday'], ['суббот[а-я]*', 'сб', 'saturday']];
const HOURS = { час: 1, один: 1, одного: 1, два: 2, двух: 2, двум: 2, три: 3, трех: 3, трем: 3, четыре: 4, четырех: 4, четырем: 4, пять: 5, пяти: 5, шесть: 6, шести: 6, семь: 7, семи: 7, восемь: 8, восьми: 8, девять: 9, девяти: 9, десять: 10, десяти: 10, одиннадцать: 11, одиннадцати: 11, двенадцать: 12, двенадцати: 12 };
const HALF = { первого: 1, второго: 2, третьего: 3, четвертого: 4, пятого: 5, шестого: 6, седьмого: 7, восьмого: 8, девятого: 9, десятого: 10, одиннадцатого: 11, двенадцатого: 12 };
const NUM = `\\d{1,2}|${Object.keys(HOURS).sort((a, b) => b.length - a.length).join('|')}`;
const PART = '(?: (утра|дня|вечера|ночи|am|pm))?';
const STOP = new Set('запиши запишите записать запись записаться можно хочу хочется нужно надо здравствуйте привет добрый день вечер утро пожалуйста есть свободно свободное время окошко ли на в во к с до после у и или мне меня я мы вы вам его ее ей ему это клиент клиента клиентку клиентка по для от бы не чтобы как там если часов часа час минут будет удобно спасибо телефон номер зовут сделать прийти подойти сможете можете какое когда нибудь около примерно лучше book please hello hi at on the for a an is my name i want to would like can me and with tomorrow'.split(' '));
const stem = w => { const x = low(w).replace(/(ой|ей|ом|ем|[аеиоуыэюяйь])+$/, ''); return x.length > 1 ? x : low(w); };
// Men's names that people say in the accusative: «запиши Руслана» means Руслан.
const MEN = new Set('адам азамат александр алихан амир анзор антон артем артур асланбек аслан ахмед ахмет багаудин башир беслан богдан борис вадим виктор владимир владислав вячеслав глеб давид данил даниил денис егор заур зелимхан ибрагим иван илез ильяс иса ислам камиль карим кирилл константин леонид магомед магомет максим марат марк мурад муса мустафа мухаммад назир никита николай олег осман павел петр рамазан расул ринат роберт роман руслан рустам саид салман семен станислав султан тамерлан тигран тимур умар федор хасан хусейн шамиль эдуард эльдар юсуф якуб ярослав'.split(' '));
const MEN_Y = new Set('андре алексе сергее серге дмитри евгени юри васили григори анатоли валери никола аркади георги матве тимофе'.split(' '));
export function plainName(w) {
  const t = low(w), cap = x => x[0].toUpperCase() + x.slice(1), put = x => cap(w.slice(0, x.length) + x.slice(w.length));
  if (/[ая]$/.test(t)) { if (MEN.has(t.slice(0, -1))) return cap(w.slice(0, -1)); if (t.endsWith('я') && MEN_Y.has(t.slice(0, -1))) return cap(w.slice(0, -1) + 'й'); }
  if (/у$/.test(t)) return MEN.has(t.slice(0, -1)) ? cap(w.slice(0, -1)) : cap(w.slice(0, -1) + 'а');
  if (/ю$/.test(t)) return MEN_Y.has(t.slice(0, -1)) ? cap(w.slice(0, -1) + 'й') : cap(w.slice(0, -1) + 'я');
  return put(w);
}
const near = (a, b) => { a = low(a); b = low(b); const n = Math.min(a.length, b.length); let k = 0; while (k < n && a[k] === b[k]) k++; return k >= 4 && k >= Math.max(a.length, b.length) - 3; };

export function parseBooking(text, s, now = new Date()) {
  const r = { date: null, start: null, from: null, to: null, serviceIds: [], clientId: null, name: '', phone: '' }, today = C.iso(now);
  let raw = ' ' + String(text || '').replace(/[«»"“”!?;,()\n\r\t—–]/g, ' ').replace(/\.(?=\s|$)/g, ' ').replace(/\s+/g, ' ') + ' ';
  // Everything that is understood is cut out, so the rest can be a name.
  const take = re => { const m = re.exec(low(raw)); if (!m) return null; raw = raw.slice(0, m.index) + ' ' + raw.slice(m.index + m[0].length); return m; };
  { const m = /\+?\d[\d ()-]{8,}\d/.exec(raw); if (m && m[0].replace(/\D/g, '').length >= 10) { r.phone = C.normalPhone(m[0]); raw = raw.replace(m[0], ' '); } }
  let m;
  const dayOf = (d, mon, y) => { let Y = y || now.getFullYear(); const mk = () => `${Y}-${C.pad(mon)}-${C.pad(d)}`; if (d < 1 || d > 31) return null; if (!y && mk() < today) Y++; const x = mk(); return C.iso(C.fromIso(x)) === x ? x : null; };
  if (take(/ (послезавтра|day after tomorrow)(?= )/)) r.date = C.addDays(today, 2);
  else if (take(/ (?:на )?(завтра|tomorrow)(?= )/)) r.date = C.addDays(today, 1);
  else if (take(/ (?:на )?(сегодня|today)(?= )/)) r.date = today;
  else if ((m = take(/ через (\d{1,2}|две|два|три)? ?(дн[а-я]+|день|недел[а-я]+)(?= )/))) r.date = C.addDays(today, (m[1] ? +m[1] || (m[1] === 'три' ? 3 : 2) : 1) * (m[2].startsWith('нед') ? 7 : 1));
  else {
    for (let i = 0; i < 12 && !r.date; i++) if ((m = take(new RegExp(` (?:на )?(\\d{1,2})(?:-?го)? ${MONTHS[i]}[а-я]*(?= )`)) || take(new RegExp(` (?:on )?(\\d{1,2})(?:st|nd|rd|th)? ${MONTHS_EN[i]}[a-z]*(?= )`)) || take(new RegExp(` (?:on )?${MONTHS_EN[i]}[a-z]* (\\d{1,2})(?:st|nd|rd|th)?(?= )`)))) r.date = dayOf(+m[1], i + 1);
    if (!r.date && (m = /( (?:в|к|с|до|после|at))? (\d{1,2})\.(0[1-9]|1[0-2])(?:\.(\d{2}|\d{4}))?(?= )/.exec(low(raw))) && !m[1]) { r.date = dayOf(+m[2], +m[3], m[4] ? (m[4].length === 2 ? 2000 + +m[4] : +m[4]) : 0); if (r.date) raw = raw.slice(0, m.index) + ' ' + raw.slice(m.index + m[0].length); }
    if (!r.date && (m = take(/ (?:на )?(\d{1,2})(?:-?го| числ[оа])(?: числ[оа])?(?= )/))) { const d = +m[1], k = now.getMonth() + 1; r.date = d >= now.getDate() ? dayOf(d, k) : dayOf(d, k % 12 + 1, now.getFullYear() + (k === 12 ? 1 : 0)); }
    if (!r.date) for (let i = 0; i < 7; i++) if ((m = take(new RegExp(` (?:(?:в|во|на|к|on) )?(следующ[а-я]+ |ближайш[а-я]+ |эт[а-я]+ |next )?(?:${DAYS[i].join('|')})(?= )`)))) {
      const ahead = (i - now.getDay() + 7) % 7 || 7; r.date = C.addDays(today, ahead);
      if (/^(след|next)/.test(m[1] || '') && C.weekStart(r.date) === C.weekStart(today)) r.date = C.addDays(r.date, 7); break; }
  }
  // ---- time
  const hours = r.date ? C.workHours(s, r.date) : null, open = hours?.[0] ?? 480;
  const num = x => (/^\d/.test(x) ? +x : HOURS[x]);
  const clock = (h, min, part) => { if (h > 24) return null; if (part) { if (/дня|вечера|pm/.test(part) && h < 12) h += 12; if (/утра|ночи|am/.test(part) && h === 12) h = 0; } else if (h < 12 && h * 60 + min < open && (h + 12) * 60 + min < 1440) h += 12; const t = h * 60 + min; return t < 1440 ? t : null; };
  const H = `(${NUM})(?:[:.-]([0-5]\\d))?(?: час[а-я]*)?${PART}`;
  const at = (a, b, c) => clock(num(a), +(b || 0), c);
  if ((m = take(new RegExp(` (?:с|от|from|between) ${H} (?:до|по|to|and) ${H}(?= )`)))) { const part = m[3] || m[6]; r.from = at(m[1], m[2], part); r.to = at(m[4], m[5], m[6]); if (r.to <= r.from) r.to = Math.min(1440, r.to + 720); }
  else {
    if ((m = take(new RegExp(` (?:после|не раньше|after) ${H}(?= )`)))) r.from = at(m[1], m[2], m[3]);
    if ((m = take(new RegExp(` (?:до|не позже|before) ${H}(?= )`)))) r.to = at(m[1], m[2], m[3]);
  }
  if ((m = take(new RegExp(` (?:в |к |на )?(?:пол|пол |половин[а-я]+ )(${Object.keys(HALF).join('|')})${PART}(?= )`)))) { const h = HALF[m[1]] - 1 || 12; r.start = clock(h, 30, m[2]); }
  else if (take(/ (в полдень|at noon)(?= )/)) r.start = 720;
  else if (r.from === null && r.to === null) {
    if ((m = take(new RegExp(` (?:в |к |на |at )?(\\d{1,2})[:.]([0-5]\\d)${PART}(?= )`)))) r.start = clock(+m[1], +m[2], m[3]);
    else if ((m = take(new RegExp(` (?:в|к|на|at|около|часов в) ${H}(?= )`))) || (m = take(new RegExp(` (${NUM})()(?: час[а-я]*) ?(утра|дня|вечера)?(?= )`))) || (m = take(/ (\d{1,2})() ?(am|pm|утра|дня|вечера)(?= )/))) r.start = at(m[1], m[2], m[3]);
  }
  if (r.start === null && r.from === null && r.to === null) {
    if (take(/ (?:с )?(утром|с утра|утра|in the morning|morning)(?= )/)) r.to = 720;
    else if (take(/ (днем|в обед|после обеда|afternoon)(?= )/)) { r.from = 720; r.to = 1020; }
    else if (take(/ (?:ближе к )?(вечером|вечеру|evening)(?= )/)) r.from = 1020;
  }
  // ---- services: the one whose words are met most fully
  const words = () => low(raw).split(' ').filter(w => w.length > 2);
  for (let pass = 0; pass < 3; pass++) {
    const have = words(); let best = null;
    for (const x of s.services) { if (r.serviceIds.includes(x.id)) continue; const w = low(x.name).split(/[^a-zа-я0-9]+/).filter(y => y.length > 2), hit = w.filter(y => have.some(h => h === y || near(h, y))); if (!hit.length) continue; const extra = w.filter(y => !hit.includes(y)); /* an unsaid word that is a service of its own («борода») counts against more */ const score = hit.length * 2 - extra.reduce((n, y) => n + (s.services.some(z => z.id !== x.id && low(z.name).split(/[^a-zа-я0-9]+/).includes(y)) ? 1.3 : .9), 0); if (score > 0 && (!best || score > best.score)) best = { score, x, hit }; }
    if (!best) break; r.serviceIds.push(best.x.id);
    raw = raw.split(' ').map(w => (w && best.hit.some(y => low(w) === y || near(w, y)) ? '' : w)).join(' ').replace(/^ ?/, ' ') + ' ';
  }
  // ---- client: by phone, then by name in any grammatical case
  if (r.phone) r.clientId = s.clients.find(c => c.phone === r.phone)?.id || null;
  const left = raw.split(/[^A-Za-zА-Яа-яЁёӀӏ-]+/).filter(w => w.length > 1 && !STOP.has(low(w)));
  if (!r.clientId) {
    const st = left.map(stem); let best = null;
    for (const c of s.clients) { const w = c.name.split(/[^A-Za-zА-Яа-яЁёӀӏ-]+/).filter(x => x.length > 1), i = w.length ? st.indexOf(stem(w[0])) : -1; if (i < 0) continue; const sc = 1 + w.slice(1).filter(x => st.includes(stem(x))).length * 3 + s.visits.filter(v => v.clientId === c.id).length / 1e4; if (!best || sc > best.sc) best = { sc, c, other: w.length < 2 && st.length > i + 1 && /^[А-ЯЁA-Z]/.test(left[i + 1] || '') }; }
    if (best) { r.clientId = best.c.id; }
  }
  if (!r.clientId) {
    m = /(?:меня зовут|мое имя|my name is|это) ([A-Za-zА-Яа-яЁёӀӏ-]{2,})/i.exec(String(text).replace(/ё/g, 'е'));
    const called = m && !STOP.has(low(m[1])) ? m[1] : null, w = called || left.find(x => /^[A-ZА-ЯЁӀ]/.test(x)) || (/^\s*(запиши|book)/i.test(text) ? left[0] : null);
    if (w) { const i = left.indexOf(w), two = left[i + 1] && /^[A-ZА-ЯЁ]/.test(left[i + 1]) && /^[A-ZА-ЯЁ]/.test(w) ? ' ' + left[i + 1] : ''; r.name = (called || two ? w[0].toUpperCase() + w.slice(1) : plainName(w)) + two; }
  }
  return r;
}
export const understood = r => !!(r.date || r.start !== null || r.from !== null || r.to !== null || r.serviceIds.length || r.clientId || r.name || r.phone);

// The wanted time if it is free, and the nearest free ones.
export function offers(s, r, now = new Date(), count = 4) {
  const items = r.serviceIds.map(id => s.services.find(x => x.id === id)).filter(Boolean), dur = items.reduce((n, i) => n + i.dur, 0) || 60, today = C.iso(now);
  const fits = t => (r.from === null || t >= r.from) && (r.to === null || t + (r.from === null ? 0 : dur) <= r.to);
  const exact = !!(r.date && r.start !== null && C.freeGaps(s, r.date, now).some(([a, b]) => r.start >= a && r.start + dur <= b)), list = [];
  for (let i = 0; i < 21 && list.length < count; i++) {
    const d = C.addDays(r.date || today, i), all = C.freeStarts(s, d, dur, now).filter(t => fits(t) && !(d === r.date && t === r.start));
    const wish = r.start ?? r.from ?? null; if (wish !== null) all.sort((a, b) => Math.abs(a - wish) - Math.abs(b - wish) || a - b);
    const pick = []; for (const t of all) if (pick.length < (i ? 2 : 3) && pick.every(x => Math.abs(x - t) >= 30)) pick.push(t);
    for (const t of pick.sort((a, b) => a - b)) if (list.length < count) list.push({ date: d, start: t });
  }
  return { dur, exact, list };
}

// ---------- a cancelled visit: who can take the time ----------
export function replacements(s, { date, start, dur, clientId }, now = new Date()) {
  const today = C.iso(now), wd = C.weekday(date), out = [];
  for (const w of s.waits || []) {
    if (w.clientId === clientId || (w.date && w.date !== date) || (w.from != null && start + dur <= w.from) || (w.to != null && start >= w.to)) continue;
    const c = s.clients.find(x => x.id === w.clientId); if (c) out.push({ client: c, wait: w.id, score: 1000, why: 'wait' });
  }
  for (const c of s.clients) {
    if (c.id === clientId || out.some(x => x.client.id === c.id)) continue;
    const i = C.clientInfo(s, c.id, now); if (!i.done.length || i.all.some(v => v.date === date && C.takesTime(v))) continue;
    const usual = [...i.done].map(v => v.dur).sort((a, b) => a - b)[i.done.length >> 1]; if (usual > dur) continue;
    const passed = C.daysBetween(i.last.date, date), due = passed / i.every;
    if (i.next && i.next.date <= date) continue; if (passed > 365) continue;
    const sameDay = i.done.filter(v => C.weekday(v.date) === wd).length, sameTime = i.done.filter(v => Math.abs(v.start - start) <= 90).length, n = i.done.length;
    const later = i.next && C.daysBetween(date, i.next.date) <= 21;
    if (!later && due < .7) continue;
    const score = Math.min(due, 2) * 30 + sameDay / n * 25 + sameTime / n * 25 + (later ? 30 : 0) - i.noshows * 15;
    out.push({ client: c, score, why: later ? 'later' : sameDay / n >= .4 && sameTime / n >= .4 ? 'usual' : sameTime / n >= .5 ? 'time' : 'due', next: i.next, passed, every: i.every });
  }
  return out.map(x => ({ ...x, asked: x.client.askedOn === today })).sort((a, b) => a.asked - b.asked || b.score - a.score).slice(0, 8);
}

// ---------- no-shows ----------
export function risk(s, id, now = new Date()) {
  const i = C.clientInfo(s, id, now), total = i.done.length + i.noshows;
  return { misses: i.noshows, total, level: i.noshows >= 2 || (i.noshows && i.noshows / total >= .34) ? 'high' : i.noshows ? 'some' : 'none' };
}

// ---------- what an hour of work brings ----------
export function hourValue(s, now = new Date(), days = 90) {
  const from = C.addDays(C.iso(now), -days), by = new Map();
  for (const v of s.visits) { if (v.kind === 'block' || v.date < from || C.statusOf(v, now) !== 'done' || v.items?.length !== 1 || !v.price || !v.dur) continue; const x = by.get(v.items[0].name) || { name: v.items[0].name, sum: 0, min: 0, count: 0 }; x.sum += v.price; x.min += v.dur; x.count++; by.set(x.name, x); }
  return [...by.values()].filter(x => x.count >= 2).map(x => ({ ...x, hour: Math.round(x.sum / x.min * 60) })).sort((a, b) => b.hour - a.hour);
}
export function goalPlan(s, goal, now = new Date()) {
  const today = C.iso(now), m = today.slice(0, 7), st = C.monthStats(s, m, now), have = st.earned + st.expected, left = Math.max(0, goal - have);
  const avg = st.average || C.monthStats(s, C.shiftMonth(m, -1), now).average || s.services[0]?.price || 0, dur = s.services[0]?.dur || 60;
  let free = 0; for (let d = today; d.startsWith(m); d = C.addDays(d, 1)) free += C.windowsFor(s, d, dur, now).length;
  return { have, left, avg, free, need: avg ? Math.ceil(left / avg) : 0, pct: goal ? Math.min(1, have / goal) : 0 };
}

// ---------- booking link: free times travel inside the link, so no server is needed ----------
const bytes = t => { const o = []; for (const ch of t) { const c = ch.codePointAt(0); if (c < 128 && c !== 27) o.push(c); else if (c >= 0x400 && c < 0x480) o.push(c - 0x400 + 128); else for (let i = 0; i < ch.length; i++) { const u = ch.charCodeAt(i); o.push(27, u >> 8, u & 255); } } return o; };
const unbytes = o => { let t = ''; for (let i = 0; i < o.length; i++) { if (o[i] === 27) { t += String.fromCharCode(o[i + 1] << 8 | o[i + 2]); i += 2; } else t += String.fromCharCode(o[i] < 128 ? o[i] : o[i] - 128 + 0x400); } return t; };
const q = m => Math.round(m / 5).toString(36).padStart(2, '0'); // five-minute steps, two characters
export function packLink(s, { lang = 'ru', days = 14, now = new Date() } = {}) {
  const st = s.settings, today = C.iso(now), list = s.services.slice(0, 10).map(x => [x.name, x.dur, x.price]), d = [];
  for (let i = 0; i < days; i++) d.push(C.freeGaps(s, C.addDays(today, i), now).map(([a, b]) => q(a) + q(Math.min(b, 1435))).join(''));
  const o = [1, lang, st.name, st.place, (st.phone || '').replace(/\D/g, ''), st.currency, st.step, today.replace(/-/g, ''), d.join('.'), list, Math.floor(now.getHours() * 60 + now.getMinutes())];
  return btoa(String.fromCharCode(...bytes(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function openLink(code) {
  try {
    const o = JSON.parse(unbytes([...atob(code.replace(/-/g, '+').replace(/_/g, '/'))].map(c => c.charCodeAt(0)))); if (o[0] !== 1) return null;
    const first = o[7].replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3');
    return { lang: o[1], name: o[2], place: o[3], phone: o[4], currency: o[5], step: o[6], made: first, madeAt: o[10], days: o[8].split('.').map((x, i) => ({ date: C.addDays(first, i), gaps: (x.match(/.{4}/g) || []).map(g => [parseInt(g.slice(0, 2), 36) * 5, parseInt(g.slice(2), 36) * 5]) })), services: o[9].map(([name, dur, price]) => ({ name, dur, price })) };
  } catch { return null; }
}
