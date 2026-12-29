#!/usr/bin/env node
// Makes a Premium key for a customer.
//   node tools/make-key.mjs --private premium-private.pem --plan month --email anna@example.com
// Plans: month (31 days), year (366 days), forever. Or --days 14. Add --app to use another app's prefix.
// The private key must never be put in the repository.
import { createPrivateKey, sign, randomBytes } from 'node:crypto';
import { readFileSync, appendFileSync, existsSync } from 'node:fs';
const a = Object.fromEntries(process.argv.slice(2).map((x, i, all) => x.startsWith('--') ? [x.slice(2), all[i + 1]?.startsWith('--') ? true : all[i + 1]] : null).filter(Boolean));
const conf = JSON.parse(readFileSync(new URL('../app.config.json', import.meta.url)));
if (!a.private || !(a.plan || a.days)) { console.error('Usage: node tools/make-key.mjs --private FILE --plan month|year|forever [--email WHO]'); process.exit(1); }
const len = a.days ? Number(a.days) : { month: 31, year: 366, forever: Infinity }[a.plan];
if (!len) { console.error('Unknown plan'); process.exit(1); }
const today = Math.floor((Date.now() - Date.UTC(2020, 0, 1)) / 864e5), until = len === Infinity ? 65535 : today + len;
const body = Buffer.concat([Buffer.from([1, (a.plan || 'days').charCodeAt(0), until >> 8, until & 255]), randomBytes(4)]);
const key = `${conf.keyPrefix}-` + Buffer.concat([body, sign('sha256', body, { key: createPrivateKey(readFileSync(a.private)), dsaEncoding: 'ieee-p1363' })]).toString('base64url');
const end = until === 65535 ? 'forever' : new Date(Date.UTC(2020, 0, 1) + until * 864e5).toISOString().slice(0, 10);
if (a.log !== 'no') { const f = 'sold-keys.csv'; if (!existsSync(f)) appendFileSync(f, 'date;email;plan;valid until;key\n'); appendFileSync(f, [new Date().toISOString().slice(0, 10), a.email || '', a.plan || a.days, end, key].join(';') + '\n'); }
console.log(key); console.error(`Valid until: ${end}`);
