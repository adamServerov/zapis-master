// Invented people and prices for screenshots. No real data.
import * as C from '../src/core.js';
export function demo(lang = 'ru', now = new Date()) {
  const ru = lang === 'ru', L = (a, b) => ru ? a : b, t = C.iso(now), s = C.emptyState(); let seed = 7, made = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  s.services = [[L('Маникюр с покрытием', 'Manicure with gel'), 120, 2200, 2], [L('Маникюр', 'Manicure'), 60, 1200, 1], [L('Педикюр', 'Pedicure'), 90, 2500, 3], [L('Снятие покрытия', 'Gel removal'), 30, 400, 4]].map(([name, dur, price, color], i) => ({ id: 's' + i, name, dur, price, color }));
  const names = ru ? ['Амина Б.', 'Елена Смирнова', 'Марьям', 'Ольга Котова', 'Лейла', 'Ирина П.', 'Хава', 'Светлана', 'Зарина М.', 'Наталья', 'Дарья Л.', 'Мадина'] : ['Amina B.', 'Helen Smith', 'Mary', 'Olga K.', 'Layla', 'Irene P.', 'Eve', 'Claire', 'Zara M.', 'Natalie', 'Daria L.', 'Madina'];
  s.clients = names.map((name, i) => ({ id: 'c' + i, name, phone: '+7900000' + String(1000 + i * 37), note: i === 0 ? L('Любит бежевый и форму «миндаль»', 'Likes beige, almond shape') : '', since: t }));
  s.settings = { ...s.settings, ready: true, lang, name: L('Студия «Лак»', 'Lacquer Studio'), place: L('ул. Садовая, 12', '12 Garden St'), askedNotify: true, hours: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, d === 0 ? null : [600, 1200]])) };
  const it = i => { const { id, name, price, dur } = s.services[i]; return { id, name, price, dur }; };
  const add = (n, c, start, items, x = {}) => { const list = items.map(it); s.visits.push({ id: `v${made++}`, clientId: 'c' + c, date: C.addDays(t, n), start, items: list, dur: list.reduce((a, b) => a + b.dur, 0), price: list.reduce((a, b) => a + b.price, 0), note: '', status: 'planned', reminded: false, ...x }); };
  for (let d = -75; d < 0; d++) { if (!C.workHours(s, C.addDays(t, d))) continue; let at = 600; while (at < 1080 && rnd() < .72) { const k = Math.floor(rnd() * 3); add(d, Math.floor(rnd() * 10), at, [k]); at += s.services[k].dur + (rnd() < .4 ? 30 : 0); } }
  s.visits = s.visits.filter(v => !(v.clientId === 'c4' && v.date > C.addDays(t, -40)) && !(v.clientId === 'c7' && v.date > C.addDays(t, -36)));
  add(0, 0, 600, [0]); add(0, 1, 750, [1]); add(0, 2, 900, [2, 3]); add(0, 3, 1080, [1]);
  add(1, 5, 600, [0], { reminded: true }); add(1, 8, 780, [1]); add(1, 6, 960, [2]); add(2, 9, 660, [0]); add(2, 10, 900, [0]); add(3, 11, 600, [1]); add(3, 0, 840, [2]); add(4, 1, 720, [0]); add(5, 2, 600, [2]); add(6, 3, 900, [0]);
  s.visits.push({ id: 'b1', kind: 'block', clientId: null, items: [], price: 0, status: 'planned', date: t, start: 840, dur: 45, note: L('Обед', 'Lunch') });
  s.premium = { trialStart: t, key: null, seen: t };
  return s;
}
