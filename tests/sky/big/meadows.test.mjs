// The bank round Bellwater is ground (tests/sky/rim_walk.test.mjs); 'hedge' here is the low edge at its far side.
// The high meadows of big Bellwater end so far from the hedge, or at such rock, that nobody who walks or jumps outwards comes on or over the hedge and off the world.
// The headlands at the ends of three ridges (HEADS in bellwater_land.js) do touch the hedge: there the last test sees that you cannot get up on them.
// Every two degrees, from every high piece that comes near the rim: walking, and with a double jump from the very edge. And no gaps to fall through on the low lawn. node --test tests/sky/big/meadows.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { moor } from '../../../web/sky/places/wharf.js'; import { makeCourse } from '../../../web/sky/places/bellwater.js'; import { createRace, newRunner, DT } from '../../../web/sky/sim.js';
const { sin, cos, PI, hypot, round } = Math, C = makeCourse({ level: 1 }); C.late?.(); moor(C); const T = C.turtle;
const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false }, fresh = JSON.stringify(p);
const lawn = (x, z) => { let y = -99; for (const s of C.near(x, z)) if (s.kind === 'land' && !s.gone && !s.wall && s.name !== 'moss' && !/^spire/.test(s.name || '') && s.sd(x, z) < 0) y = Math.max(y, s.top(x, z)); return y; };
const rim = (x, z) => C.near(x, z).some(s => s.edge && s.sd(x, z) < 0), at = (a, r) => [T.x + sin(a) * r, T.z + cos(a) * r];
// where does he end? 'off' the world, 'on' the hedge, or '' (he stands somewhere on the land)
export function go(x, z, a, edge, jump) {
  for (const k in p) if (!(k in JSON.parse(fresh))) delete p[k]; Object.assign(p, JSON.parse(fresh)); const y = lawn(x, z); Object.assign(p, { x, y: y + .05, z, last: { x, y, z }, ground: null }); I.x = I.z = 0; I.jump = false; for (let i = 0; i < 12; i++) W.step({ me: I });
  I.x = sin(a); I.z = cos(a); let left = 0, t = 0; for (; t < 7; t += DT) { const r = hypot(p.x - T.x, p.z - T.z); if (jump) { if (!left && r > edge - .6) left = t || DT; const u = left ? t - left : -1; I.jump = u >= 0 && u < .2 || u > .38 && u < .6; } W.step({ me: I }); if (p.y < -5 || p.stun > 0 && p.y < -3) return 'off'; if (p.ground?.edge && p.y > -3) return 'on'; }
  return '';
}
const head = (x, z) => C.lands.some(s => /head$/.test(s.part) && s.sd(x, z) < 0), high = (x, z) => lawn(x, z) > 4 && !head(x, z);
const edges = []; for (let d = 0; d < 360; d += 2) { const a = d * PI / 180; let H = 0, wall = 0; for (let r = 20; r < 300 && !wall; r += .5) { const [x, z] = at(a, r); if (rim(x, z)) wall = r; if (high(x, z)) H = r; } // the meadow may lie over the foot of the hedge
  for (let r = wall; wall && r < wall + 12; r += .5) if (high(...at(a, r))) H = r; if (!wall || H < wall - 75) continue; const y = lawn(...at(a, H)); let from = H; while (from > H - 9 && Math.abs(lawn(...at(a, from - .5)) - y) < 1.6) from -= .5; edges.push({ d, a, H, y, from, wall }); }

for (const [how, jump] of [['walking', false], ['jumping', true]]) test(`${how} outwards from every high meadow you never come on or over the hedge`, () => {
  const bad = []; for (const e of edges) for (const turn of [0, -.5, .5]) { const [x, z] = at(e.a, e.from), r = go(x, z, e.a + turn, e.H, jump); if (r) { bad.push(`${e.d} degrees (${round(x)}, ${round(e.y)}, ${round(z)}), ${(e.wall - e.H).toFixed(1)} m to the edge: ${r}`); break; } }
  assert.ok(edges.length > 90, edges.length + ' edges'); assert.ok(!bad.length, `${bad.length} of ${edges.length}:\n${bad.join('\n')}`);
});
test('from its ridge you cannot get up on a headland, walking or jumping', () => {
  let n = 0; for (const s of C.lands.filter(s => s.ridge && !/head$/.test(s.part))) for (const h of C.lands.filter(q => /head$/.test(q.part))) for (let x = s.x0; x < s.x1; x += 2) for (let z = s.z0; z < s.z1; z += 2) { if (s.sd(x, z) > -1.5 || head(x, z) || h.sd(x, z) > 6) continue; const a = Math.atan2(h.x - x, h.z - z);
    for (const jump of [false, true]) for (const edge of [0, 1, 2, 3, 4]) { n++; assert.equal(go(x, z, a, hypot(x - T.x, z - T.z) + edge, jump), '', `${h.part} from (${x}, ${z})`); assert.ok(p.y < h.y - 2, `up on ${h.part} from (${x}, ${z})`); } }
  assert.ok(n > 100, n + ' tries');
});
test('no gap between lawn and moss', () => { const bad = []; for (let d = 0; d < 360; d += 1) { const a = d * PI / 180; let wall = 0, inside = 0; for (let r = 60; r < 300 && !wall; r += .25) { const [x, z] = at(a, r); if (rim(x, z)) wall = r; } if (!wall) continue;
  for (let r = wall - 30; r < wall; r += .25) { const [x, z] = at(a, r); let y = -99; for (const s of C.near(x, z)) if (s.sd && !s.gone && s.sd(x, z) < 0) y = Math.max(y, s.top(x, z)); if (y > -4.2) inside = r; else if (inside) { bad.push(`${d} degrees at ${r} (${round(x)}, ${round(z)})`); break; } } } assert.ok(!bad.length, bad.length + ': ' + bad.join('; ')); });
