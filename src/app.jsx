import './old-phones.js';
import { render } from 'preact';
import { useState, useEffect, useRef, useMemo } from 'preact/hooks';
import icons from 'icons';
import './app.css';
import * as C from './core.js';
import { checkKey } from './license.js';
import { S, load, update, setSettings, useStore, onSaveFail, save } from './store.js';
import * as N from './native.js';
import { drawCard, toBlob, STYLES } from './card.js';
import { L, lang, money, dayMonth, shortDate, wd, longDay, monthName, visitsN, daysN, dur, date as fmt, TRADES, TEMPLATES, template, N as num } from './text.js';

const CONF = __CONF__, PLAY = __PLAY__;
const today = () => C.iso(new Date());

// ---------- navigation: one tab plus a stack of sheets, so the phone's Back button closes the top one ----------
let nav = { tab: 'day', day: today(), stack: [] }, navSubs = new Set(), toastTimer;
const go = p => { nav = { ...nav, ...p }; navSubs.forEach(f => f({})); };
const open = (name, props = {}) => go({ stack: [...nav.stack, { name, props, id: C.uid() }] });
const close = () => go({ stack: nav.stack.slice(0, -1) });
const closeAll = () => go({ stack: [] });
const toast = (text, undo) => { clearTimeout(toastTimer); go({ toast: { text, undo } }); toastTimer = setTimeout(() => go({ toast: null }), undo ? 6000 : 3200); };
const useNav = () => { const [, f] = useState({}); useEffect(() => { navSubs.add(f); return () => navSubs.delete(f); }, []); return nav; };

// ---------- premium ----------
let keyInfo = null;
const readKey = async () => { keyInfo = S.premium.key ? await checkKey(S.premium.key, CONF.keyPrefix, CONF.keyPublic) : null; go({}); };
const premium = () => C.premiumState(S.premium, keyInfo);
const isOn = () => !PLAY && premium().on;
const needPremium = (why, act) => () => { if (isOn()) act(); else open('Premium', { why }); };

// ---------- small parts ----------
const I = ({ i, s = 22 }) => <svg class="i" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icons[i] }} />;
const Btn = ({ kind = '', i, children, ...p }) => <button type="button" class={'btn ' + kind} {...p}>{i && <I i={i} s={20} />}{children && <span>{children}</span>}</button>;
const IconBtn = ({ i, label, ...p }) => <button type="button" class="ib" aria-label={label} title={label} {...p}><I i={i} /></button>;
const Field = ({ label, hint, children }) => <label class="field"><span class="fl">{label}</span>{children}{hint && <small>{hint}</small>}</label>;
const Chips = ({ list, value, onPick, label }) => <div class="chips" role="group" aria-label={label}>{list.map(([v, t]) => <button type="button" key={String(v)} class={'chip' + (value === v ? ' on' : '')} aria-pressed={value === v} onClick={() => onPick(v)}>{t}</button>)}</div>;
const Row = ({ i, title, sub, right, onClick, danger }) => <button type="button" class={'row' + (danger ? ' danger' : '')} onClick={onClick}>{i && <span class="ri"><I i={i} /></span>}<span class="rt"><b>{title}</b>{sub && <small>{sub}</small>}</span>{right ?? <span class="rc"><I i="chevron-right" s={18} /></span>}</button>;
const Switch = ({ on, onChange, title, sub }) => <button type="button" class="row" role="switch" aria-checked={on} onClick={() => onChange(!on)}><span class="rt"><b>{title}</b>{sub && <small>{sub}</small>}</span><span class={'sw' + (on ? ' on' : '')} /></button>;
const Empty = ({ title, text, children }) => <div class="empty"><Window /><h3>{title}</h3><p>{text}</p>{children}</div>;
const Window = ({ lit = 1 }) => <svg class="window" viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="10" class="wf" />{[[10, 10], [34, 10], [10, 34], [34, 34]].map(([x, y], i) => <rect key={i} x={x} y={y} width="20" height="20" rx="4" class={i === lit ? 'wl' : 'wk'} />)}</svg>;
const colorOf = v => { const s = S.services.find(x => x.id === v.items?.[0]?.id); return s?.color ?? 0; };
const nameOf = v => v.kind === 'block' ? (v.note || L('Перерыв', 'Break')) : S.clients.find(c => c.id === v.clientId)?.name || L('Без имени', 'No name');
const serviceOf = v => (v.items || []).map(i => i.name).join(', ');
const statusName = s => ({ planned: L('Запланирована', 'Planned'), done: L('Состоялась', 'Done'), noshow: L('Не пришёл клиент', 'No-show'), canceled: L('Отменена', 'Cancelled') })[s];

function Sheet({ title, children, foot, full }) {
  const ref = useRef();
  useEffect(() => { const was = document.activeElement; ref.current?.focus(); return () => was?.focus?.(); }, []);
  return <div class="shade" onClick={e => e.target === e.currentTarget && close()}><section class={'sheet' + (full ? ' full' : '')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
    <header class="sh"><h2>{title}</h2><IconBtn i="x" label={L('Закрыть', 'Close')} onClick={close} /></header>
    <div class="sb">{children}</div>{foot && <footer class="sf">{foot}</footer>}
  </section></div>;
}

// ---------- messages to clients ----------
function messageFor(kind, client, visit) {
  const place = S.settings.place ? L('Адрес: ', 'Address: ') + S.settings.place + '.' : '';
  const free = () => { const out = []; for (let i = 0; i < 14 && out.length < 3; i++) { const d = C.addDays(today(), i), t = C.windowsFor(S, d, 60); if (t.length) out.push(`${shortDate(d)} ${L('в', 'at')} ${t.slice(0, 2).map(C.hm).join(', ')}`); } return out.join('; ') || L('скоро открою новые даты', 'new dates soon'); };
  return C.fill(template(kind), { name: client.name, place, ...(kind === 'invite' ? { free: free() } : {}), ...(visit ? { date: dayMonth(visit.date), time: C.hm(visit.start), service: serviceOf(visit) || L('визит', 'visit'), price: money(visit.price) } : {}) });
}
function SendSheet({ kind, clientId, visitId, title }) {
  useStore();
  const client = S.clients.find(c => c.id === clientId), visit = S.visits.find(v => v.id === visitId);
  const [text, setText] = useState(() => client ? messageFor(kind, client, visit) : '');
  if (!client) return null;
  const phone = client.phone.replace('+', ''), t = encodeURIComponent(text);
  const sent = () => { if (kind === 'remind' && visit) update(s => ({ visits: s.visits.map(v => v.id === visitId ? { ...v, reminded: true } : v) })); if (kind === 'invite') update(s => ({ clients: s.clients.map(c => c.id === clientId ? { ...c, askedOn: today() } : c) })); close(); };
  const via = url => () => { N.openUrl(url); sent(); };
  return <Sheet title={title} foot={null}>
    <Field label={L('Текст сообщения', 'Message')}><textarea rows="5" value={text} onInput={e => setText(e.target.value)} /></Field>
    {!phone && <p class="note">{L('У клиента нет номера телефона. Отправьте текст через «Другое приложение».', 'This client has no phone number. Send the text with “Another app”.')}</p>}
    <div class="grid2">
      {phone && <Btn i="message-square" onClick={via(`sms:+${phone}?body=${t}`)}>SMS</Btn>}
      {phone && <Btn i="message-circle" onClick={via(`https://wa.me/${phone}?text=${t}`)}>WhatsApp</Btn>}
      {phone && <Btn i="send" onClick={via(`https://t.me/+${phone}?text=${t}`)}>Telegram</Btn>}
      <Btn i="share-2" onClick={async () => { const r = await N.shareText(text); if (r === 'copied') toast(L('Текст скопирован', 'Text copied')); if (r !== 'closed') sent(); }}>{L('Другое приложение', 'Another app')}</Btn>
    </div>
    <p class="note">{L('Откроется мессенджер с готовым текстом. Отправляете вы сами: приложение ничего не шлёт без вас.', 'Your messenger opens with the text ready. You press send: the app never sends anything by itself.')}</p>
  </Sheet>;
}

// ---------- day ----------
function DayTab() {
  useStore(); const { day } = useNav();
  const start = C.weekStart(day), list = C.visitsOn(S, day), hours = C.workHours(S, day), gaps = C.freeGaps(S, day);
  const tomorrow = C.addDays(today(), 1), toRemind = C.visitsOn(S, tomorrow).filter(v => v.kind !== 'block' && v.status === 'planned' && !v.reminded);
  const due = useMemo(() => C.dueClients(S), [S.visits, S.clients, day]);
  const visits = list.filter(v => v.kind !== 'block' && C.takesTime(v)), sum = visits.reduce((n, v) => n + (v.price || 0), 0);
  const touch = useRef(null);
  const swipe = { onTouchStart: e => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }, onTouchEnd: e => { if (!touch.current) return; const dx = e.changedTouches[0].clientX - touch.current[0], dy = e.changedTouches[0].clientY - touch.current[1]; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) go({ day: C.addDays(day, dx < 0 ? 1 : -1) }); touch.current = null; } };
  return <main {...swipe}>
    <header class="top"><div><h1>{longDay(day)}</h1><p>{dayMonth(day)}{visits.length ? ` · ${visitsN(visits.length)}${sum ? ' · ' + money(sum) : ''}` : ''}</p></div>
      {day !== today() && <Btn kind="quiet" onClick={() => go({ day: today() })}>{L('Сегодня', 'Today')}</Btn>}
      <label class="ib" title={L('Выбрать дату', 'Pick a date')}><I i="calendar-search" /><input type="date" class="cover" aria-label={L('Выбрать дату', 'Pick a date')} value={day} onChange={e => e.target.value && go({ day: e.target.value })} /></label></header>
    <div class="week"><IconBtn i="chevron-left" label={L('Прошлая неделя', 'Previous week')} onClick={() => go({ day: C.addDays(day, -7) })} />
      {[0, 1, 2, 3, 4, 5, 6].map(i => { const d = C.addDays(start, i), n = C.visitsOn(S, d).filter(v => v.kind !== 'block' && C.takesTime(v)).length, off = !C.workHours(S, d); return <button type="button" key={d} class={'wd' + (d === day ? ' on' : '') + (d === today() ? ' now' : '') + (off ? ' off' : '')} aria-pressed={d === day} aria-label={`${longDay(d)}, ${dayMonth(d)}, ${visitsN(n)}`} onClick={() => go({ day: d })}><small>{wd(d)}</small><b>{Number(d.slice(8))}</b><span class="dots">{Array.from({ length: Math.min(n, 4) }, (_, k) => <i key={k} />)}</span></button>; })}
      <IconBtn i="chevron-right" label={L('Следующая неделя', 'Next week')} onClick={() => go({ day: C.addDays(day, 7) })} /></div>
    {day === today() && toRemind.length > 0 && <button type="button" class="banner" onClick={() => open('RemindList')}><I i="bell-ring" /><span><b>{L(`Завтра ${visitsN(toRemind.length)}`, `${visitsN(toRemind.length)} tomorrow`)}</b><small>{L('Напомните клиентам, чтобы они не забыли', 'Remind your clients so they do not forget')}</small></span><I i="chevron-right" s={18} /></button>}
    {day === today() && !PLAY && due.length > 0 && <button type="button" class="banner soft" onClick={needPremium('due', () => open('DueList'))}><I i="user-round-check" /><span><b>{L(`Пора позвать: ${due.length}`, `Time to invite: ${due.length}`)}</b><small>{L('Эти клиенты давно не были', 'These clients have not been for a while')}</small></span><I i="chevron-right" s={18} /></button>}
    {!hours && !list.length ? <Empty title={L('Выходной', 'Day off')} text={L('В этот день вы не работаете. Клиента всё равно можно записать.', 'You are not working this day. You can still book a client.')}><Btn kind="main" i="plus" onClick={() => open('VisitEdit', { date: day, start: 600 })}>{L('Записать', 'Book')}</Btn>{S.settings.daysOff.includes(day) && <Btn onClick={() => setSettings({ daysOff: S.settings.daysOff.filter(x => x !== day) })}>{L('Сделать рабочим', 'Make it a working day')}</Btn>}</Empty>
      : <Timeline day={day} list={list} hours={hours} gaps={gaps} />}
    <button type="button" class="fab" aria-label={L('Новая запись', 'New visit')} onClick={() => open('VisitEdit', nextFree(day))}><I i="plus" s={26} /><span>{L('Записать', 'Book')}</span></button>
  </main>;
}
// When today is already full or over, a new visit starts on the next day with free time.
const nextFree = day => { if (day === today()) for (let i = 0; i < 14; i++) { const d = C.addDays(day, i), g = C.freeGaps(S, d)[0]; if (g) return { date: d, start: g[0] }; } return { date: day, start: C.freeGaps(S, day)[0]?.[0] ?? 600 }; };
const PX = 1.15;
function Timeline({ day, list, hours, gaps }) {
  const shown = list.filter(v => v.status !== 'canceled');
  const [, tick] = useState(0); useEffect(() => { const t = setInterval(() => tick(x => x + 1), 60000); return () => clearInterval(t); }, []);
  const from = Math.floor(Math.min(hours?.[0] ?? 1440, ...shown.map(v => v.start)) / 60) * 60, to = Math.ceil(Math.max(hours?.[1] ?? 0, ...shown.map(v => v.start + v.dur)) / 60) * 60;
  const y = m => (m - from) * PX, lines = []; for (let m = from; m <= to; m += 60) lines.push(m);
  // Visits that overlap are placed side by side.
  const lanes = []; const placed = shown.map(v => { let k = lanes.findIndex(end => end <= v.start); if (k < 0) k = lanes.push(0) - 1; lanes[k] = v.start + v.dur; return { v, k }; });
  const groups = placed.map(({ v, k }) => ({ v, k, n: 1 + Math.max(k, ...placed.filter(p => p.v.start < v.start + v.dur && v.start < p.v.start + p.v.dur).map(p => p.k)) }));
  const now = C.nowMin(), line = useRef();
  useEffect(() => { if (day === today() && now > from + 120) line.current?.scrollIntoView({ block: 'center' }); else document.querySelector('main')?.scrollTo?.(0, 0); }, [day]);
  return <div class="tl" style={{ height: y(to) + 24 }}>
    {lines.map(m => <div key={m} class="hr" style={{ top: y(m) }}><span>{C.hm(m)}</span></div>)}
    <div class="lane">
      {gaps.map(([a, b]) => <button type="button" key={'g' + a} class="gap" style={{ top: y(a) + 2, height: (b - a) * PX - 4 }} aria-label={L(`Свободно с ${C.hm(a)} до ${C.hm(b)}. Записать клиента`, `Free from ${C.hm(a)} to ${C.hm(b)}. Book a client`)} onClick={e => { const r = e.currentTarget.getBoundingClientRect(), st = S.settings.step, tapped = e.detail ? a + Math.floor((e.clientY - r.top) / PX / st) * st : a; open('VisitEdit', { date: day, start: Math.min(Math.max(a, tapped), Math.max(a, b - st)) }); }}>{b - a >= 25 && <span><I i="plus" s={16} />{L('Свободно', 'Free')} {C.hm(a)}–{C.hm(b)}</span>}</button>)}
      {groups.map(({ v, k, n }) => { const st = C.statusOf(v), h = Math.max(26, v.dur * PX - 3); return <button type="button" key={v.id} class={`visit c${colorOf(v)} ${v.kind === 'block' ? 'block' : st}${h < 48 ? ' thin' : ''}`} style={{ top: y(v.start) + 1.5, height: h, left: `${k / n * 100}%`, width: `calc(${100 / n}% - 3px)` }} onClick={() => open(v.kind === 'block' ? 'BlockEdit' : 'VisitView', { id: v.id })}>
        <b>{nameOf(v)}{v.reminded && st === 'planned' && <I i="check-check" s={15} />}</b><small>{C.hm(v.start)}–{C.hm(v.start + v.dur)}{serviceOf(v) && ' · ' + serviceOf(v)}</small>{h > 74 && v.price > 0 && <small class="vp">{money(v.price)}</small>}</button>; })}
      {day === today() && now >= from && now <= to && <div class="nowline" ref={line} style={{ top: y(now) }} />}
    </div></div>;
}
function RemindList() {
  useStore(); const d = C.addDays(today(), 1), list = C.visitsOn(S, d).filter(v => v.kind !== 'block' && v.status === 'planned');
  return <Sheet title={L('Напомнить на завтра', 'Remind about tomorrow')}>{list.map(v => <Row key={v.id} i={v.reminded ? 'check-check' : 'bell'} title={`${C.hm(v.start)} · ${nameOf(v)}`} sub={v.reminded ? L('Напоминание отправлено', 'Reminder sent') : serviceOf(v)} onClick={() => open('Send', { kind: 'remind', clientId: v.clientId, visitId: v.id, title: L('Напоминание', 'Reminder') })} />)}{!list.length && <p class="note">{L('На завтра записей нет.', 'No visits tomorrow.')}</p>}</Sheet>;
}
function DueList() {
  useStore(); const list = C.dueClients(S);
  return <Sheet title={L('Пора позвать', 'Time to invite')}><p class="note">{L('Обычный перерыв этих клиентов прошёл, а новой записи нет.', 'These clients are past their usual break and have no next visit.')}</p>{list.map(x => <Row key={x.client.id} i="user-round" title={x.client.name} sub={L(`Был визит ${daysN(x.passed)} назад, обычно раз в ${daysN(x.every)}`, `Last visit ${daysN(x.passed)} ago, usually every ${daysN(x.every)}`)} onClick={() => open('Send', { kind: 'invite', clientId: x.client.id, title: L('Приглашение', 'Invitation') })} />)}{!list.length && <p class="note">{L('Сейчас звать некого.', 'Nobody to invite right now.')}</p>}</Sheet>;
}

// ---------- visit ----------
function ClientPick({ value, onPick }) {
  const [q, setQ] = useState(''), [phone, setPhone] = useState(''), [adding, setAdding] = useState(false);
  const c = S.clients.find(x => x.id === value);
  if (c) return <div class="picked"><span class="ava">{c.name[0]}</span><span class="rt"><b>{c.name}</b><small>{C.showPhone(c.phone) || L('Без телефона', 'No phone')}</small></span><Btn kind="quiet" onClick={() => onPick(null)}>{L('Изменить', 'Change')}</Btn></div>;
  const found = C.findClients(S, q).slice(0, q ? 5 : 3);
  const add = () => { if (!C.canAddClient(S, isOn(), PLAY)) return open('Premium', { why: 'clients' }); const n = { id: C.uid(), name: q.trim(), phone: C.normalPhone(phone), note: '', since: today() }; update(s => ({ clients: [...s.clients, n] })); onPick(n.id); };
  return <div class="pick"><input type="text" value={q} placeholder={L('Имя или телефон', 'Name or phone')} aria-label={L('Клиент', 'Client')} onInput={e => { setQ(e.target.value); setAdding(false); }} />
    {!adding && found.map(x => <button type="button" class="opt" key={x.id} onClick={() => onPick(x.id)}><b>{x.name}</b><small>{C.showPhone(x.phone)}</small></button>)}
    {q.trim() && !adding && <button type="button" class="opt add" onClick={() => { const d = q.replace(/\D/g, ''); if (d.length > 6) { setPhone(q); setQ(''); } setAdding(true); }}><I i="user-plus" s={18} /><b>{L('Новый клиент', 'New client')}{/\d{6}/.test(q.replace(/\D/g, '')) ? '' : `: ${q.trim()}`}</b></button>}
    {adding && <div class="stack"><input type="tel" value={phone} placeholder={L('Телефон (можно позже)', 'Phone (can be added later)')} aria-label={L('Телефон', 'Phone')} onInput={e => setPhone(e.target.value)} /><Btn kind="main" disabled={!q.trim()} onClick={add}>{L('Добавить клиента', 'Add client')}</Btn></div>}</div>;
}
function VisitEdit({ id, date, start, clientId, serviceIds }) {
  useStore();
  const old = S.visits.find(v => v.id === id);
  const [v, set] = useState(() => old || { id: C.uid(), clientId: clientId || null, items: (serviceIds || []).map(s => S.services.find(x => x.id === s)).filter(Boolean).map(({ id, name, price, dur }) => ({ id, name, price, dur })), date: date || today(), start: start ?? 600, dur: 60, price: 0, note: '', status: 'planned', reminded: false });
  const [touched, setTouched] = useState({ dur: !!old, price: !!old }), [rep, setRep] = useState(0), [times, setTimes] = useState(4);
  const up = p => set(x => ({ ...x, ...p }));
  useEffect(() => { if (!v.items.length) return; up({ ...(touched.dur ? {} : { dur: v.items.reduce((n, i) => n + i.dur, 0) }), ...(touched.price ? {} : { price: v.items.reduce((n, i) => n + i.price, 0) }) }); }, [v.items]);
  const toggle = s => up({ items: v.items.some(i => i.id === s.id) ? v.items.filter(i => i.id !== s.id) : [...v.items, { id: s.id, name: s.name, price: s.price, dur: s.dur }] });
  const clash = C.overlaps(S, v), hours = C.workHours(S, v.date), outside = !hours || v.start < hours[0] || v.start + v.dur > hours[1];
  const sNoOwn = { ...S, visits: S.visits.filter(x => x.id !== v.id) }, starts = C.freeStarts(sNoOwn, v.date, v.dur);
  const done = () => {
    let extra = [], busy = [];
    if (!old && rep) ({ made: extra, busy } = C.repeatVisit(S, v, rep, times));
    const moved = old && (old.date !== v.date || old.start !== v.start);
    const saved = moved ? { ...v, reminded: false } : v;
    update(s => ({ visits: old ? s.visits.map(x => x.id === v.id ? saved : x) : [...s.visits, saved, ...extra] }));
    N.tick(); closeAll(); go({ tab: 'day', day: v.date });
    if (!S.settings.askedNotify) { setSettings({ askedNotify: true }); N.askNotify().then(refreshReminders); }
    toast(busy.length ? L(`Сохранено. Заняты или выходные: ${busy.map(shortDate).join(', ')}`, `Saved. Busy or days off: ${busy.map(shortDate).join(', ')}`) : extra.length ? L(`Создано записей: ${extra.length + 1}`, `Visits created: ${extra.length + 1}`) : L('Запись сохранена', 'Visit saved'));
  };
  return <Sheet full title={old ? L('Изменить запись', 'Edit visit') : L('Новая запись', 'New visit')} foot={<Btn kind="main wide" disabled={!v.clientId || !(v.dur > 0)} onClick={done}>{v.clientId ? L('Сохранить', 'Save') : L('Выберите клиента', 'Choose a client')}</Btn>}>
    <div class="fl">{L('Клиент', 'Client')}</div><ClientPick value={v.clientId} onPick={x => up({ clientId: x })} />
    <div class="fl">{L('Услуги', 'Services')}</div><div class="chips">{S.services.map(s => <button type="button" key={s.id} class={'chip' + (v.items.some(i => i.id === s.id) ? ' on' : '')} aria-pressed={v.items.some(i => i.id === s.id)} onClick={() => toggle(s)}>{s.name}</button>)}<button type="button" class="chip dash" onClick={() => open('ServiceEdit', {})}><I i="plus" s={16} />{L('Услуга', 'Service')}</button></div>
    <div class="grid2"><Field label={L('Дата', 'Date')}><input type="date" value={v.date} onChange={e => e.target.value && up({ date: e.target.value })} /></Field><Field label={L('Начало', 'Start')}><input type="time" value={C.hm(v.start)} onChange={e => e.target.value && up({ start: C.toMin(e.target.value) })} /></Field></div>
    {starts.length > 0 && <><div class="fl">{L('Свободное время', 'Free times')}</div><div class="chips scroll">{starts.map(t => <button type="button" key={t} class={'chip lit' + (t === v.start ? ' on' : '')} aria-pressed={t === v.start} onClick={() => up({ start: t })}>{C.hm(t)}</button>)}</div></>}
    {clash.length > 0 && <p class="warn"><I i="triangle-alert" s={18} />{L('Пересекается с записью: ', 'Overlaps with: ')}{clash.map(x => `${nameOf(x)}, ${C.hm(x.start)}`).join('; ')}</p>}
    {!clash.length && outside && <p class="note">{L('Это вне вашего рабочего времени.', 'This is outside your working hours.')}</p>}
    <div class="grid2"><Field label={L('Длительность, мин', 'Length, min')}><input type="number" inputMode="numeric" min="5" step="5" value={v.dur} onInput={e => { setTouched(t => ({ ...t, dur: true })); up({ dur: Math.min(1440, Math.max(0, +e.target.value || 0)) }); }} /></Field><Field label={L('Цена, ', 'Price, ') + S.settings.currency}><input type="number" inputMode="numeric" min="0" value={v.price} onInput={e => { setTouched(t => ({ ...t, price: true })); up({ price: Math.max(0, +e.target.value || 0) }); }} /></Field></div>
    <Field label={L('Заметка', 'Note')}><input type="text" value={v.note} maxLength="300" onInput={e => up({ note: e.target.value })} /></Field>
    {!old && !PLAY && <><div class="fl">{L('Повторять', 'Repeat')}{!isOn() && <em class="pro">Premium</em>}</div><Chips label={L('Повторять', 'Repeat')} value={rep} onPick={x => x && !isOn() ? open('Premium', { why: 'repeat' }) : setRep(x)} list={[[0, L('Нет', 'No')], [1, L('Каждую неделю', 'Weekly')], [2, L('Раз в 2 недели', 'Every 2 weeks')], [3, L('Раз в 3 недели', 'Every 3 weeks')], [4, L('Раз в 4 недели', 'Every 4 weeks')]]} />{rep > 0 && <Chips label={L('Сколько раз', 'How many times')} value={times} onPick={setTimes} list={[2, 4, 8, 12].map(n => [n, L(`ещё ${n}`, `${n} more`)])} />}</>}
    {!old && <Btn kind="quiet" i="coffee" onClick={() => { close(); open('BlockEdit', { date: v.date, start: v.start }); }}>{L('Занять время без клиента', 'Block this time without a client')}</Btn>}
  </Sheet>;
}
function BlockEdit({ id, date, start }) {
  const old = S.visits.find(v => v.id === id), [v, set] = useState(() => old || { id: C.uid(), kind: 'block', clientId: null, items: [], price: 0, status: 'planned', date, start, dur: 60, note: '' }), up = p => set(x => ({ ...x, ...p }));
  return <Sheet title={L('Занятое время', 'Blocked time')} foot={<>{old && <Btn kind="danger" onClick={() => { const b = S.visits; update(s => ({ visits: s.visits.filter(x => x.id !== id) })); closeAll(); toast(L('Время освобождено', 'Time is free again'), () => update(() => ({ visits: b }))); }}>{L('Освободить', 'Free up')}</Btn>}<Btn kind="main" disabled={!(v.dur > 0)} onClick={() => { update(s => ({ visits: old ? s.visits.map(x => x.id === id ? v : x) : [...s.visits, v] })); closeAll(); go({ day: v.date }); }}>{L('Сохранить', 'Save')}</Btn></>}>
    <Field label={L('Причина', 'Reason')}><input type="text" value={v.note} placeholder={L('Обед, врач, закупка', 'Lunch, doctor, shopping')} onInput={e => up({ note: e.target.value })} /></Field>
    <div class="grid2"><Field label={L('Начало', 'Start')}><input type="time" value={C.hm(v.start)} onChange={e => e.target.value && up({ start: C.toMin(e.target.value) })} /></Field><Field label={L('Конец', 'End')}><input type="time" value={C.hm(Math.min(1439, v.start + v.dur))} onChange={e => e.target.value && up({ dur: Math.max(5, C.toMin(e.target.value) - v.start) })} /></Field></div>
    {!old && <Btn kind="quiet" i="calendar-off" onClick={() => { setSettings({ daysOff: [...new Set([...S.settings.daysOff, v.date])] }); closeAll(); go({ day: v.date }); toast(L('День отмечен выходным. Записи остались на месте', 'Marked as a day off. Existing visits are kept')); }}>{L('Сделать весь день выходным', 'Take the whole day off')}</Btn>}
  </Sheet>;
}
function VisitView({ id }) {
  useStore(); const v = S.visits.find(x => x.id === id); if (!v) return null;
  const c = S.clients.find(x => x.id === v.clientId), st = C.statusOf(v);
  const mark = status => { const before = S.visits; update(s => ({ visits: s.visits.map(x => x.id === id ? { ...x, status } : x) })); N.tick(); close(); toast(statusName(status), () => update(() => ({ visits: before }))); };
  return <Sheet title={nameOf(v)} foot={<><Btn i="pencil" onClick={() => open('VisitEdit', { id })}>{L('Изменить', 'Edit')}</Btn>{st === 'planned' ? <Btn kind="main" i="bell" onClick={() => open('Send', { kind: 'remind', clientId: v.clientId, visitId: id, title: L('Напоминание', 'Reminder') })}>{L('Напомнить', 'Remind')}</Btn> : <Btn kind="main" i="repeat" onClick={() => open('VisitEdit', { clientId: v.clientId, serviceIds: v.items.map(i => i.id), date: v.date > today() ? v.date : today(), start: v.start })}>{L('Записать снова', 'Book again')}</Btn>}</>}>
    <div class="facts"><p class="big">{longDay(v.date)}, {dayMonth(v.date)}<br />{C.hm(v.start)}–{C.hm(v.start + v.dur)}</p><p>{serviceOf(v) || L('Услуга не указана', 'No service')} · {dur(v.dur)}</p><p>{money(v.price)} · <span class={'st ' + st}>{statusName(st)}</span></p>{v.note && <p class="quote">{v.note}</p>}</div>
    {c?.phone && <div class="grid2"><Btn i="phone" onClick={() => N.openUrl('tel:' + c.phone)}>{L('Позвонить', 'Call')}</Btn><Btn i="message-circle" onClick={() => open('Send', { kind: 'confirm', clientId: c.id, visitId: id, title: L('Сообщение клиенту', 'Message to client') })}>{L('Написать', 'Message')}</Btn></div>}
    <div class="list">{c && <Row i="user-round" title={L('Карточка клиента', 'Client card')} onClick={() => open('ClientView', { id: c.id })} />}
      {st !== 'planned' && st !== 'done' && <Row i="undo-2" title={L('Вернуть запись', 'Restore visit')} onClick={() => mark('planned')} right={<i />} />}
      {st !== 'noshow' && v.date <= today() && <Row i="user-round-x" title={L('Клиент не пришёл', 'Client did not come')} onClick={() => mark('noshow')} right={<i />} />}
      {st !== 'canceled' && <Row danger i="calendar-x" title={L('Отменить запись', 'Cancel visit')} onClick={() => mark('canceled')} right={<i />} />}</div>
    {st === 'done' && v.status === 'planned' && <p class="note">{L('Прошедшая запись считается состоявшейся. Если клиент не пришёл, отметьте это.', 'A past visit counts as done. If the client did not come, mark it.')}</p>}
  </Sheet>;
}

// ---------- clients ----------
function ClientsTab() {
  useStore(); const [q, setQ] = useState(''), list = C.findClients(S, q);
  const add = () => C.canAddClient(S, isOn(), PLAY) ? open('ClientEdit', {}) : open('Premium', { why: 'clients' });
  return <main><header class="top"><div><h1>{L('Клиенты', 'Clients')}</h1><p>{!isOn() && !PLAY ? L(`${S.clients.length} из ${C.FREE_CLIENTS} бесплатно`, `${S.clients.length} of ${C.FREE_CLIENTS} free`) : S.clients.length}</p></div><IconBtn i="user-plus" label={L('Новый клиент', 'New client')} onClick={add} /></header>
    {S.clients.length > 0 && <div class="search"><I i="search" s={20} /><input type="search" value={q} placeholder={L('Имя или телефон', 'Name or phone')} aria-label={L('Поиск', 'Search')} onInput={e => setQ(e.target.value)} /></div>}
    {!S.clients.length ? <Empty title={L('Пока никого', 'Nobody yet')} text={L('Клиент появится здесь после первой записи. Можно добавить и заранее.', 'A client appears here after the first booking. You can also add one now.')}><Btn kind="main" i="user-plus" onClick={add}>{L('Добавить клиента', 'Add client')}</Btn></Empty>
      : <div class="list">{list.map(c => { const i = C.clientInfo(S, c.id); return <button type="button" class="row" key={c.id} onClick={() => open('ClientView', { id: c.id })}><span class="ava">{c.name[0]}</span><span class="rt"><b>{c.name}</b><small>{i.next ? L('Запись: ', 'Next: ') + `${shortDate(i.next.date)}, ${C.hm(i.next.start)}` : i.last ? L('Был визит ', 'Last visit ') + shortDate(i.last.date) : L('Визитов ещё не было', 'No visits yet')}</small></span><span class="rc">{i.done.length > 0 && num(i.done.length, ['визит', 'визита', 'визитов'], ['visit', 'visits'])}</span></button>; })}{!list.length && <p class="note pad">{L('Никого не нашлось.', 'Nobody found.')}</p>}</div>}
  </main>;
}
function ClientView({ id }) {
  useStore(); const c = S.clients.find(x => x.id === id); if (!c) return null; const i = C.clientInfo(S, id);
  return <Sheet full title={c.name} foot={<><Btn i="pencil" onClick={() => open('ClientEdit', { id })}>{L('Изменить', 'Edit')}</Btn><Btn kind="main" i="plus" onClick={() => open('VisitEdit', { clientId: id, ...nextFree(today()), serviceIds: i.last?.items.map(x => x.id) })}>{L('Записать', 'Book')}</Btn></>}>
    {c.phone && <><p class="big">{C.showPhone(c.phone)}</p><div class="grid2"><Btn i="phone" onClick={() => N.openUrl('tel:' + c.phone)}>{L('Позвонить', 'Call')}</Btn><Btn i="message-circle" onClick={() => open('Send', { kind: 'invite', clientId: id, title: L('Приглашение', 'Invitation') })}>{L('Пригласить', 'Invite')}</Btn></div></>}
    {c.note && <p class="quote">{c.note}</p>}
    <div class="stats"><div><b>{i.done.length}</b><small>{L('визитов', 'visits')}</small></div><div><b>{money(i.spent)}</b><small>{L('всего', 'in total')}</small></div><div><b>{i.noshows}</b><small>{L('не пришёл', 'no-shows')}</small></div></div>
    <h3 class="h">{L('История', 'History')}</h3><div class="list">{[...i.all].reverse().map(v => <Row key={v.id} title={`${shortDate(v.date)}${v.date.slice(0, 4) !== today().slice(0, 4) ? ' ' + v.date.slice(0, 4) : ''}, ${C.hm(v.start)}`} sub={[serviceOf(v), statusName(C.statusOf(v))].filter(Boolean).join(' · ')} right={<span class="rc">{money(v.price)}</span>} onClick={() => open('VisitView', { id: v.id })} />)}{!i.all.length && <p class="note">{L('Записей ещё не было.', 'No visits yet.')}</p>}</div>
  </Sheet>;
}
function ClientEdit({ id }) {
  const old = S.clients.find(c => c.id === id), [c, set] = useState(() => old || { id: C.uid(), name: '', phone: '', note: '', since: today() }), up = p => set(x => ({ ...x, ...p })), [sure, setSure] = useState(false);
  const twin = C.normalPhone(c.phone) && S.clients.find(x => x.id !== c.id && x.phone === C.normalPhone(c.phone));
  const saveIt = () => { const n = { ...c, name: c.name.trim(), phone: C.normalPhone(c.phone) }; update(s => ({ clients: old ? s.clients.map(x => x.id === n.id ? n : x) : [...s.clients, n] })); close(); toast(L('Клиент сохранён', 'Client saved')); };
  return <Sheet title={old ? L('Изменить клиента', 'Edit client') : L('Новый клиент', 'New client')} foot={<Btn kind="main wide" disabled={!c.name.trim()} onClick={saveIt}>{L('Сохранить', 'Save')}</Btn>}>
    <Field label={L('Имя', 'Name')}><input type="text" value={c.name} maxLength="80" autoComplete="off" onInput={e => up({ name: e.target.value })} /></Field>
    <Field label={L('Телефон', 'Phone')}><input type="tel" value={c.phone} autoComplete="off" onInput={e => up({ phone: e.target.value })} /></Field>
    {twin && <p class="warn"><I i="triangle-alert" s={18} />{L('Такой номер уже есть: ', 'This number is already used by ')}{twin.name}</p>}
    <Field label={L('Заметка', 'Note')} hint={L('Например, любимый цвет, номер машины или форма бороды.', 'For example, a favourite colour, car number or beard shape.')}><textarea rows="3" value={c.note} maxLength="1000" onInput={e => up({ note: e.target.value })} /></Field>
    <Field label={L('Обычно приходит раз в … дней', 'Usually comes every … days')} hint={L('Оставьте пустым, и приложение посчитает само.', 'Leave empty and the app will work it out.')}><input type="number" inputMode="numeric" min="1" max="365" value={c.every || ''} onInput={e => up({ every: +e.target.value || undefined })} /></Field>
    {old && (sure ? <div class="ask"><p>{L('Удалить клиента и все его записи? Доход за эти визиты тоже исчезнет.', 'Delete this client and all their visits? The income from these visits goes too.')}</p><div class="grid2"><Btn onClick={() => setSure(false)}>{L('Оставить', 'Keep')}</Btn><Btn kind="danger" onClick={() => { const b = { clients: S.clients, visits: S.visits }; update(s => ({ clients: s.clients.filter(x => x.id !== id), visits: s.visits.filter(v => v.clientId !== id) })); closeAll(); toast(L('Клиент удалён', 'Client deleted'), () => update(() => b)); }}>{L('Удалить', 'Delete')}</Btn></div></div> : <Btn kind="quiet danger" i="trash-2" onClick={() => setSure(true)}>{L('Удалить клиента', 'Delete client')}</Btn>)}
  </Sheet>;
}

// ---------- free windows picture ----------
function WindowsTab() {
  useStore(); const st = S.settings, card = st.card, on = isOn(), setCard = p => setSettings({ card: { ...st.card, ...p } });
  const [len, setLen] = useState(() => S.services[0]?.dur || 60), [hidden, setHidden] = useState({}), [src, setSrc] = useState(''), cv = useRef();
  const lens = [...new Set([30, 60, 90, 120, ...S.services.map(s => s.dur)])].filter(x => x <= 240).sort((a, b) => a - b);
  const days = []; for (let i = 0; i < card.days; i++) { const d = C.addDays(today(), i), all = C.windowsFor(S, d, len); if (all.length) days.push({ d, day: wd(d), date: dayMonth(d), all, times: all.filter(t => !hidden[d + t]).map(C.hm) }); }
  const shown = days.filter(x => x.times.length), style = on || card.style === 'day' ? card.style : 'day', story = on && card.story;
  const title = card.title || L('Свободные окошки', 'Free this week');
  const sig = JSON.stringify([shown, style, story, title, st.name, st.place, on, lang()]);
  useEffect(() => { let live = true; drawCard({ style, story, title, name: st.name, place: st.place, days: shown, mark: on ? '' : L('Сделано в приложении «Окошко»', 'Made with Okoshko'), empty: L('Свободного времени пока нет', 'No free times yet') }).then(x => { if (live) { cv.current = x; setSrc(x.toDataURL('image/png')); } }); return () => { live = false; }; }, [sig]);
  const text = [title + ':', ...shown.map(x => `${x.day}, ${x.date}: ${x.times.join(', ')}`)].join('\n');
  const send = async () => { try { const r = await N.shareFile('okoshko.png', await toBlob(cv.current)); if (r === 'saved') toast(L('Картинка сохранена', 'Picture saved')); } catch { toast(L('Не получилось поделиться картинкой', 'Could not share the picture')); } };
  return <main><header class="top"><div><h1>{L('Окошки', 'Free times')}</h1><p>{L('Картинка со свободным временем для сторис и чатов', 'A picture of your free times for stories and chats')}</p></div></header>
    <div class={'preview' + (story ? ' story' : '')}>{src && <img src={src} alt={text} />}</div>
    <div class="grid2 pad"><Btn kind="main" i="share-2" disabled={!shown.length} onClick={send}>{L('Поделиться', 'Share')}</Btn><Btn i="copy" disabled={!shown.length} onClick={async () => { if (await N.copyText(text)) toast(L('Список скопирован', 'List copied')); else N.shareText(text); }}>{L('Текстом', 'As text')}</Btn></div>
    <section class="pad"><div class="fl">{L('На сколько дней вперёд', 'How many days ahead')}</div><Chips label={L('Дни', 'Days')} value={card.days} onPick={d => setCard({ days: d })} list={[1, 3, 5, 7].map(n => [n, n === 1 ? L('Сегодня', 'Today') : daysN(n)])} />
      <div class="fl">{L('Длительность окошка', 'Length of one slot')}</div><Chips label={L('Длительность', 'Length')} value={len} onPick={setLen} list={lens.map(n => [n, dur(n)])} />
      <div class="fl">{L('Стиль', 'Style')}</div><div class="styles">{Object.entries(STYLES).map(([k, c]) => <button type="button" key={k} class={style === k ? 'on' : ''} aria-pressed={style === k} aria-label={k} style={{ background: c.bg }} onClick={() => k === 'day' || on ? setCard({ style: k }) : PLAY ? null : open('Premium', { why: 'card' })} hidden={PLAY && k !== 'day'}><i style={{ background: c.pane }} /><i style={{ background: c.pane }} />{!on && !PLAY && k !== 'day' && <I i="lock" s={14} />}</button>)}</div>
      {!PLAY && <Switch on={!!story} title={L('Формат сторис', 'Story format')} sub={L('Высокая картинка 9:16', 'A tall 9:16 picture')} onChange={x => on ? setCard({ story: x }) : open('Premium', { why: 'card' })} />}
      <Field label={L('Заголовок', 'Heading')}><input type="text" maxLength="40" value={card.title} placeholder={L('Свободные окошки', 'Free this week')} onInput={e => setCard({ title: e.target.value })} /></Field>
      {days.length > 0 && <div class="fl">{L('Какое время показать', 'Which times to show')}</div>}{days.map(x => <div class="dayrow" key={x.d}><b>{x.day} <small>{shortDate(x.d)}</small></b><div class="chips">{x.all.map(t => <button type="button" key={t} class={'chip lit' + (hidden[x.d + t] ? '' : ' on')} aria-pressed={!hidden[x.d + t]} onClick={() => setHidden(h => ({ ...h, [x.d + t]: !h[x.d + t] }))}>{C.hm(t)}</button>)}</div></div>)}</section>
  </main>;
}

// ---------- money ----------
function MoneyTab() {
  useStore(); const [m, setM] = useState(today().slice(0, 7)), on = isOn(), now = today().slice(0, 7);
  const r = C.monthStats(S, m), prev = C.monthStats(S, C.shiftMonth(m, -1)), last = +C.addDays(C.shiftMonth(m, 1) + '-01', -1).slice(8), max = Math.max(1, ...Object.values(r.days));
  const move = n => { const x = C.shiftMonth(m, n); if (x !== now && !on) return PLAY ? null : open('Premium', { why: 'money' }); setM(x); };
  const csv = async () => { try { const t = C.visitsCsv(S, [L('Дата', 'Date'), L('Время', 'Time'), L('Минут', 'Minutes'), L('Клиент', 'Client'), L('Телефон', 'Phone'), L('Услуги', 'Services'), L('Цена', 'Price'), L('Статус', 'Status'), L('Заметка', 'Note')], Object.fromEntries(['planned', 'done', 'noshow', 'canceled'].map(k => [k, statusName(k)]))); await N.shareFile(`okoshko-${today()}.csv`, new Blob([t], { type: 'text/csv' })); } catch { toast(L('Не получилось сохранить файл', 'Could not save the file')); } };
  const Bars = ({ list }) => list.map(x => <div class="bar" key={x.name}><span>{x.name || L('Без услуги', 'No service')}{x.count ? <small> · {x.count}</small> : ''}</span><b>{money(x.sum)}</b><i style={{ width: `${Math.max(2, x.sum / Math.max(1, list[0].sum) * 100)}%` }} /></div>);
  return <main><header class="top"><div><h1>{L('Доход', 'Income')}</h1><p>{monthName(m)}</p></div>{!PLAY && <><IconBtn i="chevron-left" label={L('Прошлый месяц', 'Previous month')} onClick={() => move(-1)} /><IconBtn i="chevron-right" label={L('Следующий месяц', 'Next month')} onClick={() => move(1)} /></>}</header>
    <div class="hero"><small>{L('Заработано', 'Earned')}</small><strong>{money(r.earned)}</strong><p>{r.expected ? L('Ещё ожидается ', 'Still expected ') + money(r.expected) : L('Новых записей в этом месяце нет', 'No more visits booked this month')}</p>
      <div class="month" role="img" aria-label={L('Доход по дням', 'Income by day')}>{Array.from({ length: last }, (_, i) => { const v = r.days[`${m}-${C.pad(i + 1)}`] || 0; return <i key={i} class={v ? 'on' : ''} style={{ height: `${v ? 12 + v / max * 88 : 5}%` }} />; })}</div><div class="axis"><span>1</span><span>{Math.ceil(last / 2)}</span><span>{last}</span></div></div>
    <div class="stats pad"><div><b>{r.visits}</b><small>{L('визитов', 'visits')}</small></div><div><b>{money(r.average)}</b><small>{L('средний чек', 'average')}</small></div><div><b>{r.noshows}</b><small>{L('не пришли', 'no-shows')}</small></div></div>
    {!PLAY && (on ? <section class="pad">{prev.earned > 0 && <p class="note">{L(`За ${monthName(C.shiftMonth(m, -1)).toLowerCase()}: `, `${monthName(C.shiftMonth(m, -1))}: `)}{money(prev.earned)}</p>}{r.services.length > 0 && <><h3 class="h">{L('По услугам', 'By service')}</h3><Bars list={r.services} /></>}{r.clients.length > 0 && <><h3 class="h">{L('Лучшие клиенты', 'Top clients')}</h3><Bars list={r.clients.map(x => ({ name: S.clients.find(c => c.id === x.id)?.name || '—', sum: x.sum }))} /></>}<Btn i="file-spreadsheet" onClick={csv}>{L('Выгрузить в Excel (CSV)', 'Export to Excel (CSV)')}</Btn></section>
      : <button type="button" class="banner soft" onClick={() => open('Premium', { why: 'money' })}><I i="chart-column" /><span><b>{L('Подробная статистика', 'Detailed statistics')}</b><small>{L('Доход по услугам, прошлые месяцы и выгрузка в Excel', 'Income by service, past months and Excel export')}</small></span><I i="lock" s={18} /></button>)}
  </main>;
}

// ---------- more ----------
function MoreTab() {
  useStore(); const p = premium(), st = S.settings;
  return <main><header class="top"><div><h1>{L('Ещё', 'More')}</h1></div></header>
    {!PLAY && <button type="button" class="prem" onClick={() => open('Premium', {})}><Window lit={p.on ? 1 : -1} /><span><b>Окошко Premium</b><small>{p.on ? p.by === 'trial' ? L(`Пробный период: осталось ${daysN(p.left)}`, `Trial: ${daysN(p.left)} left`) : p.forever ? L('Включён навсегда', 'On forever') : L(`Включён до ${dayMonth(p.until)} ${p.until.slice(0, 4)}`, `On until ${dayMonth(p.until)} ${p.until.slice(0, 4)}`) : L('Клиенты без ограничений, стили и статистика', 'Unlimited clients, styles and statistics')}</small></span><I i="chevron-right" s={18} /></button>}
    <div class="list"><Row i="list" title={L('Услуги и цены', 'Services and prices')} sub={num(S.services.length, ['услуга', 'услуги', 'услуг'], ['service', 'services'])} onClick={() => open('Services')} /><Row i="clock" title={L('Рабочее время', 'Working hours')} onClick={() => open('Hours')} /><Row i="bell" title={L('Напоминания мне', 'Reminders for me')} onClick={() => open('Notify')} /><Row i="message-square-text" title={L('Тексты сообщений', 'Message texts')} onClick={() => open('Texts')} /><Row i="store" title={L('О вас', 'About you')} sub={st.name || L('Имя и адрес для сообщений', 'Name and address for messages')} onClick={() => open('Me')} /></div>
    <div class="list"><Row i="archive" title={L('Резервная копия', 'Backup')} sub={st.lastBackup ? L('Последняя: ', 'Last: ') + dayMonth(st.lastBackup) : L('Ещё не делали', 'Not made yet')} onClick={() => open('Backup')} /><Row i="palette" title={L('Язык и вид', 'Language and look')} onClick={() => open('Look')} /><Row i="shield-check" title={L('Конфиденциальность', 'Privacy')} onClick={() => open('Privacy')} /></div>
    <p class="ver">Окошко {CONF.version}{CONF.supportEmail && <> · <a href={'mailto:' + CONF.supportEmail}>{CONF.supportEmail}</a></>}</p>
  </main>;
}
function Services() { useStore(); return <Sheet full title={L('Услуги и цены', 'Services and prices')} foot={<Btn kind="main wide" i="plus" onClick={() => open('ServiceEdit', {})}>{L('Добавить услугу', 'Add service')}</Btn>}><div class="list">{S.services.map(s => <button type="button" class="row" key={s.id} onClick={() => open('ServiceEdit', { id: s.id })}><span class={'dot c' + (s.color ?? 0)} /><span class="rt"><b>{s.name}</b><small>{dur(s.dur)}</small></span><span class="rc">{money(s.price)}</span></button>)}</div>{!S.services.length && <p class="note">{L('Добавьте первую услугу.', 'Add your first service.')}</p>}</Sheet>; }
function ServiceEdit({ id }) {
  const old = S.services.find(s => s.id === id), [s, set] = useState(() => old || { id: C.uid(), name: '', dur: 60, price: 0, color: S.services.length % 6 }), up = p => set(x => ({ ...x, ...p }));
  return <Sheet title={old ? L('Услуга', 'Service') : L('Новая услуга', 'New service')} foot={<>{old && <Btn kind="danger" onClick={() => { const b = S.services; update(x => ({ services: x.services.filter(y => y.id !== id) })); close(); toast(L('Услуга удалена. Старые записи не изменились', 'Service deleted. Old visits are unchanged'), () => update(() => ({ services: b }))); }}>{L('Удалить', 'Delete')}</Btn>}<Btn kind="main" disabled={!s.name.trim() || !(s.dur > 0)} onClick={() => { const n = { ...s, name: s.name.trim() }; update(x => ({ services: old ? x.services.map(y => y.id === id ? n : y) : [...x.services, n] })); close(); }}>{L('Сохранить', 'Save')}</Btn></>}>
    <Field label={L('Название', 'Name')}><input type="text" maxLength="60" value={s.name} onInput={e => up({ name: e.target.value })} /></Field>
    <div class="grid2"><Field label={L('Длительность, мин', 'Length, min')}><input type="number" inputMode="numeric" min="5" step="5" value={s.dur || ''} onInput={e => up({ dur: Math.min(1440, +e.target.value || 0) })} /></Field><Field label={L('Цена, ', 'Price, ') + S.settings.currency}><input type="number" inputMode="numeric" min="0" value={s.price} onInput={e => up({ price: Math.max(0, +e.target.value || 0) })} /></Field></div>
    <div class="fl">{L('Цвет в календаре', 'Colour in the calendar')}</div><div class="colors">{[0, 1, 2, 3, 4, 5].map(c => <button type="button" key={c} class={`dot c${c}${s.color === c ? ' on' : ''}`} aria-label={L('Цвет ', 'Colour ') + (c + 1)} aria-pressed={s.color === c} onClick={() => up({ color: c })} />)}</div>
  </Sheet>;
}
function HoursForm() {
  const h = S.settings.hours, set = (d, v) => setSettings({ hours: { ...h, [d]: v } }), base = C.weekStart(today());
  return <div class="hours">{[1, 2, 3, 4, 5, 6, 0].map((d, i) => <div key={d} class="hrow"><button type="button" class={'chip' + (h[d] ? ' on' : '')} aria-pressed={!!h[d]} onClick={() => set(d, h[d] ? null : [600, 1200])}>{wd(C.addDays(base, i))}</button>{h[d] ? <><input type="time" aria-label={L('Начало', 'Start')} value={C.hm(h[d][0])} onChange={e => { const v = C.toMin(e.target.value || '10:00'); set(d, [v, Math.max(v + 30, h[d][1])]); }} /><span>–</span><input type="time" aria-label={L('Конец', 'End')} value={C.hm(Math.min(1439, h[d][1]))} onChange={e => { const v = C.toMin(e.target.value || '20:00'); set(d, [Math.min(h[d][0], v - 30), v]); }} /></> : <span class="offt">{L('Выходной', 'Day off')}</span>}</div>)}</div>;
}
function Hours() { useStore(); const off = S.settings.daysOff.filter(d => d >= today()).sort(); return <Sheet title={L('Рабочее время', 'Working hours')}><HoursForm /><div class="fl">{L('Шаг записи', 'Booking step')}</div><Chips label={L('Шаг', 'Step')} value={S.settings.step} onPick={v => setSettings({ step: v })} list={[15, 30, 60].map(n => [n, dur(n)])} /><div class="fl">{L('Отпуск и отдельные выходные', 'Holidays and single days off')}</div><div class="chips">{off.map(d => <button type="button" class="chip on" key={d} aria-label={L('Убрать ', 'Remove ') + dayMonth(d)} onClick={() => setSettings({ daysOff: S.settings.daysOff.filter(x => x !== d) })}>{shortDate(d)} <I i="x" s={14} /></button>)}<label class="chip dash"><I i="plus" s={16} />{L('Добавить', 'Add')}<input type="date" class="cover" min={today()} aria-label={L('Добавить выходной', 'Add a day off')} onChange={e => { const d = e.target.value; if (d) setSettings({ daysOff: [...new Set([...S.settings.daysOff, d])] }); e.target.value = ''; }} /></label></div></Sheet>; }
function Notify() {
  useStore(); const s = S.settings, [state, setState] = useState(''); useEffect(() => { N.notifyState().then(setState); }, []);
  return <Sheet title={L('Напоминания мне', 'Reminders for me')}>{!N.native && <p class="note">{L('В браузере уведомлений нет. Они работают в приложении для Android.', 'There are no notifications in the browser. They work in the Android app.')}</p>}{N.native && state && state !== 'granted' && <div class="ask"><p>{L('Уведомления выключены. Если кнопка не помогла, включите их в настройках телефона.', 'Notifications are off. If the button does not help, turn them on in the phone settings.')}</p><Btn kind="main" onClick={async () => { setState(await N.askNotify()); refreshReminders(); }}>{L('Включить', 'Turn on')}</Btn></div>}
    <div class="fl">{L('Перед визитом', 'Before a visit')}</div><Chips label={L('Перед визитом', 'Before a visit')} value={s.remindBefore} onPick={v => setSettings({ remindBefore: v })} list={[[null, L('Не нужно', 'Off')], ...[15, 30, 60, 120].map(n => [n, L('за ', '') + dur(n)])]} />
    <Switch on={s.evening !== null} title={L('Вечером о завтрашних записях', 'In the evening, about tomorrow')} sub={L('Чтобы вы успели напомнить клиентам', 'So you have time to remind your clients')} onChange={v => setSettings({ evening: v ? 1140 : null })} />{s.evening !== null && <Field label={L('Во сколько', 'At what time')}><input type="time" value={C.hm(s.evening)} onChange={e => e.target.value && setSettings({ evening: C.toMin(e.target.value) })} /></Field>}<p class="note">{L('Телефон может показать уведомление на несколько минут позже, если экономит заряд.', 'The phone may show a notification a few minutes late to save battery.')}</p></Sheet>;
}
function Texts() { useStore(); const names = { remind: L('Напоминание', 'Reminder'), confirm: L('Подтверждение записи', 'Booking confirmation'), invite: L('Приглашение', 'Invitation') }; return <Sheet full title={L('Тексты сообщений', 'Message texts')}><p class="note">{L('Слова в скобках приложение заменит само: {name} — имя, {date} — дата, {time} — время, {service} — услуга, {price} — цена, {place} — адрес, {free} — свободное время.', 'The app fills in the words in brackets: {name}, {date}, {time}, {service}, {price}, {place}, {free}.')}</p>{Object.keys(names).map(k => <Field key={k} label={names[k]}><textarea rows="4" value={S.settings.templates[k] ?? TEMPLATES()[k]} onInput={e => setSettings({ templates: { ...S.settings.templates, [k]: e.target.value } })} /></Field>)}<Btn kind="quiet" i="undo-2" onClick={() => { const b = S.settings.templates; setSettings({ templates: {} }); toast(L('Вернули исходные тексты', 'Original texts restored'), () => setSettings({ templates: b })); }}>{L('Вернуть исходные', 'Restore originals')}</Btn></Sheet>; }
function Me() { useStore(); const s = S.settings; return <Sheet title={L('О вас', 'About you')} foot={<Btn kind="main wide" onClick={close}>{L('Готово', 'Done')}</Btn>}><Field label={L('Имя или название', 'Name or business name')} hint={L('Показываем на картинке с окошками.', 'Shown on the free times picture.')}><input type="text" maxLength="40" value={s.name} onInput={e => setSettings({ name: e.target.value })} /></Field><Field label={L('Адрес', 'Address')} hint={L('Добавляем в сообщения клиентам.', 'Added to messages for clients.')}><input type="text" maxLength="80" value={s.place} onInput={e => setSettings({ place: e.target.value })} /></Field><div class="fl">{L('Валюта', 'Currency')}</div><Chips label={L('Валюта', 'Currency')} value={s.currency} onPick={v => setSettings({ currency: v })} list={['₽', '₸', 'Br', 'сом', '₾', '֏', '$', '€'].map(x => [x, x])} /></Sheet>; }
function Look() { useStore(); const s = S.settings; return <Sheet title={L('Язык и вид', 'Language and look')}><div class="fl">{L('Язык', 'Language')}</div><Chips label={L('Язык', 'Language')} value={lang()} onPick={v => setSettings({ lang: v })} list={[['ru', 'Русский'], ['en', 'English']]} /><div class="fl">{L('Оформление', 'Theme')}</div><Chips label={L('Оформление', 'Theme')} value={s.theme} onPick={v => setSettings({ theme: v })} list={[['auto', L('Как в телефоне', 'Same as phone')], ['light', L('Светлое', 'Light')], ['dark', L('Тёмное', 'Dark')]]} /></Sheet>; }
function Backup() {
  useStore(); const [found, setFound] = useState(null);
  const make = async () => { try { const r = await N.shareFile(`okoshko-${today()}.json`, new Blob([C.makeBackup(S)], { type: 'application/json' })); if (r !== 'closed') { setSettings({ lastBackup: today() }); toast(L('Копия готова', 'Backup ready')); } } catch { toast(L('Не получилось сохранить копию', 'Could not save the backup')); } };
  const read = async () => { const t = await N.pickText(); if (t === null) return; const b = C.readBackup(t); if (b) setFound(b); else toast(L('Это не копия «Окошка» или файл повреждён', 'This is not an Okoshko backup, or the file is damaged')); };
  return <Sheet title={L('Резервная копия', 'Backup')}><p>{L('Все записи хранятся только на этом телефоне. Сохраните копию в облако или отправьте себе, чтобы не потерять их вместе с телефоном.', 'All your records are stored only on this phone. Save a copy to a cloud drive or send it to yourself so you do not lose them with the phone.')}</p><Btn kind="main wide" i="download" onClick={make}>{L('Сохранить копию', 'Save a backup')}</Btn><Btn kind="wide" i="upload" onClick={read}>{L('Восстановить из копии', 'Restore from a backup')}</Btn>
    {found && <div class="ask"><p>{L(`В копии: клиентов — ${found.clients.length}, записей — ${found.visits.length}. Она заменит всё, что сейчас в приложении.`, `The backup has ${found.clients.length} clients and ${found.visits.length} visits. It replaces everything in the app now.`)}</p><div class="grid2"><Btn onClick={() => setFound(null)}>{L('Отмена', 'Cancel')}</Btn><Btn kind="danger" onClick={() => { const b = { clients: S.clients, services: S.services, visits: S.visits, settings: S.settings }; update(() => ({ ...found, settings: { ...found.settings, ready: true } })); closeAll(); toast(L('Данные восстановлены', 'Data restored'), () => update(() => b)); }}>{L('Заменить', 'Replace')}</Btn></div></div>}
    <p class="note">{L('В файле есть имена и телефоны клиентов. Храните его там, где доступ есть только у вас.', 'The file holds clients’ names and phone numbers. Keep it where only you have access.')}</p></Sheet>;
}
function Privacy() { return <Sheet full title={L('Конфиденциальность', 'Privacy')}><div class="prose"><p>{L('Клиенты, записи и доход хранятся только на вашем устройстве. У приложения нет сервера, регистрации и рекламы, и оно не собирает статистику.', 'Clients, visits and income are stored only on your device. The app has no server, no accounts, no ads and no analytics.')}</p><p><b>{L('Уведомления', 'Notifications')}</b><br />{L('Нужны, чтобы напоминать вам о записях. Можно отказаться.', 'Used to remind you about visits. You can refuse.')}</p><p><b>{L('Сообщения и звонки', 'Messages and calls')}</b><br />{L('Приложение открывает выбранный вами мессенджер или телефон. Дальше действуют правила того приложения.', 'The app opens the messenger or phone app you pick. That app’s rules apply from there.')}</p><p><b>{L('Копии и файлы', 'Backups and files')}</b><br />{L('Создаются, только когда вы нажмёте кнопку, и попадают туда, куда вы их отправите.', 'Made only when you press the button, and go only where you send them.')}</p><p><b>{L('Удаление', 'Deletion')}</b><br />{L('Удалите клиента в его карточке или всё сразу вместе с приложением. Резервные копии удалите отдельно.', 'Delete a client in their card, or everything by removing the app. Delete backups separately.')}</p><p><b>{L('Данные ваших клиентов', 'Your clients’ data')}</b><br />{L('Вы сами отвечаете за имена и телефоны, которые вносите. Предупредите клиентов, что записываете их данные.', 'You are responsible for the names and phone numbers you enter. Tell your clients that you keep them.')}</p>{(CONF.developer || CONF.supportEmail) && <p>{L('Разработчик: ', 'Developer: ')}{CONF.developer} {CONF.supportEmail}</p>}</div>{CONF.privacyUrl && <Btn i="external-link" onClick={() => N.openUrl(CONF.privacyUrl)}>{L('Полная политика', 'Full policy')}</Btn>}</Sheet>; }
const Ticks = () => <ul class="ticks">{[L('Клиентов сколько угодно', 'As many clients as you like'), L('6 стилей картинки, формат сторис, без подписи', '6 picture styles, story format, no signature'), L('Подсказка, кого пора позвать снова', 'A list of clients to invite again'), L('Повторяющиеся записи', 'Repeating visits'), L('Доход по услугам и месяцам, выгрузка в Excel', 'Income by service and month, Excel export')].map(x => <li key={x}><I i="check" s={18} />{x}</li>)}</ul>;
function Premium({ why }) {
  useStore(); const p = premium(), [key, setKey] = useState(''), [entering, setEntering] = useState(false), [bad, setBad] = useState('');
  const lead = { clients: L(`Бесплатно можно вести ${C.FREE_CLIENTS} клиентов. Все нынешние останутся с вами.`, `The free version keeps ${C.FREE_CLIENTS} clients. All current ones stay.`), card: L('Другие стили, формат сторис и картинка без нашей подписи.', 'More styles, story format and no signature on the picture.'), money: L('Доход по услугам, прошлые месяцы и таблица для Excel.', 'Income by service, past months and an Excel table.'), due: L('Приложение подскажет, кого пора позвать снова.', 'The app tells you whom to invite again.'), repeat: L('Запишите постоянного клиента сразу на несколько месяцев.', 'Book a regular client for months ahead at once.') }[why];
  const apply = async () => { const r = await checkKey(key, CONF.keyPrefix, CONF.keyPublic); if (!r.ok) return setBad(L('Ключ не подошёл. Скопируйте его целиком, вместе с «OK-».', 'The key did not work. Copy all of it, including “OK-”.')); if (!r.forever && r.until < today()) return setBad(L('Срок этого ключа уже закончился.', 'This key has already expired.')); update(s => ({ premium: { ...s.premium, key: key.trim() } })); keyInfo = r; closeAll(); go({}); toast(L('Premium включён. Спасибо!', 'Premium is on. Thank you!')); };
  const year = Math.round(100 - CONF.priceYear / (CONF.priceMonth * 12) * 100);
  return <Sheet full title="Окошко Premium" foot={p.by === 'key' ? null : !p.trialUsed && !p.on ? <Btn kind="main wide" onClick={() => { startTrial(); closeAll(); toast(L('Premium включён на 14 дней', 'Premium is on for 14 days')); }}>{L('Попробовать 14 дней бесплатно', 'Try free for 14 days')}</Btn> : null}>
    {lead && <p class="lead">{lead}</p>}
    {p.on && <p class="okline"><I i="circle-check" s={20} />{p.by === 'trial' ? L(`Пробный период до ${dayMonth(p.until)}. Деньги не спишутся: карты у нас нет.`, `Trial until ${dayMonth(p.until)}. Nothing is charged: we do not have your card.`) : p.forever ? L('Включён навсегда', 'On forever') : L(`Включён до ${dayMonth(p.until)} ${p.until.slice(0, 4)}`, `On until ${dayMonth(p.until)} ${p.until.slice(0, 4)}`)}</p>}
    {!p.on && p.expired && <p class="warn">{L(`Срок ключа закончился ${dayMonth(p.expired)}. Все данные на месте.`, `Your key expired on ${dayMonth(p.expired)}. All your data is still here.`)}</p>}
    <Ticks />
    {p.by !== 'key' && <><div class="plans">{[[CONF.buyMonthUrl, CONF.priceMonth, L('1 месяц', '1 month'), ''], [CONF.buyYearUrl, CONF.priceYear, L('1 год', '1 year'), L(`выгода ${year}%`, `save ${year}%`)]].map(([url, price, t, sub]) => <button type="button" key={t} class="plan" onClick={() => url ? N.openUrl(url) : toast(L('Оплата пока не подключена', 'Payment is not set up yet'))}><span>{t}</span><b>{price} ₽</b><small>{sub || L('купить ключ', 'buy a key')}</small></button>)}</div><p class="note">{L('Разовая оплата на сайте, без автопродления. Ключ придёт на вашу почту.', 'A one-time payment on our website that does not renew by itself. The key comes to your e-mail.')}</p></>}
    {entering ? <div class="stack"><Field label={L('Ключ из письма', 'Key from the e-mail')}><textarea rows="3" value={key} autoCapitalize="off" spellcheck={false} onInput={e => { setKey(e.target.value); setBad(''); }} /></Field>{bad && <p class="warn" role="alert">{bad}</p>}<Btn kind="main" disabled={!key.trim()} onClick={apply}>{L('Включить Premium', 'Turn on Premium')}</Btn></div> : <Btn kind="quiet" i="key-round" onClick={() => setEntering(true)}>{p.by === 'key' ? L('Ввести другой ключ', 'Enter another key') : L('У меня есть ключ', 'I have a key')}</Btn>}
  </Sheet>;
}
const startTrial = () => update(s => ({ premium: { ...s.premium, trialStart: s.premium.trialStart || today() } }));

// ---------- first start ----------
function Welcome() {
  useStore(); const [step, setStep] = useState(0), [trade, setTrade] = useState(null);
  const finish = trial => { const t = TRADES().find(x => x.id === trade) || TRADES().at(-1); update(s => ({ services: s.services.length ? s.services : t.list.map(([name, d, price], i) => ({ id: C.uid() + i, name, dur: d, price, color: i % 6 })), settings: { ...s.settings, ready: true, trade: t.id } })); if (trial) startTrial(); };
  return <div class="welcome"><div class="wtop"><Window lit={step} /><Chips label="Language" value={lang()} onPick={v => setSettings({ lang: v })} list={[['ru', 'RU'], ['en', 'EN']]} /></div>
    {step === 0 && <><h1>{L('Чем вы занимаетесь?', 'What do you do?')}</h1><p>{L('Добавим услуги для начала. Потом их можно поменять.', 'We will add some services to start with. You can change them later.')}</p><div class="trades">{TRADES().map(t => <button type="button" key={t.id} onClick={() => { setTrade(t.id); setStep(1); }}><Ico n={t.icon} />{t.name}</button>)}</div><Btn kind="quiet" i="upload" onClick={async () => { const t = await N.pickText(); const b = t && C.readBackup(t); if (b) update(() => ({ ...b, settings: { ...b.settings, ready: true } })); else if (t) toast(L('Это не копия «Окошка» или файл повреждён', 'This is not an Okoshko backup, or the file is damaged')); }}>{L('У меня есть копия с другого телефона', 'I have a backup from another phone')}</Btn></>}
    {step === 1 && <><h1>{L('Когда вы работаете?', 'When do you work?')}</h1><p>{L('По этому времени приложение найдёт свободные окошки.', 'The app uses these hours to find your free times.')}</p><HoursForm /><Btn kind="main wide" onClick={() => PLAY ? finish(false) : setStep(2)}>{L('Дальше', 'Next')}</Btn></>}
    {step === 2 && <><h1>{L('14 дней Premium бесплатно', '14 days of Premium for free')}</h1><p>{L(`Попробуйте всё сразу. Потом ${CONF.priceMonth} ₽ в месяц, если захотите. Карта не нужна, само ничего не спишется.`, `Try everything at once. Then ${CONF.priceMonth} ₽ a month if you want it. No card needed, nothing is charged by itself.`)}</p><Ticks /><div class="stack push"><Btn kind="main wide" onClick={() => finish(true)}>{L('Включить на 14 дней', 'Turn on for 14 days')}</Btn><Btn kind="wide" onClick={() => finish(false)}>{L('Начать с бесплатной версии', 'Start with the free version')}</Btn><p class="note">{L(`Бесплатная версия без срока: до ${C.FREE_CLIENTS} клиентов.`, `The free version has no time limit: up to ${C.FREE_CLIENTS} clients.`)}</p></div></>}
  </div>;
}
const Ico = ({ n }) => <svg class="i" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icons[n] }} />;

const SHEETS = { VisitEdit, VisitView, BlockEdit, ClientView, ClientEdit, Send: SendSheet, RemindList, DueList, Services, ServiceEdit, Hours, Notify, Texts, Me, Look, Backup, Privacy, Premium };
const TABS = () => [{ id: 'day', icon: 'calendar-days', name: L('Записи', 'Visits'), C: DayTab }, { id: 'clients', icon: 'users-round', name: L('Клиенты', 'Clients'), C: ClientsTab }, { id: 'windows', icon: 'grid-2x2', name: L('Окошки', 'Free'), C: WindowsTab }, { id: 'money', icon: 'wallet', name: L('Доход', 'Income'), C: MoneyTab }, { id: 'more', icon: 'menu', name: L('Ещё', 'More'), C: MoreTab }];

export function refreshReminders() {
  const list = C.plannedReminders(S);
  N.setReminders({ channel: L('Записи', 'Visits'), items: list.map(x => x.type === 'visit' ? { at: x.at, date: x.visit.date, title: `${C.hm(x.visit.start)} · ${nameOf(x.visit)}`, body: serviceOf(x.visit) || L('Скоро визит', 'A visit is coming up') } : { at: x.at, date: C.addDays(x.date, -1), title: L(`Завтра ${visitsN(x.count)}`, `${visitsN(x.count)} tomorrow`), body: L('Напомните клиентам одним нажатием', 'Remind your clients with one tap') }) });
}
function App() {
  useStore(); const n = useNav(), T = TABS().find(t => t.id === n.tab), theme = S.settings.theme;
  useEffect(() => { document.documentElement.lang = lang(); if (theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = theme; }, [theme, S.settings.lang]);
  useEffect(() => { const t = setTimeout(refreshReminders, 600); return () => clearTimeout(t); }, [S.visits, S.clients, S.settings.remindBefore, S.settings.evening, S.settings.lang]);
  return <>{S.settings.ready ? <><div class="screen" key={n.tab} inert={n.stack.length > 0}><T.C /></div><nav class="tabs">{TABS().map(t => <button type="button" key={t.id} class={t.id === n.tab ? 'on' : ''} aria-current={t.id === n.tab ? 'page' : undefined} onClick={() => go({ tab: t.id, ...(t.id === 'day' && n.tab === 'day' ? { day: today() } : {}) })}><Ico n={t.icon} /><span>{t.name}</span></button>)}</nav></> : <Welcome />}
    {n.stack.map((s, i) => { const X = SHEETS[s.name]; return <div key={s.id} inert={i < n.stack.length - 1}><X {...s.props} /></div>; })}
    {n.toast && <div class="toast" role="status"><span>{n.toast.text}</span>{n.toast.undo && <button type="button" onClick={() => { n.toast.undo(); go({ toast: null }); }}>{L('Вернуть', 'Undo')}</button>}</div>}</>;
}
N.onBack(() => { if (nav.stack.length) { close(); return true; } if (nav.tab !== 'day') { go({ tab: 'day' }); return true; } return false; });
window.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.stack.length) close(); });
let openedOn = today(); N.onResume(() => { if (openedOn !== today()) { openedOn = today(); if (!nav.stack.length) go({ day: today() }); update(s => ({ premium: { ...s.premium, seen: [s.premium.seen || '', today()].sort().at(-1) } })); } refreshReminders(); });
N.onNotifyTap(d => { closeAll(); go({ tab: 'day', day: d || today() }); });
onSaveFail(() => toast(L('Не удалось сохранить. Проверьте свободное место на телефоне', 'Could not save. Check free space on the phone')));
load().then(async () => { await readKey(); render(<App />, document.getElementById('app')); });
if (!N.native && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
