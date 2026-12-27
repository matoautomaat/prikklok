// The smile and the blink of the painted faces (web/sky/echo/tales/smile.js): her shape stays as it was, nothing of her looks at the corner where the closed eyes are laid.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { read } from '../../web/sky/echo/folk_draw.js'; import { smiles, wants, FREE } from '../../web/sky/echo/tales/smile.js';
const at = p => new URL(`../../web/sky/assets/${p}`, import.meta.url), pack = w => { let b = fs.readFileSync(at(`tales_${w}.pack`)); if (b[0] === 0x1f) b = zlib.gunzipSync(b); return read(new Uint8Array(b)); };
const sums = q => { const s = []; for (let i = 0; i < q.v; i++) s.push(q.W[i * 4] + q.W[i * 4 + 1] + q.W[i * 4 + 2] + q.W[i * 4 + 3]); return s; };
for (const w of ['shuo', 'una']) /* Eira has a painted smile and closed eyes of her own: art/sky/eira_face.py */ test(`${w}: the same shape, and corners of the mouth that can move`, () => {
  const { extras, parts } = pack(w), old = pack(w).parts, bone = extras.bones.human.findIndex(b => b[0] === 'smile'); smiles(extras, parts);
  for (const k in parts) { for (const c of ['P', 'N', 'U', 'C', 'I']) if (parts[k][c]) assert.deepEqual(parts[k][c], old[k][c], `${k} ${c}`); assert.deepEqual(sums(parts[k]), sums(old[k])); }
  const q = parts[w]; let n = 0; for (let i = 0; i < q.J.length; i++) if (q.J[i] === bone && q.W[i]) n++; assert.ok(n > 8, `${n} corners`);
  assert.ok(fs.statSync(at(`tales/lid_${w}.webp`)).size < 20000);
});
test('Eira keeps the face of her own, nothing is hung on her', () => { const { extras, parts } = pack('eira'), old = pack('eira').parts; assert.equal(FREE.eira, undefined); assert.equal(extras.folk.eira.face, 'fair'); smiles(extras, parts); assert.deepEqual(parts.eira.J, old.eira.J); assert.deepEqual(parts.eira.W, old.eira.W); });
test('the closed eyes lie in an empty corner of her picture', () => {
  for (const w in FREE) { const { parts } = pack(w), [x0, y0] = FREE[w], m = 8, box = [x0 - m, y0 - m, x0 + 256 + m, y0 + 96 + m];
    for (const k in parts) { const { U, I } = parts[k]; if (!U || !I) continue; for (let i = 0; i < I.length; i += 3) { const T = [0, 1, 2].map(j => [U[I[i + j] * 2] / 65535 * 1024, U[I[i + j] * 2 + 1] / 65535 * 1792]);
      const axes = [[1, 0], [0, 1], ...[0, 1, 2].map(j => { const a = T[j], b = T[(j + 1) % 3]; return [b[1] - a[1], a[0] - b[0]]; })], C = [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]], span = (l, a) => { const v = l.map(p => p[0] * a[0] + p[1] * a[1]); return [Math.min(...v), Math.max(...v)]; };
      assert.ok(axes.some(a => { const p = span(T, a), q = span(C, a); return p[1] <= q[0] || q[1] <= p[0]; }), `${w} ${k}: triangle ${i / 3} looks there`); } } }
});
test('she smiles in your arms, while she waves and when somebody asks, and never by herself', () => {
  assert.equal(wants({ move: 'idle', t: 1 }, 'open'), 0); assert.equal(wants({ move: 'walk', t: 1 }, 'happy'), 0); assert.ok(wants({ cradle: {}, move: 'held', t: 9 }, 'open') > 0); assert.equal(wants({ move: 'wave', t: 1 }, 'open'), 1); assert.equal(wants({ move: 'wave', t: 3 }, 'open'), 0); assert.equal(wants({ move: 'idle', t: 1 }, 'soft'), 1);
});
