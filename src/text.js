import { S } from './store.js';
import { fromIso, iso, addDays } from './core.js';
export const lang = () => S.settings.lang || ((navigator.language || 'ru').toLowerCase().match(/^(ru|be|kk|uk|ky|uz|tg|hy|az|ce|inh)/) ? 'ru' : 'en');
export const L = (ru, en) => (lang() === 'ru' ? ru : en);
const loc = () => (lang() === 'ru' ? 'ru-RU' : 'en-GB');
const cap = s => s[0].toUpperCase() + s.slice(1);
export const money = n => `${new Intl.NumberFormat(loc()).format(Math.round(n || 0))} ${S.settings.currency}`;
export const date = (d, o) => new Intl.DateTimeFormat(loc(), o).format(typeof d === 'string' ? fromIso(d) : d);
export const dayMonth = d => date(d, { day: 'numeric', month: 'long' });
export const shortDate = d => date(d, { day: 'numeric', month: 'short' }).replace('.', '');
export const wd = d => cap(date(d, { weekday: 'short' }).replace('.', ''));
export const longDay = d => { const t = iso(new Date()); const w = d === t ? L('Сегодня', 'Today') : d === addDays(t, 1) ? L('Завтра', 'Tomorrow') : d === addDays(t, -1) ? L('Вчера', 'Yesterday') : cap(date(d, { weekday: 'long' })); return w; };
export const monthName = m => { const d = fromIso(m + '-01'); return cap(date(d, { month: 'long' })) + (d.getFullYear() === new Date().getFullYear() ? '' : ' ' + d.getFullYear()); };
export const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a > 1 && a < 5 && (b < 12 || b > 14) ? few : many; };
export const N = (n, ru, en) => `${n} ${lang() === 'ru' ? plural(n, ...ru) : n === 1 ? en[0] : en[1]}`;
export const visitsN = n => N(n, ['запись', 'записи', 'записей'], ['visit', 'visits']);
export const daysN = n => N(n, ['день', 'дня', 'дней'], ['day', 'days']);
export const dur = m => { const h = Math.floor(m / 60), r = m % 60; return [h && `${h} ${L('ч', 'h')}`, r && `${r} ${L('мин', 'min')}`].filter(Boolean).join(' ') || '0'; };
export const TRADES = () => [
  { id: 'barber', icon: 'scissors', name: L('Барбер', 'Barber'), list: [[L('Мужская стрижка', 'Haircut'), 60, 1500], [L('Стрижка и борода', 'Haircut and beard'), 90, 2200], [L('Борода', 'Beard trim'), 30, 900], [L('Детская стрижка', 'Kids haircut'), 45, 1200]] },
  { id: 'nails', icon: 'hand', name: L('Ногти', 'Nails'), list: [[L('Маникюр с покрытием', 'Manicure with gel'), 120, 2200], [L('Маникюр', 'Manicure'), 60, 1200], [L('Педикюр', 'Pedicure'), 90, 2500], [L('Снятие покрытия', 'Gel removal'), 30, 400]] },
  { id: 'brows', icon: 'eye', name: L('Брови и ресницы', 'Brows and lashes'), list: [[L('Коррекция бровей', 'Brow shaping'), 30, 800], [L('Окрашивание бровей', 'Brow tint'), 45, 1200], [L('Ламинирование ресниц', 'Lash lift'), 75, 2200], [L('Наращивание ресниц', 'Lash extensions'), 150, 3000]] },
  { id: 'hair', icon: 'wind', name: L('Волосы', 'Hair'), list: [[L('Стрижка', 'Haircut'), 60, 2000], [L('Укладка', 'Styling'), 60, 1800], [L('Окрашивание', 'Colouring'), 180, 6000]] },
  { id: 'massage', icon: 'heart-pulse', name: L('Массаж', 'Massage'), list: [[L('Массаж спины', 'Back massage'), 40, 1800], [L('Общий массаж', 'Full body massage'), 90, 3500]] },
  { id: 'auto', icon: 'car', name: L('Детейлинг', 'Car detailing'), list: [[L('Комплексная мойка', 'Full wash'), 90, 2500], [L('Химчистка салона', 'Interior cleaning'), 480, 12000], [L('Полировка', 'Polishing'), 480, 15000]] },
  { id: 'tutor', icon: 'graduation-cap', name: L('Репетитор', 'Tutor'), list: [[L('Урок', 'Lesson'), 60, 1500], [L('Пробный урок', 'Trial lesson'), 30, 500]] },
  { id: 'plumb', icon: 'droplets', name: L('Сантехник', 'Plumber'), out: 1, list: [[L('Замена смесителя', 'Tap replacement'), 60, 2000], [L('Прочистка засора', 'Drain cleaning'), 60, 2500], [L('Установка унитаза', 'Toilet installation'), 120, 4500], [L('Установка бойлера', 'Boiler installation'), 180, 5500]] },
  { id: 'electric', icon: 'zap', name: L('Электрик', 'Electrician'), out: 1, list: [[L('Замена розетки', 'Socket replacement'), 30, 600], [L('Установка люстры', 'Chandelier installation'), 60, 1800], [L('Сборка щитка', 'Fuse box assembly'), 240, 7000], [L('Поиск неисправности', 'Fault finding'), 60, 2000]] },
  { id: 'mechanic', icon: 'wrench', name: L('Автомастер', 'Car mechanic'), list: [[L('Замена масла', 'Oil change'), 45, 1200], [L('Замена колодок', 'Brake pads'), 90, 2500], [L('Диагностика', 'Diagnostics'), 60, 2000], [L('Шиномонтаж', 'Tyre change'), 60, 2800]] },
  { id: 'welder', icon: 'flame', name: L('Сварщик', 'Welder'), out: 1, list: [[L('Ремонт ворот', 'Gate repair'), 120, 5000], [L('Сварка перил', 'Railing welding'), 240, 12000], [L('Замер и расчёт', 'Measuring and quote'), 60, 1000]] },
  { id: 'handy', icon: 'hammer', name: L('Мастер на час', 'Handyman'), out: 1, list: [[L('Сборка мебели', 'Furniture assembly'), 120, 3000], [L('Навесить полку', 'Hang a shelf'), 45, 900], [L('Мелкий ремонт', 'Small repairs'), 60, 1500]] },
  { id: 'clean', icon: 'spray-can', name: L('Уборка', 'Cleaning'), out: 1, list: [[L('Уборка квартиры', 'Flat cleaning'), 180, 4000], [L('Мойка окон', 'Window cleaning'), 90, 2500]] },
  { id: 'photo', icon: 'camera', name: L('Фотограф', 'Photographer'), list: [[L('Портретная съёмка', 'Portrait session'), 60, 4000], [L('Семейная съёмка', 'Family session'), 90, 6000]] },
  { id: 'other', icon: 'sparkles', name: L('Другое', 'Other'), list: [[L('Услуга', 'Service'), 60, 1000]] },
];
export const TEMPLATES = () => ({
  remind: L('Здравствуйте, {name}! Напоминаю о записи: {date} в {time}, {service}. {place} Если планы изменились, напишите мне, пожалуйста.', 'Hello, {name}! A reminder of your visit: {date} at {time}, {service}. {place} If your plans change, please let me know.'),
  confirm: L('{name}, вы записаны: {date} в {time}, {service}. {place}', '{name}, you are booked: {date} at {time}, {service}. {place}'),
  invite: L('Здравствуйте, {name}! Пора повторить визит. Свободно: {free}. Какое время вам удобно?', 'Hello, {name}! It is time for your next visit. Free times: {free}. Which one suits you?'),
  slot: L('Здравствуйте, {name}! Освободилось время: {date} в {time}. Хотите занять его?', 'Hello, {name}! A time has opened up: {date} at {time}. Would you like to take it?'),
  deposit: L('{name}, чтобы закрепить за вами {date} в {time}, переведите, пожалуйста, предоплату {sum}. {pay} Она войдёт в стоимость.', '{name}, to keep {date} at {time} for you, please send a deposit of {sum}. {pay} It is part of the price.'),
  way: L('{name}, выезжаю к вам. Буду примерно через {min}.', '{name}, I am on my way. I will be there in about {min}.'),
  thanks: L('{name}, спасибо, что пришли! Если всё понравилось, оставьте, пожалуйста, отзыв. {link}', '{name}, thank you for coming! If you liked it, please leave a review. {link}'),
});
export const template = k => S.settings.templates?.[k]?.trim() || TEMPLATES()[k];
