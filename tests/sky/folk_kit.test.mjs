// WOLKENTUIN: the people of the castle, the fair and the haunted house (art/sky/folk.py) and the trainers. Light enough, and do their faces really move?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { MOODS, FACES, LOOKS } from '../../web/sky/echo/folk_moves.js';

const A = new URL('../../web/sky/assets/', import.meta.url), size = n => statSync(new URL(n, A)).size, open = n => { const b = gunzipSync(readFileSync(new URL(n + '.pack', A))), k = b.readUInt32LE(4); return [JSON.parse(b.subarray(8, 8 + k)), b.subarray(8 + k)]; };
const [H, B] = open('folk'), [T] = open('trainers'), PEOPLE = ['princess', 'knight', 'knight1', 'knight2', 'keeper', 'keeper1', 'keeper2', 'visitor0', 'visitor1', 'visitor2', 'visitor3', 'butler', 'lady'], LOOSE = ['eyes', 'joy', 'smile', 'talk', 'brow'];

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
test('the real figures: the pieces of the face stay on the head, they blink, and a happy face swaps the eyes for arches', async () => {
  const { register } = await import('node:module'); register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s.endsWith('/fetch.js') ? { url: 'data:text/javascript,' + encodeURIComponent("import { readFileSync } from 'node:fs'; export const bytes = async u => readFileSync(new URL(u)), picture = async () => ({ width: 4, height: 4 }), once = () => {}, sheet = u => ({ url: u, q: 1 });"), shortCircuit: true } : n(s, c); }`));
  const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createFolk } = await import('../../web/sky/echo/folk.js'), { NB, ROW } = await import('../../web/sky/echo/folk_draw.js'); assert.equal(NB, H.extras.bones.human.length); assert.equal(ROW, NB * 4 + 16);
  const camera = new THREE.PerspectiveCamera(50, 1.5, 0.1, 200); camera.position.set(0, 1.4, 4); camera.updateMatrixWorld(); const look = { tier: 'medium', shades: new Set(), toon: () => new THREE.MeshLambertMaterial() }, F = await createFolk({ w: { scene: new THREE.Scene(), look, camera }, look, kinds: ['princess', 'knight', 'visitor', 'keeper', 'lady', 'butler'] });
  const at = Object.fromEntries(H.extras.bones.human.map((b, i) => [b[0], i])); const rows = F.D.rows; assert.ok(rows.length); // (the picture for the card only has who is drawn: card_bytes.test.mjs)
  const m = (P, b) => rows.subarray(P.slot * ROW * 4 + at[b] * 16, P.slot * ROW * 4 + at[b] * 16 + 16), put = (M, p) => [0, 1, 2].map(i => M[i] * p[0] + M[4 + i] * p[1] + M[8 + i] * p[2] + M[12 + i]), tall = M => Math.hypot(M[4], M[5], M[6]), run = s => { for (let i = 0; i < s * 60; i++) F.update(1 / 60); };
  for (const [kind, variant] of [['princess', 0], ['knight', 0], ['knight', 1], ['knight', 2], ['visitor', 0], ['visitor', 2], ['visitor', 3], ['keeper', 0], ['keeper', 1], ['keeper', 2], ['lady', 0], ['butler', 0]]) {
    const a = F.make(kind, { variant }), name = kind + variant; a.set(0.3, 0, 0, 0.4); a.look(1, 1.5, 4); run(1); const rest = H.extras.folk[a.kindKey].rest; let low = 9, high = 0;
    for (let i = 0; i < 60 * 9; i++) { F.update(1 / 60); const e = tall(m(a, 'eyes')) / tall(m(a, 'head')); low = Math.min(low, e); high = Math.max(high, e); for (const b of ['eyes', 'smile', 'brow']) { const M = m(a, b); if (tall(M) < 0.02) continue; const p = put(M, rest[at[b]]), q = put(m(a, 'head'), rest[at[b]]); assert.ok(Math.hypot(...p.map((v, k) => v - q[k])) < 0.012, `${name}: ${b} is ${Math.hypot(...p.map((v, k) => v - q[k])).toFixed(3)} m off the head`); } }
    assert.ok(low < 0.15 && high > 0.85, `${name} blinks: ${low.toFixed(2)}..${high.toFixed(2)}`);
    a.mood('happy'); run(0.7); a.play('idle'); assert.ok(tall(m(a, 'eyes')) < 0.01 && tall(m(a, 'joy')) > 0.5, name + ' happy'); a.mood('open'); run(0.7); assert.ok(tall(m(a, 'joy')) < 0.01, name + ' no arches any more');
    a.talk(true); let open = 0; for (let i = 0; i < 120; i++) { F.update(1 / 60); const t = tall(m(a, 'talk')) > 0.05, s = tall(m(a, 'smile')) > 0.05; assert.ok(t !== s, name + ': one mouth'); if (t) open++; } assert.ok(open > 15 && open < 118, name + ' talks: ' + open); a.remove();
  }
  F.dispose?.();
});
test('knights and stall keepers are three different people, and each has a body of its own in the pack', () => {
  for (const k of ['knight', 'keeper']) { assert.equal(LOOKS[k].each.length, 3); const rest = [k, k + '1', k + '2'].map(n => JSON.stringify(H.extras.folk[n].rest)); assert.equal(new Set(rest).size, 3, k); }
});
