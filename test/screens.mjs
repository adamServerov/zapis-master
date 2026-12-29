// Clicks through the real app in a browser. Run: npm run build && node test/screens.mjs (needs Playwright)
import { createRequire } from 'node:module'; import http from 'node:http'; import { existsSync, readFileSync } from 'node:fs'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process';
import { demo } from '../tools/demo.mjs'; import { makeBackup } from '../src/core.js';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html', png: 'image/png', woff2: 'font/woff2' }, root = process.env.ROOT || 'www';
const srv = http.createServer((q, r) => { const f = root + (q.url === '/' ? '/index.html' : q.url.split('?')[0]); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }).end(readFileSync(f)); }).listen(8132);
const b = await chromium.launch(), errs = [];
const page = async (state, now = new Date(2027, 0, 13, 11, 20)) => { const c = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block', locale: 'ru-RU', acceptDownloads: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.clock.setFixedTime(now); if (state) await p.addInitScript(s => { localStorage.okoshko ||= s; }, JSON.stringify(state)); await p.goto('http://localhost:8132/'); await p.waitForSelector('.tabs,.welcome'); p.data = async () => { await p.waitForTimeout(250); return JSON.parse(await p.evaluate(() => localStorage.okoshko)); }; p.has = async t => assert.ok(await p.getByText(t).first().isVisible(), 'not visible: ' + t); return p; };
const step = async (name, f) => { await f(); console.log('ok', name); };
let p;
await step('first start, free version, first client and visit', async () => {
  p = await page(); await p.click('text=Барбер'); await p.click('text=Дальше'); await p.click('text=Начать с бесплатной версии');
  await p.click('.fab'); await p.fill('.pick input', 'Руслан'); await p.click('text=Новый клиент'); await p.fill('.pick input[type=tel]', '8 999 111 22 33'); await p.click('text=Добавить клиента');
  await p.click('.chip:has-text("Стрижка и борода")'); await p.click('.chip.lit:has-text("15:00")'); await p.click('text=Сохранить');
  const d = await p.data(); assert.equal(d.visits.length, 1); assert.equal(d.visits[0].start, 900); assert.equal(d.visits[0].dur, 90); assert.equal(d.visits[0].price, 2200); assert.equal(d.clients[0].phone, '+79991112233'); assert.equal(d.premium.trialStart, null);
});
await step('data survives a restart', async () => { await p.reload(); await p.waitForSelector('.visit'); await p.has('Руслан'); });
await step('an overlapping visit warns', async () => { await p.click('.fab'); await p.fill('input[type=time]', '15:30'); await p.waitForSelector('.warn'); await p.keyboard.press('Escape'); });
await step('cancel and undo', async () => { await p.click('.visit'); await p.click('text=Отменить запись'); assert.equal((await p.data()).visits[0].status, 'canceled'); assert.equal(await p.locator('.visit').count(), 0); await p.click('text=Вернуть'); assert.equal((await p.data()).visits[0].status, 'planned'); });
await step('free limit: 25 clients, nothing lost, Premium offered', async () => {
  const s = demo('ru', new Date(2027, 0, 13)); s.premium = { trialStart: '2026-11-01', key: null, seen: '2027-01-13' }; while (s.clients.length < 25) s.clients.push({ id: 'x' + s.clients.length, name: 'Клиент ' + s.clients.length, phone: '', note: '' });
  p = await page(s); await p.click('.tabs button >> nth=1'); await p.click('[aria-label="Новый клиент"]'); await p.has('Окошко Premium'); await p.has('Бесплатно можно вести 25'); assert.equal(await p.locator('text=Попробовать 14 дней').count(), 0);
  await p.click('.plan >> nth=0'); await p.has('Оплата пока не подключена');
});
await step('wrong key refused, real key accepted and kept after restart', async () => {
  await p.click('text=У меня есть ключ'); await p.fill('.sheet textarea', 'OK-abc'); await p.click('.sheet .btn.main'); await p.has('Ключ не подошёл');
  if (process.env.KEYFILE) {
    const key = execFileSync('node', ['tools/make-key.mjs', '--private', process.env.KEYFILE, '--plan', 'year', '--log', 'no'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    await p.fill('.sheet textarea', 'Ваш ключ: ' + key + ' Спасибо!'); await p.click('.sheet .btn.main'); await p.waitForSelector('.sheet', { state: 'detached' });
    await p.click('[aria-label="Новый клиент"]'); await p.fill('.sheet input >> nth=0', 'Двадцать шестой'); await p.click('text=Сохранить'); assert.equal((await p.data()).clients.length, 26);
    await p.reload(); await p.waitForSelector('.tabs'); await p.click('.tabs button >> nth=4'); await p.has('Включён до');
  }
});
await step('picture and backup are saved, backup restores', async () => {
  p = await page(demo('ru', new Date(2027, 0, 13))); await p.click('.tabs button >> nth=2'); await p.waitForSelector('.preview img'); let [d] = await Promise.all([p.waitForEvent('download'), p.click('text=Поделиться')]); assert.equal(d.suggestedFilename(), 'okoshko.png');
  await p.click('.tabs button >> nth=4'); await p.click('text=Резервная копия'); [d] = await Promise.all([p.waitForEvent('download'), p.click('text=Сохранить копию')]); const text = readFileSync(await d.path(), 'utf8'); assert.equal(JSON.parse(text).data.clients.length, 12);
  const other = demo('ru', new Date(2027, 0, 13)); other.clients = other.clients.slice(0, 2); const pick = async t => { const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('text=Восстановить из копии')]); await fc.setFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(t) }); };
  await pick('{broken'); await p.has('Это не копия'); await pick(makeBackup(other)); await p.click('text=Заменить'); assert.equal((await p.data()).clients.length, 2);
});
await step('repeating visits', async () => { p = await page(demo('ru', new Date(2027, 0, 13))); const n = (await p.data()).visits.length; await p.click('.fab'); await p.click('.opt >> nth=0'); await p.click('text=Каждую неделю'); await p.fill('input[type=time]', '19:00'); await p.click('text=Сохранить'); assert.equal((await p.data()).visits.length, n + 5); });
await step('message opens with the text filled in', async () => { p = await page(demo('ru', new Date(2027, 0, 13))); await p.click('.banner >> nth=0'); await p.click('.sheet .row >> nth=2'); const t = await p.inputValue('.sheet textarea >> nth=0'); assert.match(t, /Хава.*14 января в 16:00, Педикюр\. Адрес: ул\. Садовая, 12\./s); assert.doesNotMatch(t, /\{/); });
await step('no sideways scroll at 320 px, both languages', async () => { for (const l of ['ru', 'en']) { p = await page(demo(l, new Date(2027, 0, 13))); await p.setViewportSize({ width: 320, height: 640 }); for (let i = 0; i < 5; i++) { await p.click(`.tabs button >> nth=${i}`); await p.waitForTimeout(80); const w = await p.evaluate(() => { const m = document.querySelector('main'); return [m.scrollWidth, m.clientWidth, [...m.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.scroll')).map(e => e.className).slice(0, 4)]; }); assert.ok(w[0] <= w[1], `${l} tab ${i}: ${JSON.stringify(w)}`); } } });
await step('every settings sheet opens and closes', async () => { await p.click('.tabs button >> nth=4'); const n = await p.locator('main .row').count(); for (let i = 0; i < n; i++) { await p.click(`main .row >> nth=${i}`); await p.waitForSelector('.sheet'); await p.keyboard.press('Escape'); await p.waitForSelector('.sheet', { state: 'detached' }); } });
assert.deepEqual(errs, []); console.log('no page errors'); await b.close(); srv.close();
