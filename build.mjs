import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const conf = JSON.parse(readFileSync('app.config.json'));
const edition = process.argv.find(a => a.startsWith('--edition='))?.slice(10) || 'store';
const out = process.argv.find(a => a.startsWith('--out='))?.slice(6) || 'www';
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const lucide = JSON.parse(readFileSync(require.resolve('@iconify-json/lucide/icons.json')));
const icons = { name: 'icons', setup(b) {
  b.onResolve({ filter: /^icons$/ }, () => ({ path: 'icons', namespace: 'icons' }));
  b.onLoad({ filter: /.*/, namespace: 'icons' }, () => {
    const names = [...new Set([...readFileSync('src/app.jsx', 'utf8').matchAll(/\bi=(?:"([\w-]+)"|\{[^}]*\})/g)].flatMap(m => m[1] ? [m[1]] : [...m[0].matchAll(/'([a-z][\w-]+)'/g)].map(x => x[1])).concat([...(readFileSync('src/app.jsx', 'utf8') + readFileSync('src/text.js', 'utf8')).matchAll(/icon: '([\w-]+)'/g)].map(m => m[1])))];
    const pick = {}; for (const n of names) { const k = lucide.icons[n] ? n : lucide.aliases?.[n]?.parent; if (!k) throw new Error('No icon: ' + n); pick[n] = lucide.icons[k].body; }
    return { contents: 'export default ' + JSON.stringify(pick), loader: 'js' };
  });
} };
await build({
  entryPoints: { app: 'src/app.jsx' }, bundle: true, minify: true, outdir: out, format: 'esm', target: ['chrome87', 'safari15'], external: ['*.woff2'],
  jsx: 'automatic', jsxImportSource: 'preact', plugins: [icons], legalComments: 'none',
  define: { __CONF__: JSON.stringify(conf), __PLAY__: String(edition === 'play') },
});
const f = join(dirname(require.resolve('@fontsource-variable/onest/package.json')), 'files');
for (const s of ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext']) copyFileSync(join(f, `onest-${s}-wght-normal.woff2`), join(out, `onest-${s}.woff2`));
cpSync('static', out, { recursive: true });
writeFileSync(join(out, 'sw.js'), readFileSync('static/sw.js', 'utf8').replace('__VERSION__', `${conf.version}-${Date.now()}`));
for (const k of ['developer', 'supportEmail', 'privacyUrl', ...(edition === 'play' ? [] : ['buyMonthUrl', 'buyYearUrl'])]) if (!conf[k]) console.warn(`! app.config.json: "${k}" is empty`);
if (process.argv.includes('--book')) { // the page behind the booking link; GitHub Pages serves it from /z/
  rmSync('z', { recursive: true, force: true }); mkdirSync('z'); await build({ entryPoints: { book: 'src/book.js' }, bundle: true, minify: true, outdir: 'z', format: 'iife', target: ['chrome64', 'safari12'], supported: { destructuring: true, 'object-rest-spread': true }, legalComments: 'none' });
  cpSync('src/book.html', 'z/index.html'); cpSync('static/icon-192.png', 'z/icon.png'); for (const s of ['cyrillic', 'latin']) copyFileSync(join(out, `onest-${s}.woff2`), `z/onest-${s}.woff2`);
}
console.log(`built ${out} (${edition})`);
