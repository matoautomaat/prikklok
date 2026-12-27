// The three men of the demon castle: small enough for a phone, skin that looks outward, and every move gives whole numbers and says where the hands are.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { read } from '../../web/sky/echo/folk_draw.js'; import { LOOKS, MOVES, LONG, G } from '../../web/sky/echo/folk_moves.js'; import { packOf } from '../../web/sky/echo/tales/looks.js'; import { MEN } from '../../web/sky/echo/tales/men.js';
const DIR = new URL('../../web/sky/assets/', import.meta.url), near = (a, b, d) => Math.abs(a - b) < d;
for (const w of Object.keys(MEN)) {
  test(`${w}: 14 000 triangles close by, 7 000 far away, in a small box`, () => {
    let b = fs.readFileSync(new URL(`tales_${w}.pack`, DIR)); if (b[0] === 0x1f) b = zlib.gunzipSync(b); const { parts } = read(new Uint8Array(b)), tri = p => p.I.length / 3; assert.equal(packOf(w), 'tales_' + w); assert.ok(LOOKS[w]);
    assert.ok(tri(parts[w]) > 9000 && tri(parts[w]) <= 14000, `near ${tri(parts[w])}`); assert.ok(tri(parts[w + '~']) <= 7000, `far ${tri(parts[w + '~'])}`); assert.ok(fs.statSync(new URL(`tales_${w}.pack`, DIR)).size < 140e3); assert.ok(fs.statSync(new URL(`tales_${w}.webp`, DIR)).size < 400e3); assert.ok(fs.statSync(new URL(`tales_${w}_s.webp`, DIR)).size < 200e3);
  });
  test(`${w}: every move`, () => {
    const names = ['idle', 'sit', 'ground', 'nod', 'bow', 'heart', 'wave', 'offer', 'shade', 'chin', 'kneel', 'knees', 'hands', 'rise', 'talk', ...(w === 'orin' ? ['blindfold'] : [])];
    for (const m of names) for (let t = 0; t < 5; t += 0.1) {
      const g = new Float64Array(60), P = { L: {}, seat: .46, size: 1, life: t, co: 1, si: 0 }; let hands = 0; const hand = (g, s, x, y, z, grip) => { hands++; assert.ok([x, y, z].every(Number.isFinite) && typeof grip === 'string', m); };
      MOVES[w].base(P, g, t, { hand }); if (m !== 'idle') { assert.equal(typeof MOVES[w][m], 'function', m); MOVES[w][m](P, g, t, { hand }); } assert.ok(hands >= 2 && g.every(Number.isFinite), m); if (P.knee) assert.ok(P.knee.length === 2 && P.knee.every(q => q.length === 4 && q.every(Number.isFinite)), m); assert.ok(near(g[G.lean], 0, 1), m);
    }
    for (const m of ['nod', 'heart', 'offer', 'rise', 'bow']) assert.ok(LONG[m] > 1, m);
  });
}
import { createLife, EVERY, LONG_ } from '../../web/sky/echo/tales/men_walk.js'; import { gunzipSync } from 'node:zlib';
for (const w of Object.keys(MEN)) test(`${w}: a near form of at most 9 000 triangles for a weak phone`, () => { let b = fs.readFileSync(new URL(`tales_${w}.pack`, DIR)); if (b[0] === 0x1f) b = gunzipSync(b); const { parts } = read(new Uint8Array(b)), n = parts[w + '-'].I.length / 3; assert.ok(n > 7000 && n <= 9000, `${n}`); });
const man = () => { const P = { x: 0, z: 0, move: 'idle', eye: null, log: [], look(x, y, z) { P.eye = x === null ? null : [x, y, z]; }, play(m, o) { P.move = m; P.log.push([m, !!o?.once]); } }; return P; };
const run = (id, sec, say, P = man()) => { const L = createLife(P, id, { rand: () => 0.5 }), r = []; for (let t = 0; t < sec; t += 0.1) r.push({ ...L.tick(0.1, say(t, P)), eye: P.eye }); return { P, r, L }; };
test('the small moves are there, as long as they say, and each belongs to its man', () => { for (const [w, l] of [['orin', ['stars']], ['kael', ['water']], ['vesperman', ['dust', 'gather']]]) for (const m of l) { assert.equal(LONG[m], LONG_[m]); for (let t = 0; t <= LONG[m]; t += 0.1) { const g = new Float64Array(60), P = { L: {}, seat: .46, size: 1, life: t, co: 1, si: 0 }; let n = 0; const hand = (g, s, x, y, z, grip) => { n++; assert.ok([x, y, z].every(Number.isFinite) && typeof grip === 'string'); }; MOVES[w].base(P, g, t, { hand }); MOVES[w][m](P, g, t, { hand }); assert.ok(n >= 2 && g.every(Number.isFinite)); } } });
test('Orin: stars only at night and when you stand, seldom, and he stops when you walk on', () => {
  const you = { x: 1.5, y: 0, z: 0 }; assert.equal(run('orin', 300, () => ({ you, still: true })).P.log.length, 0, 'by day'); assert.equal(run('orin', 300, () => ({ you, night: true })).P.log.length, 0, 'walking');
  const n = run('orin', 300, () => ({ you, still: true, night: true })).P.log.filter(q => q[0] === 'stars').length; assert.ok(n >= 2 && n <= 300 / EVERY.stars, `${n}`);
  const { P, r } = run('orin', 60, (t, P) => ({ you, still: !P.gone && !(P.gone = P.move === 'stars'), night: true })); assert.equal(P.move, 'idle'); assert.equal(r.at(-1).wait, false);
});
test('Kael: at the water he waits and turns to it, never far from you', () => {
  const you = { x: 1.5, y: 0, z: 0 }, { P, r } = run('kael', 60, () => ({ you, water: [0, 0, 3] })); assert.deepEqual(P.log[0], ['water', true]); const q = r.find(q => q.wait); assert.ok(Math.abs(q.yaw) < 1e-9);
  assert.equal(run('kael', 200, () => ({ you, water: [0, 0, 9] })).P.log.length, 0); const f = run('kael', 60, (t, P) => ({ you: { x: P.move === 'water' ? 9 : 1.5, y: 0, z: 0 }, water: [0, 0, 3] })); assert.equal(f.r.at(-1).wait, false);
});
test('Vesper tidies when you are away, looks up when you come; who is busy does nothing; nobody stares', () => {
  const far = { x: 9, y: 0, z: 0 }, l = run('vesperman', 120, () => ({ you: far })).P.log.map(q => q[0]); assert.ok(l.includes('dust') && l.includes('gather')); const n = run('vesperman', 60, () => ({ you: { x: 2, y: 0, z: 0 } })); assert.equal(n.P.log.length, 0); assert.ok(n.r.some(q => q.eye) && n.r.some(q => !q.eye));
  for (const w of Object.keys(MEN)) assert.equal(run(w, 200, () => ({ you: far, still: true, night: true, water: [0, 0, 1], busy: true })).P.log.length, 0); const s = run('orin', 60, () => ({ you: { x: 1, y: 0, z: 0 }, still: true })); assert.ok(s.r.some(q => q.eye) && s.r.slice(20).some(q => !q.eye));
});
