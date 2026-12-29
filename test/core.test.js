import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../src/core.js'; import { checkKey } from '../src/license.js';
import { generateKeyPairSync, sign } from 'node:crypto';
const now = new Date(2026, 11, 30, 12, 10); // Wednesday
const S = (visits = [], clients = [{ id: 'a', name: 'Анна', phone: '+79991112233', note: '' }]) => ({ ...C.emptyState(), visits: visits.map((v, i) => ({ id: 'v' + i, clientId: 'a', dur: 60, status: 'planned', price: 1000, items: [], ...v })), clients });
test('free gaps skip visits, start from now, and respect days off', () => {
  const s = S([{ date: '2026-12-30', start: 840 }, { date: '2026-12-30', start: 960, status: 'canceled' }]);
  assert.deepEqual(C.freeGaps(s, '2026-12-30', now), [[750, 840], [900, 1200]]);
  assert.deepEqual(C.freeGaps(s, '2026-12-29', now), []);
  assert.deepEqual(C.freeGaps(s, '2027-01-03', now), []); // Sunday
  s.settings.daysOff.push('2026-12-31'); assert.deepEqual(C.freeGaps(s, '2026-12-31', now), []);
});
test('overlapping, long and out-of-hours visits do not break the gaps', () => {
  const s = S([{ date: '2026-12-31', start: 540, dur: 120 }, { date: '2026-12-31', start: 600, dur: 180 }, { date: '2026-12-31', start: 1170, dur: 90 }]);
  assert.deepEqual(C.freeGaps(s, '2026-12-31', now), [[780, 1170]]);
  assert.equal(C.overlaps(s, { id: 'x', date: '2026-12-31', start: 770, dur: 30 }).length, 1);
  assert.equal(C.overlaps(s, { id: 'x', date: '2026-12-31', start: 780, dur: 30 }).length, 0);
  s.visits = [{ id: 'z', date: '2026-12-31', start: 1260, dur: 30, status: 'planned' }];
  assert.deepEqual(C.freeGaps(s, '2026-12-31', now), [[600, 1200]]);
});
test('windows for the picture never overlap each other', () => {
  const s = S([{ date: '2026-12-31', start: 720, dur: 60 }]);
  assert.deepEqual(C.windowsFor(s, '2026-12-31', 90, now), [600, 780, 870, 960, 1050]);
});
test('repeat skips busy dates and days off, across the new year and DST-free math', () => {
  const s = S([{ date: '2027-01-13', start: 600 }]);
  const r = C.repeatVisit(s, { id: 'q', date: '2026-12-30', start: 600, dur: 60 }, 1, 3);
  assert.deepEqual(r.made.map(v => v.date), ['2027-01-06', '2027-01-20']); assert.deepEqual(r.busy, ['2027-01-13']);
  assert.equal(C.addDays('2026-03-28', 2), '2026-03-30'); assert.equal(C.weekStart('2027-01-03'), '2026-12-28');
});
test('past visits count as done; income splits by service', () => {
  const s = S([{ date: '2026-12-30', start: 600, price: 900, items: [{ name: 'A', price: 600 }, { name: 'B', price: 400 }] }, { date: '2026-12-30', start: 720 }, { date: '2026-12-10', start: 720, status: 'noshow' }]);
  const m = C.monthStats(s, '2026-12', now);
  assert.equal(m.earned, 900); assert.equal(m.expected, 1000); assert.equal(m.noshows, 1);
  assert.deepEqual(m.services.map(x => x.sum), [540, 360]);
});
test('due clients: usual break passed and nothing planned', () => {
  const v = ['2026-10-01', '2026-10-22', '2026-11-12', '2026-12-03'].map(date => ({ date, start: 600 }));
  const [d] = C.dueClients(S(v), now); assert.equal(d.every, 21); assert.equal(d.passed, 27);
  assert.equal(C.dueClients(S([...v, { date: '2027-01-02', start: 600 }]), now).length, 0);
});
test('phones and search', () => {
  assert.equal(C.normalPhone('8 (999) 111-22-33'), '+79991112233'); assert.equal(C.normalPhone('999 111 22 33'), '+79991112233'); assert.equal(C.normalPhone('+44 20 1234'), '+44201234');
  const s = S(); assert.equal(C.findClients(s, 'анн').length, 1); assert.equal(C.findClients(s, '8999111').length, 1); assert.equal(C.findClients(s, 'zzz').length, 0);
});
test('reminders: before the visit and the evening before', () => {
  const s = S([{ date: '2026-12-31', start: 600 }, { date: '2026-12-30', start: 735 }, { date: '2026-12-31', start: 700, status: 'canceled' }]);
  const r = C.plannedReminders(s, now);
  assert.deepEqual(r.map(x => [x.type, x.at.getDate(), x.at.getHours(), x.at.getMinutes()]), [['evening', 30, 19, 0], ['visit', 31, 9, 30]]); assert.equal(r[0].count, 1);
});
test('trial, key, expiry and clock turned back', () => {
  const p = { trialStart: '2026-12-20', seen: '2026-12-30' };
  assert.equal(C.premiumState(p, null, now).left, 4);
  assert.equal(C.premiumState({ ...p, seen: '2027-02-01' }, null, now).on, false);
  assert.equal(C.premiumState(p, { ok: true, until: '2026-12-01' }, new Date(2027, 1, 1)).expired, '2026-12-01');
  assert.equal(C.premiumState({}, { ok: true, forever: true }, now).forever, true);
});
test('backup round trip, damaged files refused, CSV safe', () => {
  const s = S([{ date: '2026-12-30', start: 600, note: '=1+1' }]);
  assert.equal(C.readBackup(C.makeBackup(s)).visits.length, 1);
  for (const bad of ['', '{}', '{"app":"okoshko","data":{}}', C.makeBackup(s).replace('2026-12-30', 'oops')]) assert.equal(C.readBackup(bad), null);
  assert.match(C.visitsCsv(s, ['d'], { done: 'ok', planned: 'p' }, now), /'=1\+1/);
});
test('messages', () => assert.equal(C.fill('Здравствуйте, {name}! {x}', { name: 'Анна' }), 'Здравствуйте, Анна! {x}'));
test('keys: real one works, changed one does not', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' }), j = publicKey.export({ format: 'jwk' });
  const body = Buffer.from([1, 109, 9, 246, 1, 2, 3, 4]);
  const key = 'OK-' + Buffer.concat([body, sign('sha256', body, { key: privateKey, dsaEncoding: 'ieee-p1363' })]).toString('base64url');
  const r = await checkKey(` Ваш ключ:\n ${key.slice(0, 40)}\n${key.slice(40)} `, 'OK', j);
  assert.equal(r.ok, true); assert.equal(r.until, '2026-12-25');
  assert.equal((await checkKey(key.replace(/.(?=.{60}$)/, c => c === 'A' ? 'B' : 'A'), 'OK', j)).ok, false);
  assert.equal((await checkKey(key, 'PL', j)).ok, false); assert.equal((await checkKey('', 'OK', j)).ok, false);
});
