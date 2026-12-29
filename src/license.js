// Premium keys are short signed messages. The app holds only the public half, so it can check keys but not make them.
const DAY0 = Date.UTC(2020, 0, 1);
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

export async function checkKey(text, prefix, jwk) {
  const t = String(text || '').replace(/\s+/g, '');
  const i = t.indexOf(prefix + '-');
  if (i < 0 || !jwk?.x) return { ok: false };
  try {
    const raw = b64(t.slice(i + prefix.length + 1, i + prefix.length + 1 + 96));
    if (raw.length !== 72 || raw[0] !== 1) return { ok: false };
    const body = raw.slice(0, 8), sign = raw.slice(8);
    const pub = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, sign, body)) return { ok: false };
    const days = body[2] * 256 + body[3];
    return { ok: true, plan: String.fromCharCode(body[1]), forever: days === 65535, until: new Date(DAY0 + days * 864e5).toISOString().slice(0, 10), id: ((body[4] << 24) | (body[5] << 16) | (body[6] << 8) | body[7]) >>> 0 };
  } catch { return { ok: false }; }
}
