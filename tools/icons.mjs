// Draws the app icons and store pictures from one source, so they always match. Needs Playwright.
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
export const windowSvg = (s, pad, r, bg = '#0E6A58', dark = '#0A5043') => { const g = s * .05, a = s - pad * 2, c = (a - g) / 2; return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">${bg ? `<rect width="${s}" height="${s}" rx="${r}" fill="${bg}"/>` : ''}${[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => `<rect x="${pad + x * (c + g)}" y="${pad + y * (c + g)}" width="${c}" height="${c}" rx="${c * .17}" fill="${x && !y ? '#FFD466' : dark}"/>`).join('')}</svg>`; };
const b = await chromium.launch(), p = await b.newPage();
const shot = async (path, w, h, html, transparent) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>*{margin:0}svg{display:block}</style>${html}`); await p.screenshot({ path, omitBackground: transparent }); };
await shot('static/icon-192.png', 192, 192, windowSvg(192, 42, 44), true);
await shot('static/icon-512.png', 512, 512, windowSvg(512, 112, 0));
await shot('static/icon-maskable.png', 512, 512, windowSvg(512, 136, 0));
const res = 'android/app/src/main/res';
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  mkdirSync(`${res}/mipmap-${d}`, { recursive: true }); mkdirSync(`${res}/drawable-${d}`, { recursive: true });
  await shot(`${res}/mipmap-${d}/ic_launcher.png`, 48 * k, 48 * k, windowSvg(48 * k, 11 * k, 11 * k), true);
  await shot(`${res}/mipmap-${d}/ic_launcher_round.png`, 48 * k, 48 * k, windowSvg(48 * k, 13 * k, 24 * k), true);
  await shot(`${res}/mipmap-${d}/ic_launcher_foreground.png`, 108 * k, 108 * k, windowSvg(108 * k, 34 * k, 0, null), true);
  const s = 24 * k; await shot(`${res}/drawable-${d}/ic_stat_okoshko.png`, s, s, `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="#fff"><path fill-rule="evenodd" d="M5 2h14a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Zm0 3v6h6V5Zm0 8v6h6v-6Zm8 0v6h6v-6Z"/></svg>`, true);
}
await b.close();
