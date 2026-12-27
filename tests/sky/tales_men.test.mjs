// The three men of the demon castle: small enough for a phone, skin that looks outward, and every move gives whole numbers and says where the hands are.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { read } from '../../web/sky/echo/folk_draw.js'; import { LOOKS, MOVES, LONG, G } from '../../web/sky/echo/folk_moves.js'; import { packOf } from '../../web/sky/echo/tales/looks.js'; import { MEN } from '../../web/sky/echo/tales/men.js';
const DIR = new URL('../../web/sky/assets/', import.meta.url), near = (a, b, d) => Math.abs(a - b) < d;
for (const w of Object.keys(MEN)) {
  test(`${w}: 14 000 triangles close by, 7 000 far away, in a small box`, () => {
    let b = fs.readFileSync(new URL(`tales_${w}.pack`, DIR)); if (b[0] === 0x1f) b = zlib.gunzipSync(b); const { parts } = read(new Uint8Array(b)), tri = p => p.I.length / 3; assert.equal(packOf(w), 'tales_' + w); assert.ok(LOOKS[w]);
    assert.ok(tri(parts[w]) > 9000 && tri(parts[w]) <= 14000, `near ${tri(parts[w])}`); assert.ok(tri(parts[w + '~']) <= 7000, `far ${tri(parts[w + '~'])}`); assert.ok(fs.statSync(new URL(`tales_${w}.pack`, DIR)).size < 130e3); assert.ok(fs.statSync(new URL(`tales_${w}.webp`, DIR)).size < 400e3); assert.ok(fs.statSync(new URL(`tales_${w}_s.webp`, DIR)).size < 200e3);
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
