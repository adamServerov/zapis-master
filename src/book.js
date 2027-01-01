// The page a client opens from the booking link. Everything it shows comes from the part of the link after "#",
// which browsers do not send to any server. It stores nothing.
import { openLink } from './smart.js';
import { hm, iso, nowMin, fromIso } from './core.js';
const $ = (t, p = {}, ...k) => { const e = document.createElement(t); for (const i in p) i in e ? (e[i] = p[i]) : e.setAttribute(i, p[i]); e.append(...k.filter(x => x != null)); return e; };
const d = openLink(location.hash.slice(1)), ru = d ? d.lang === 'ru' : !/^en/.test(navigator.language), L = (a, b) => ru ? a : b, root = document.getElementById('b'), loc = ru ? 'ru-RU' : 'en-GB';
const fmt = (x, o) => new Intl.DateTimeFormat(loc, o).format(fromIso(x)), money = n => `${new Intl.NumberFormat(loc).format(n)} ${d.currency}`, length = m => [Math.floor(m / 60) && `${Math.floor(m / 60)} ${L('ч', 'h')}`, m % 60 && `${m % 60} ${L('мин', 'min')}`].filter(Boolean).join(' ');
document.documentElement.lang = ru ? 'ru' : 'en';
const pick = { service: null, date: null, start: null, name: '' };
const starts = (x, dur) => { const now = new Date(), from = x.date === iso(now) ? nowMin(now) + 30 : x.date < iso(now) ? 9999 : 0, o = []; for (const [a, b] of x.gaps) for (let t = a; t + dur <= b; t += d.step) if (t >= from) o.push(t); return o; };
const message = () => `${L('Здравствуйте! Хочу записаться: ', 'Hello! I would like to book: ')}${d.services[pick.service].name}, ${fmt(pick.date, { day: 'numeric', month: 'long' })} ${L('в', 'at')} ${hm(pick.start)}. ${L('Меня зовут', 'My name is')} ${pick.name.trim()}.`;
function draw() {
  const s = d.services[pick.service], out = [$('header', {}, $('h1', {}, d.name || L('Запись', 'Booking')), d.place ? $('p', {}, d.place) : null)];
  out.push($('h2', {}, L('Что делаем?', 'What would you like?')), $('div', { className: 'list' }, ...d.services.map((x, i) => $('button', { type: 'button', className: i === pick.service ? 'on' : '', ariaPressed: String(i === pick.service), onclick: () => { pick.service = i; pick.start = null; if (!pick.date || !starts(d.days.find(y => y.date === pick.date), x.dur).length) pick.date = d.days.find(y => starts(y, x.dur).length)?.date || null; draw(); } }, $('span', {}, $('b', {}, x.name), $('small', {}, length(x.dur))), $('b', {}, money(x.price))))));
  if (s) {
    const free = d.days.filter(x => starts(x, s.dur).length);
    out.push($('h2', { id: 'when' }, L('Когда удобно?', 'When suits you?')));
    if (!free.length) out.push($('p', { className: 'note' }, L('Свободного времени сейчас нет. Напишите мастеру, он подскажет ближайшее.', 'No free times right now. Send a message and ask for the nearest one.')));
    else out.push($('div', { className: 'days' }, ...free.map(x => $('button', { type: 'button', className: x.date === pick.date ? 'on' : '', ariaPressed: String(x.date === pick.date), onclick: e => { const at = e.currentTarget.parentNode.scrollLeft; pick.date = x.date; pick.start = null; draw(); document.querySelector('.days').scrollLeft = at; } }, $('small', {}, fmt(x.date, { weekday: 'short' })), $('b', {}, String(+x.date.slice(8))), $('small', {}, fmt(x.date, { month: 'short' }).replace('.', ''))))),
      $('div', { className: 'times' }, ...starts(d.days.find(x => x.date === pick.date), s.dur).map(t => $('button', { type: 'button', className: t === pick.start ? 'on' : '', ariaPressed: String(t === pick.start), onclick: () => { const at = document.querySelector('.days').scrollLeft; pick.start = t; draw(); document.querySelector('.days').scrollLeft = at; document.getElementById('send').scrollIntoView({ behavior: 'smooth', block: 'end' }); } }, hm(t)))));
  }
  if (s && pick.start !== null) {
    const name = $('input', { type: 'text', id: 'name', value: pick.name, maxLength: 40, autocomplete: 'given-name', placeholder: L('Имя', 'Name'), oninput: e => { pick.name = e.target.value; ready(); } });
    const text = () => encodeURIComponent(message()), urls = [() => `https://t.me/+${d.phone}?text=${text()}`, () => `https://wa.me/${d.phone}?text=${text()}`, () => `sms:+${d.phone}?&body=${text()}`], links = ['Telegram', 'WhatsApp', 'SMS'].map((n, i) => $('a', { className: 'btn' + (i ? '' : ' main'), rel: 'noopener' }, n));
    const copy = $('button', { type: 'button', className: 'btn', onclick: async () => { try { if (navigator.share) await navigator.share({ text: message() }); else { await navigator.clipboard.writeText(message()); copy.textContent = L('Скопировано', 'Copied'); } } catch { /* closed */ } } }, navigator.share ? L('Другое', 'Other') : L('Скопировать', 'Copy'));
    const ready = () => { const ok = pick.name.trim().length > 1; links.forEach((a, i) => { if (ok) a.href = urls[i](); else a.removeAttribute('href'); a.setAttribute('aria-disabled', String(!ok)); }); copy.disabled = !ok; say.textContent = ok ? message() : L('Напишите имя, и кнопки станут активными.', 'Enter your name to continue.'); }, say = $('p', { className: 'say', id: 'say' });
    out.push($('section', { id: 'send' }, $('div', { className: 'sum' }, $('b', {}, `${fmt(pick.date, { weekday: 'long', day: 'numeric', month: 'long' })}, ${hm(pick.start)}`), $('span', {}, `${s.name} · ${money(s.price)}`)), $('label', { htmlFor: 'name' }, L('Как вас зовут?', 'What is your name?')), name, say, $('div', { className: 'go' }, ...links, copy), $('p', { className: 'note' }, L('Запись станет точной, когда мастер ответит.', 'The booking is final when you get a reply.')))); ready();
  }
  out.push($('footer', {}, $('p', {}, L(`Свободное время на ${fmt(d.made, { day: 'numeric', month: 'long' })}, ${hm(d.madeAt)}.`, `Free times as of ${fmt(d.made, { day: 'numeric', month: 'long' })}, ${hm(d.madeAt)}.`)), $('a', { href: '../Publishing/Website/' }, L('Сделано в «Окошке». Хотите так же?', 'Made with Okoshko. Want one too?'))));
  const y = scrollY, had = document.activeElement?.id === 'name'; root.replaceChildren(...out); scrollTo(0, y); if (had) document.getElementById('name')?.focus();
}
if (!d || !/^\d{10,15}$/.test(d.phone)) root.replaceChildren($('header', {}, $('h1', {}, L('Ссылка не открылась', 'This link did not open')), $('p', {}, L('Похоже, она скопировалась не целиком. Попросите мастера прислать её ещё раз.', 'It may have been cut off. Ask for the link again.'))));
else { document.title = d.name || L('Запись', 'Booking'); draw(); }
addEventListener('hashchange', () => location.reload());
