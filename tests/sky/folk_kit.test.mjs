// WOLKENTUIN: the people of the castle, the fair and the haunted house (art/sky/folk.py) and the trainers. Light enough, and do their faces really move?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MOODS, FACES, LOOKS } from '../../web/sky/echo/folk_moves.js';

const A = new URL('../../web/sky/assets/', import.meta.url), size = n => statSync(new URL(n, A)).size, open = n => { const b = gunzipSync(readFileSync(new URL(n + '.pack', A))), k = b.readUInt32LE(4); return [JSON.parse(b.subarray(8, 8 + k)), b.subarray(8 + k)]; };
const [H, B] = open('folk'), [T] = open('trainers'), PEOPLE = ['princess', 'knight', 'keeper', 'visitor0', 'visitor1', 'visitor2', 'visitor3', 'butler', 'lady'], LOOSE = ['eyes', 'joy', 'smile', 'talk', 'brow'];

test('near at most 5000 triangles, far at most 900 (the dragon is no person)', () => { for (const h of [H, T]) for (const [n, , f] of h.parts) if (!n.startsWith('dragon')) assert.ok(n.endsWith('~') ? f <= 900 : f <= 5000, `${n}: ${f}`); });
test('all people together are at most a quarter heavier than on 23 December', () => {
  const now = ['crowd', 'village', 'trainers', 'folk'].reduce((s, n) => s + size(n + '.pack') + size(n + '.webp'), 0); assert.ok(now < (531657 + 280884 + 509816 + 268386 + 379771 + 267038 + 215717 + 290278) * 1.25, String(now));
});
test('every person has a face of loose pieces: near all five hang on their own bone, and those bones belong to the head', () => {
  const bones = H.extras.bones.human, at = Object.fromEntries(bones.map((b, i) => [b[0], i])); assert.equal(bones.length, 41); for (const n of LOOSE) assert.equal(bones[at[n]][1], at.head, n);
  const nv = H.parts.reduce((s, p) => s + p[1], 0), nf = H.parts.reduce((s, p) => s + p[2], 0) * 3, o = nf * 2 + nv * 11 * 2, n = nv * 4, z = i => { const v = B[o + i] + 256 * B[o + n + i]; return v & 1 ? -(v + 1) / 2 : v / 2; }; let a = 0; // where the bones of all points are written (folk.py, write)
  for (const [name, v] of H.parts) { const used = new Set(); for (let k = 0; k < 4; k++) { let s = 0; for (let i = 0; i < v; i++) { s += z(a + k * v + i); used.add(s); } } a += v * 4; const w = name.replace('~', ''); assert.equal(!!H.extras.folk[w].face, PEOPLE.includes(w), w); if (PEOPLE.includes(name)) for (const b of LOOSE) assert.ok(used.has(at[b]), name + ' has no ' + b); }
});
test('every mood the moves ask for is a face, and a mouth is a smile or open, never both', () => {
  const src = readFileSync(new URL('../../web/sky/echo/folk_moves.js', import.meta.url), 'utf8'), asked = new Set([...src.matchAll(/P\.face = ([^;]+);/g)].flatMap(m => [...m[1].matchAll(/'([a-z]+)'/g)].map(q => q[1]))); assert.ok(asked.size > 3);
  for (const m of asked) assert.ok(MOODS[m], m); for (const [k, m] of Object.entries(MOODS)) { assert.equal(m.length, 7, k); assert.ok(m[0] > 0 && m[0] <= 1.2, k); assert.ok(m[1] === 0 || m[1] === 1, k); }
  for (const f of Object.values(FACES)) for (const m of asked) assert.ok(f.cells[m] !== undefined || f.cells.open === 0, m); assert.deepEqual(Object.keys(FACES).sort(), ['imp', 'lantern']); assert.ok(LOOKS.princess && LOOKS.visitor);
});
