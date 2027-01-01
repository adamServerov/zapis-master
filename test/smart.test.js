import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../src/core.js'; import * as M from '../src/smart.js';
const now = new Date(2027, 0, 13, 11, 20); // Wednesday
const st = () => ({ ...C.emptyState(), waits: [], services: [['a', 'Маникюр с покрытием', 120, 2200], ['b', 'Маникюр', 60, 1200], ['c', 'Педикюр', 90, 2500], ['d', 'Мужская стрижка', 60, 1500], ['e', 'Стрижка и борода', 90, 2200], ['f', 'Борода', 30, 900], ['g', 'Замена смесителя', 60, 2000]].map(([id, name, dur, price]) => ({ id, name, dur, price })), clients: [['1', 'Марьям', '+79001112233'], ['2', 'Анна Котова', ''], ['3', 'Анна Белова', ''], ['4', 'Руслан', ''], ['5', 'Елена', ''], ['6', 'Сергей П.', '']].map(([id, name, phone]) => ({ id, name, phone, note: '' })) });
const P = t => { const r = M.parseBooking(t, st(), now); return [r.clientId || r.name, r.date?.slice(5), r.start === null ? (r.from === null && r.to === null ? null : `${r.from ?? ''}-${r.to ?? ''}`) : C.hm(r.start), r.serviceIds.join('')]; };
const cases = [
  ['Запиши Марьям завтра в три на маникюр', ['1', '01-14', '15:00', 'b']],
  ['запиши марьям на завтра в 15:30 маникюр с покрытием', ['1', '01-14', '15:30', 'a']],
  ['Здравствуйте! Хочу записаться: Педикюр, 14 января в 15:00. Меня зовут Хава.', ['Хава', '01-14', '15:00', 'c']],
  ['Анну Белову в пятницу в 10 утра на стрижку', ['3', '01-15', '10:00', 'd']],
  ['Руслана на субботу в половине пятого, стрижка и борода', ['4', '01-16', '16:30', 'e']],
  ['Можно завтра после 5 на бороду?', ['', '01-14', '1020-', 'f']],
  ['Запиши Магомеда послезавтра в 12 замена смесителя', ['Магомед', '01-15', '12:00', 'g']],
  ['Запиши Дмитрия 20.01 в 18.30', ['Дмитрий', '01-20', '18:30', '']],
  ['Елену в следующий понедельник с 2 до 5', ['5', '01-18', '840-1020', '']],
  ['Сергея на 25 число в 7 вечера', ['6', '01-25', '19:00', '']],
  ['в среду в 11', ['', '01-20', '11:00', '']],
  ['Добрый день, есть время сегодня вечером?', ['', '01-13', '1020-', '']],
  ['запиши Зарину через неделю к двум часам, маникюр и педикюр', ['Зарина', '01-20', '14:00', 'bc']],
  ['Запиши Иссу 3 февраля в 9 утра', ['Исса', '02-03', '09:00', '']],
  ['Book Helen tomorrow at 3pm', ['Helen', '01-14', '15:00', '']],
  ['10 января в 12', ['', '01-10', '12:00', '']],
  ['просто текст без смысла', ['', undefined, null, '']],
];
for (const [t, want] of cases) test('phrase: ' + t, () => assert.deepEqual(P(t), want));
test('a plain word picks the plain service, in any order of the list', () => { for (const rev of [0, 1]) { const s = st(); s.services = s.services.filter(x => 'def'.includes(x.id)); if (rev) s.services.reverse(); assert.deepEqual(M.parseBooking('Руслана завтра в три на стрижку', s, now).serviceIds, ['d']); assert.deepEqual(M.parseBooking('Руслана завтра в три на стрижку и бороду', s, now).serviceIds, ['e']); } });
test('phone is found, known number finds the client, and is not taken for a date or time', () => {
  const r = M.parseBooking('Это Лейла, 8 900 222-33-44, завтра в 16:00', st(), now); assert.equal(r.phone, '+79002223344'); assert.equal(r.name, 'Лейла'); assert.equal(r.start, 960);
  assert.equal(M.parseBooking('+7 900 111 22 33 завтра', st(), now).clientId, '1');
});
test('odd input never breaks it', () => { for (const t of ['', null, '99 января в 99', '31.02 в 25:00', '((( [[ \\d+ .*', 'в '.repeat(500), '1'.repeat(300), '🙂🙂 завтра 🙂']) assert.doesNotThrow(() => { const r = M.parseBooking(t, st(), now); M.offers(st(), r, now); assert.ok(r.start === null || (r.start >= 0 && r.start < 1440)); assert.ok(!r.date || /^\d{4}-\d\d-\d\d$/.test(r.date)); }); });
test('offers: exact when free, nearest when busy, only inside the wished hours', () => {
  const s = st(), ask = t => M.offers(s, M.parseBooking(t, s, now), now); assert.equal(ask('завтра в 15:00 маникюр').exact, true);
  s.visits = [{ id: 'x', clientId: '1', date: '2027-01-14', start: 870, dur: 90, status: 'planned', items: [], price: 0 }];
  const o = ask('завтра в 15:00 маникюр'); assert.equal(o.exact, false); assert.deepEqual(o.list.slice(0, 2), [{ date: '2027-01-14', start: 810 }, { date: '2027-01-14', start: 960 }]);
  assert.ok(ask('завтра после 5 борода').list.filter(x => x.date === '2027-01-14').every(x => x.start >= 1020));
});
test('replacement: waiting list first, then whose usual break has passed; busy and too long ones are left out', () => {
  const s = st(), v = (clientId, date, start, dur, x = {}) => s.visits.push({ id: 'v' + s.visits.length, clientId, date, start, dur, status: 'planned', items: [], price: 1000, ...x });
  for (const d of ['2026-10-15', '2026-11-12', '2026-12-10']) v('1', d, 900, 60); // Thursdays at 15:00, every 28 days
  for (const d of ['2026-10-20', '2026-11-20', '2026-12-09']) v('2', d, 600, 180); // needs three hours
  for (const d of ['2026-12-30', '2027-01-06']) v('4', d, 900, 60); v('4', '2027-01-14', 1100, 30); // already comes that day
  for (const d of ['2026-11-01', '2026-12-01']) v('5', d, 900, 60); v('5', '2027-01-20', 900, 60); // booked for later
  s.waits = [{ id: 'w', clientId: '3', date: null, from: null, to: null }];
  const r = M.replacements(s, { date: '2027-01-14', start: 900, dur: 60, clientId: '6' }, now);
  assert.equal(r[0].client.id, '3'); assert.equal(r[0].why, 'wait'); assert.deepEqual(r.map(x => x.client.id).sort(), ['1', '3', '5']); assert.equal(r.find(x => x.client.id === '5').why, 'later'); assert.equal(r.find(x => x.client.id === '1').why, 'usual');
});
test('no-show risk', () => { const s = st(); const v = (status, date) => s.visits.push({ id: date, clientId: '1', date, start: 600, dur: 60, status, items: [], price: 0 }); v('planned', '2026-12-01'); v('planned', '2026-12-02'); v('planned', '2026-12-03'); assert.equal(M.risk(s, '1', now).level, 'none'); v('noshow', '2026-12-04'); assert.equal(M.risk(s, '1', now).level, 'some'); v('noshow', '2026-12-05'); assert.equal(M.risk(s, '1', now).level, 'high'); });
test('value of an hour and the monthly goal', () => {
  const s = st(); const v = (name, dur, price, date) => s.visits.push({ id: date + name, clientId: '1', date, start: 600, dur, price, status: 'planned', items: [{ name, price, dur }] });
  v('Борода', 30, 900, '2027-01-04'); v('Борода', 30, 900, '2027-01-05'); v('Педикюр', 90, 2500, '2027-01-06'); v('Педикюр', 90, 2500, '2027-01-07');
  assert.deepEqual(M.hourValue(s, now).map(x => [x.name, x.hour]), [['Борода', 1800], ['Педикюр', 1667]]);
  const g = M.goalPlan(s, 10000, now); assert.equal(g.have, 6800); assert.equal(g.left, 3200); assert.equal(g.need, 2); assert.ok(g.free > 20);
});
test('booking link: round trip, any letters, short, damaged ones refused', () => {
  const s = st(); s.settings = { ...s.settings, name: 'Студия «Лак» 🙂 ГӀалгӀа', place: 'ул. Садовая, 12', phone: '+79001112233' }; s.visits = [{ id: 'x', clientId: '1', date: '2027-01-14', start: 870, dur: 90, status: 'planned', items: [], price: 0 }];
  const code = M.packLink(s, { now }), o = M.openLink(code); assert.equal(o.name, s.settings.name); assert.equal(o.phone, '79001112233'); assert.deepEqual(o.days[1], { date: '2027-01-14', gaps: [[600, 870], [960, 1200]] }); assert.equal(o.days[4].gaps.length, 0); assert.equal(o.services[2].name, 'Педикюр'); assert.ok(code.length < 700, 'length ' + code.length);
  for (const bad of ['', 'abc', code.slice(3), '%%%']) assert.equal(M.openLink(bad), null);
});
