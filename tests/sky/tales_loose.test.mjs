// What is loose on somebody (web/sky/echo/tales/loose.js): the shapes stay as they were, only the bones of some corners change.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { read } from '../../web/sky/echo/folk_draw.js'; import { loosen, LOOSE, lock, width } from '../../web/sky/echo/tales/loose.js';
const pack = w => { let b = fs.readFileSync(new URL(`../../web/sky/assets/tales_${w}.pack`, import.meta.url)); if (b[0] === 0x1f) b = zlib.gunzipSync(b); return read(new Uint8Array(b)); };
const count = (p, k) => { let n = 0; for (let i = 0; i < p.J.length; i++) if (p.J[i] === k && p.W[i]) n++; return n; };
for (const w of ['sable', 'neris', 'shuo', 'juno', 'eira', 'elowen', 'maud', 'samira', 'una', 'tove', 'orin', 'kael', 'vesperman']) test(`${w}: every corner still hangs on its bones for the whole`, () => {
  const { extras, parts } = pack(w), was = parts[w].P.slice(), I = Object.fromEntries(extras.bones.human.map((b, i) => [b[0], i])); loosen(extras, parts); const p = parts[w];
  assert.deepEqual(p.P, was); for (const k in parts) { const q = parts[k]; for (let i = 0; i < q.v; i++) { let s = 0; for (let j = 0; j < 4; j++) s += q.W[i * 4 + j]; assert.ok(s >= 251 && s <= 259, `${k} ${i}: ${s}`); } }
  if (LOOSE[w]?.hair) assert.ok(count(p, I.t1) > 100 && count(p, I.t3) > 50 && count(p, I.h2) > 100); if (w === 'una') for (const k of [w, w + '~']) { const n = count(parts[k], I.x2); assert.ok(n > 150 && n < 1200, `${k} arrows ${n}`); assert.equal(count(parts[k], I.x1), 0); }
  if (w === 'shuo') for (const k of [w, w + '~']) { const n = count(parts[k], I.x2), m = count(parts[k], I.x1); assert.ok(n > 40 && n < 200, `${k} sword ${n}`); assert.ok(m > 200 && m < 1000, `${k} helmet ${m}`); }
});
test('long hair never flies up and is never still', () => {
  const P = { vx: 0, vz: 0, life: 0 }; let moved = 0, last = 0; for (let i = 0; i < 600; i++) { P.life = i / 30; P.vz = i > 300 ? 8 : 0; for (let j = 0; j < 4; j++) for (const up of [0, 1]) { const o = lock(P, j, 1, 0.6, 0, 0, up); assert.ok(o[0] > -0.5 && o[0] < 1.6 && Math.abs(o[1]) < 0.6); if (j === 3 && !up) { moved += Math.abs(o[0] - last); last = o[0]; } } } assert.ok(moved > 1); assert.equal(width(3, 0), 1); });
test('Sable and Lin Shuo: the hands hang on their arms, not on the skirt', () => {
  for (const [w, sides] of [['sable', ['r', 'l']], ['shuo', ['r', 'l']]]) { const { extras, parts } = pack(w), N = extras.bones.human.map(b => b[0]); loosen(extras, parts); const R = extras.folk[w].rest, I = Object.fromEntries(N.map((n, i) => [n, i]));
    for (const key of [w, w + '~']) for (const s of sides) { const q = parts[key], f = R[I['fi' + s]]; let n = 0; for (let i = 0; i < q.v; i++) { if (Math.hypot(...f.map((v, c) => v - q.P[i * 3 + c])) > 0.05) continue; let a = 0; for (let j = 0; j < 4; j++) if (/^(fa|ha|fi|x)/.test(N[q.J[i * 4 + j]])) a += q.W[i * 4 + j]; n++; assert.ok(a > 250, `${key} ${s} point ${i}`); } assert.ok(n > 10, `${key} ${s} ${n}`); }
    for (const [a, b] of [['ual', 'uar'], ['fal', 'far']]) assert.ok(R[I[a]][0] > 0 && R[I[b]][0] < 0); }
});
