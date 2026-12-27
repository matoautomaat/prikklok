// The smile and the blink of the painted faces (web/sky/echo/tales/smile.js): her shape stays as it was, nothing of her looks at the corner where the closed eyes are laid.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { read } from '../../web/sky/echo/folk_draw.js'; import { smiles, wants, FREE } from '../../web/sky/echo/tales/smile.js'; import { FULL, fuller } from '../../web/sky/echo/tales/lids.js';
const at = p => new URL(`../../web/sky/assets/${p}`, import.meta.url), pack = w => { let b = fs.readFileSync(at(`tales_${w}.pack`)); if (b[0] === 0x1f) b = zlib.gunzipSync(b); return read(new Uint8Array(b)); };
const sums = q => { const s = []; for (let i = 0; i < q.v; i++) s.push(q.W[i * 4] + q.W[i * 4 + 1] + q.W[i * 4 + 2] + q.W[i * 4 + 3]); return s; };
for (const w of ['shuo', 'una']) /* Eira has a painted smile and closed eyes of her own: art/sky/eira_face.py */ test(`${w}: the same shape, and corners of the mouth that can move`, () => {
  const { extras, parts } = pack(w), old = pack(w).parts, bone = extras.bones.human.findIndex(b => b[0] === 'smile'); smiles(extras, parts);
  for (const k in parts) { for (const c of ['P', 'N', 'U', 'C', 'I']) if (parts[k][c]) assert.deepEqual(parts[k][c], old[k][c], `${k} ${c}`); assert.deepEqual(sums(parts[k]), sums(old[k])); }
  const q = parts[w]; let n = 0; for (let i = 0; i < q.J.length; i++) if (q.J[i] === bone && q.W[i]) n++; assert.ok(n > 8, `${n} corners`);
  assert.ok(fs.statSync(at(`tales/lid_${w}.webp`)).size < 20000);
});
test('Eira keeps the face of her own, nothing is hung on her', () => { const { extras, parts } = pack('eira'), old = pack('eira').parts; assert.equal(FREE.eira, undefined); assert.equal(extras.folk.eira.face, 'fair'); smiles(extras, parts); assert.deepEqual(parts.eira.J, old.eira.J); assert.deepEqual(parts.eira.W, old.eira.W); });
test('sable only blinks: her mouth stays as it was', () => { const { extras, parts } = pack('sable'), old = pack('sable').parts; smiles(extras, parts); for (const k in parts) for (const c of ['P', 'J', 'W', 'U']) if (parts[k][c]) assert.deepEqual(parts[k][c], old[k][c], `${k} ${c}`); assert.ok(FREE.sable && fs.statSync(at('tales/lid_sable.webp')).size < 20000); });
test('the closed eyes lie in an empty corner of her picture', () => {
  for (const w in FREE) { const { parts } = pack(w), [x0, y0] = FREE[w], m = 8, box = [x0 - m, y0 - m, x0 + 256 + m, y0 + 96 + m];
    for (const k in parts) { const { U, I } = parts[k]; if (!U || !I) continue; for (let i = 0; i < I.length; i += 3) { const T = [0, 1, 2].map(j => [U[I[i + j] * 2] / 65535 * 1024, U[I[i + j] * 2 + 1] / 65535 * 1792]);
      const axes = [[1, 0], [0, 1], ...[0, 1, 2].map(j => { const a = T[j], b = T[(j + 1) % 3]; return [b[1] - a[1], a[0] - b[0]]; })], C = [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]], span = (l, a) => { const v = l.map(p => p[0] * a[0] + p[1] * a[1]); return [Math.min(...v), Math.max(...v)]; };
      assert.ok(axes.some(a => { const p = span(T, a), q = span(C, a); return p[1] <= q[0] || q[1] <= p[0]; }), `${w} ${k}: triangle ${i / 3} looks there`); } } }
});
test('she smiles in your arms, while she waves and when somebody asks, and never by herself', () => {
  assert.equal(wants({ move: 'idle', t: 1 }, 'open'), 0); assert.equal(wants({ move: 'walk', t: 1 }, 'happy'), 0); assert.ok(wants({ cradle: {}, move: 'held', t: 9 }, 'open') > 0); assert.equal(wants({ move: 'wave', t: 1 }, 'open'), 1); assert.equal(wants({ move: 'wave', t: 3 }, 'open'), 0); assert.equal(wants({ move: 'idle', t: 1 }, 'soft'), 1);
});
test('the fuller lids: one sheet over each eye, no piece turned round, and nothing else of her moves', () => {
  for (const w in FULL) { const { extras, parts } = pack(w), old = pack(w).parts[w], q = parts[w], lid = extras.bones.human.findIndex(b => b[0] === 'eyes'), mid = extras.folk[w].rest[lid][0], eyes = [[], []]; for (let i = 0; i < q.v; i++) if (q.J[i * 4] === lid) eyes[q.P[i * 3] > mid ? 0 : 1].push(i);
    eyes.forEach((l, k) => { assert.equal(l.length, 49); assert.equal(FULL[w][k].length, 4 + 42 * 3); fuller(q, l, FULL[w][k]); }); const own = new Set(eyes.flat()), at = i => [q.P[i * 3], q.P[i * 3 + 1], q.P[i * 3 + 2]]; let n = 0;
    for (let i = 0; i < q.I.length; i += 3) { if (!own.has(q.I[i])) continue; const [a, b, c] = [0, 1, 2].map(j => at(q.I[i + j])); assert.ok((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0, `${w}: piece ${i / 3} is turned round`); n++; } assert.equal(n, 120);
    for (let i = 0; i < q.v; i++) if (own.has(i)) assert.ok(Math.abs(q.P[i * 3 + 2] - old.P[i * 3 + 2]) < 0.03, `${w}: far from her face`); else for (let j = 0; j < 3; j++) assert.equal(q.P[i * 3 + j], old.P[i * 3 + j]); }
});
