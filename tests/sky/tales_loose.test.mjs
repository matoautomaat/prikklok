// What is loose on somebody (web/sky/echo/tales/loose.js): the shapes stay as they were, only the bones of some corners change.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { read } from '../../web/sky/echo/folk_draw.js'; import { loosen, LOOSE, lock, width } from '../../web/sky/echo/tales/loose.js';
const pack = w => { let b = fs.readFileSync(new URL(`../../web/sky/assets/tales_${w}.pack`, import.meta.url)); if (b[0] === 0x1f) b = zlib.gunzipSync(b); return read(new Uint8Array(b)); };
const count = (p, k) => { let n = 0; for (let i = 0; i < p.J.length; i++) if (p.J[i] === k && p.W[i]) n++; return n; };
for (const w of ['sable', 'neris', 'shuo', 'juno', 'eira', 'elowen', 'maud', 'samira', 'una', 'tove', 'orin', 'kael', 'vesperman']) test(`${w}: every corner still hangs on its bones for the whole`, () => {
  const { extras, parts } = pack(w), was = parts[w].P.slice(), I = Object.fromEntries(extras.bones.human.map((b, i) => [b[0], i])); loosen(extras, parts); const p = parts[w];
  assert.deepEqual(p.P, was); for (const k in parts) { const q = parts[k]; for (let i = 0; i < q.v; i++) { let s = 0; for (let j = 0; j < 4; j++) s += q.W[i * 4 + j]; assert.ok(s >= 251 && s <= 259, `${k} ${i}: ${s}`); } }
  assert.ok(count(p, I.smile) > 8, 'corners of the mouth'); if (LOOSE[w]?.hair) assert.ok(count(p, I.t1) > 100 && count(p, I.t3) > 50 && count(p, I.h2) > 100); if (LOOSE[w]?.hem) assert.ok(count(p, I.t1) > 20); if (LOOSE[w]?.sword) for (const k of [w, w + '~']) { const n = count(parts[k], I.x2); assert.ok(n > 40 && n < 200, `${k} sword ${n}`); }
});
test('long hair never flies up and is never still', () => {
  const P = { vx: 0, vz: 0, life: 0 }; let moved = 0, last = 0; for (let i = 0; i < 600; i++) { P.life = i / 30; P.vz = i > 300 ? 8 : 0; for (let j = 0; j < 4; j++) for (const up of [0, 1]) { const o = lock(P, j, 1, 0.6, 0, 0, up); assert.ok(o[0] > -0.5 && o[0] < 1.6 && Math.abs(o[1]) < 0.6); if (j === 3 && !up) { moved += Math.abs(o[0] - last); last = o[0]; } } } assert.ok(moved > 1); assert.equal(width(3, 0), 1); });
