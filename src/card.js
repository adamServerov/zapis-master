// Draws the picture with free times that a master posts to a story, status or channel.
export const STYLES = {
  day:   { bg: '#F5F3EC', ink: '#16302B', soft: '#5F726C', pane: '#FFD466', paneInk: '#3A2A00', bar: '#E9B93A', line: '#DDD8C8' },
  night: { bg: '#13222B', ink: '#F7F1DF', soft: '#9DB1B8', pane: '#FFD466', paneInk: '#3A2A00', bar: '#E0AA2C', line: '#2A3F4A', glow: true },
  berry: { bg: '#5B1836', ink: '#FFF1F3', soft: '#E3A9BC', pane: '#FFB9C6', paneInk: '#4A0D28', bar: '#EE93A8', line: '#7A2C4D' },
  sea:   { bg: '#DDEFF0', ink: '#0D3B46', soft: '#4B7680', pane: '#0D6E7D', paneInk: '#F2FEFF', bar: '#2B8C9B', line: '#B9DADD' },
  steel: { bg: '#1B1C1F', ink: '#FFFFFF', soft: '#9A9EA7', pane: '#FF6A3D', paneInk: '#230A00', bar: '#D9502A', line: '#34363C' },
  olive: { bg: '#EDEBDD', ink: '#2E3520', soft: '#747B5E', pane: '#7D8F4E', paneInk: '#FBFFE9', bar: '#93A463', line: '#D5D3BE' },
};
const font = (w, s) => `${w} ${s}px Onest, system-ui, sans-serif`;
function fit(g, text, w, size, weight, min = 26) { do g.font = font(weight, size); while (g.measureText(text).width > w && (size -= 2) > min); if (g.measureText(text).width > w) { while (text && g.measureText(text + '…').width > w) text = text.slice(0, -1); text += '…'; } return [text, size]; }
function pane(g, x, y, w, h, c, text, size) {
  const r = h * .16;
  if (c.glow) { g.save(); g.shadowColor = 'rgba(255,205,90,.55)'; g.shadowBlur = h * .45; }
  g.fillStyle = c.pane; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); if (c.glow) g.restore();
  g.fillStyle = c.bar; g.fillRect(x + r * .6, y + h - h * .09, w - r * 1.2, h * .045);
  g.fillStyle = c.paneInk; g.font = font(700, size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + w / 2, y + h / 2); g.textAlign = 'left';
}
export async function drawCard({ style, story, title, name, place, days, mark, empty }) {
  await Promise.all([700, 500, 400].map(w => document.fonts.load(font(w, 40), 'Аа12'))).catch(() => {});
  const W = 1080, H = story ? 1920 : 1350, c = STYLES[style] || STYLES.day, P = 84, cv = document.createElement('canvas');
  cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = c.bg; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic';
  let y = story ? 300 : 150;
  g.fillStyle = c.ink; let [t, s] = fit(g, title, W - 2 * P, 92, 700, 48); g.fillText(t, P, y); y += s * .3;
  const who = [name, place].filter(Boolean).join(' · ');
  if (who) { g.fillStyle = c.soft; [t, s] = fit(g, who, W - 2 * P, 40, 500); g.fillText(t, P, y + 48); y += 58; }
  y += 40; const bottom = H - (story ? 260 : 120) + (mark ? 0 : 30);
  if (!days.length) { g.fillStyle = c.soft; g.font = font(500, 44); g.fillText(empty, P, y + 80); }
  // Pick the largest pane size at which every day fits.
  const plan = h => { const size = h * .46, gap = h * .2; g.font = font(700, size); const pw = g.measureText('00:00').width + h * .62, left = P + 250, per = Math.max(1, Math.floor((W - P - left + gap) / (pw + gap))); const rows = days.map(d => Math.ceil(d.times.length / per)); return { h, size, gap, pw, left, per, rows, total: rows.reduce((n, r) => n + r * (h + gap) - gap + h * .7, 0) }; };
  let p = plan(104); while (p.total > bottom - y && p.h > 34) p = plan(p.h - 2);
  const extra = Math.min(70, Math.max(0, (bottom - y - p.total) / Math.max(1, days.length))); 
  days.forEach((d, i) => {
    g.fillStyle = c.line; g.fillRect(P, y, W - 2 * P, 2); y += p.h * .35 + extra / 2;
    g.fillStyle = c.ink; g.textBaseline = 'middle'; g.font = font(700, Math.min(44, p.h * .52)); g.fillText(d.day, P, y + p.h * .32);
    g.fillStyle = c.soft; g.font = font(500, Math.min(32, p.h * .36)); g.fillText(d.date, P, y + p.h * .78);
    d.times.forEach((x, k) => pane(g, p.left + (k % p.per) * (p.pw + p.gap), y + Math.floor(k / p.per) * (p.h + p.gap), p.pw, p.h, c, x, p.size));
    y += p.rows[i] * (p.h + p.gap) - p.gap + p.h * .35 + extra / 2;
  });
  g.textBaseline = 'alphabetic';
  if (mark) { g.fillStyle = c.soft; g.font = font(500, 28); g.fillText(mark, P, H - (story ? 190 : 56)); }
  return cv;
}
export const toBlob = cv => new Promise(ok => cv.toBlob(ok, 'image/png'));
