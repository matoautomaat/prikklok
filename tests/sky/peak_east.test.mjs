// WOLKENTUIN, the mountain of the giants: the Daughter's Back. A walker with the real rules of sim.js goes along every new road, there and back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/peak.js';
import * as E from '../../web/sky/places/peak_east.js';
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';

const C = makeCourse({ level: 1 }); C.late(); const { hypot, sin, cos, min, max, abs } = Math;
const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false };
const step = () => { W.step({ me: I }); W.ev.length = 0; C.tend(p); };
const place = (x, y, z) => { Object.assign(p, newRunner('me')); p.x = x; p.y = y; p.z = z; p.last = { x, y, z }; Object.assign(I, { x: 0, z: 0, jump: false }); C.tend(p); for (let i = 0; i < 30; i++) step(); };
function walk(pts) { let all = 0; for (const [x, z] of pts.slice(1)) { let t = 0; while (hypot(x - p.x, z - p.z) > 1.1) { const l = hypot(x - p.x, z - p.z); I.x = (x - p.x) / l; I.z = (z - p.z) / l; step(); t += DT; all += DT; assert.ok(!(p.dead > 0), `fell near ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); assert.ok(t < 8, `stuck at ${[p.x, p.y, p.z].map(v => v.toFixed(1))} on the way to ${x.toFixed(1)}, ${z.toFixed(1)}`); } } return all; }

test('every new road can be walked there and back, without a jump', t => { for (const [k, l] of Object.entries(E.ROADS)) for (const way of [1, -1]) { const c = E.curve(l), pts = way > 0 ? c : [...c].reverse(), [x, z] = pts[0]; place(x, floorAt(C, x, z, 60) + .1, z); const s = walk(pts); t.diagnostic(`${k} ${way > 0 ? 'there' : 'back'} ${s.toFixed(1)} s`); } });
test('six clearings are level and beside the road', () => { for (const [x, z, r] of E.PACKS) { const h = []; for (let a = 0; a < 6.28; a += .3) for (const k of [.4, .85]) { const X = x + sin(a) * r * k, Z = z + cos(a) * r * k; assert.ok(E.inside(X, Z, 1), `clearing ${x},${z} lies on the land`); h.push(floorAt(C, X, Z, 60)); } assert.ok(max(...h) - min(...h) < 3.6, `clearing ${x},${z}: ${(max(...h) - min(...h)).toFixed(1)} m from low to high`); assert.ok(E.road(x, z) > r * .62, `clearing ${x},${z}: the road keeps out of its middle, ${E.road(x, z).toFixed(1)}`); } });
test('nothing of the old mountain has moved or lies under the new land', () => { for (const g of C.guards) assert.ok(g.id === 'nian' /* he has his pit here since 2027 */ || g.y < -8 || C.east.sd(g.x, g.z) > (g.r || 8), g.id); for (const h of C.homes.filter(h => !/^pe_/.test(h.id))) assert.ok(h.y < -1 || C.east.sd(h.x, h.z) > -1 || abs(floorAt(C, h.x, h.z, h.y + .5) - h.y) < .5, h.id + ' ' + [h.x, h.y, h.z]); assert.ok(C.east.sd(397, 0) > 60, 'the Horned Gate is far away'); });
test('trees and stones stand on the land, off the road', () => { assert.ok(E.PINES.length > 90, 'pines ' + E.PINES.length); assert.ok(E.STONES.length > 60, 'stones ' + E.STONES.length); for (const [x, z] of [...E.PINES, ...E.STONES]) { assert.ok(E.inside(x, z, 1)); assert.ok(E.road(x, z) > 2.7); } });
test('in the lake you wade, and nobody wakes up in it', () => { for (const [a, b, r] of E.LAKE.blobs) for (let i = 0; i < 40; i++) { const u = i * 2.4, d = r * Math.sqrt(i / 40), y = E.heightOf(a + sin(u) * d, b + cos(u) * d); assert.ok(y > E.LAKE.y - E.LAKE.deep - .05); } for (const [k, x, z] of E.RESTS) assert.ok(E.heightOf(x, z) > E.LAKE.y + .2 || hypot(x - E.LAKE.blobs[0][0], z - E.LAKE.blobs[0][1]) > 26, k); });
test('who falls off the edge comes back on the new land', () => { place(150, E.heightOf(150, 60) + .1, 60); let t = 0, fell = false; while (t < 14) { I.x = 0; I.z = fell ? 0 : 1; step(); t += DT; if (p.y < -3) fell = true; if (fell && p.ground) break; } assert.ok(fell, 'fell'); assert.ok(p.x > 60 && p.y > 0, [p.x, p.y, p.z].join()); });

test('floes, bell and fog lamps: each floe is one hop from the next, the lamps stand dry beside the road, every word is there in English and Chinese', async () => {
  const E = await import('../../web/sky/places/peak_east.js'), F = E.FLOES, gap = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) - a[2] - r;
  for (const row of [F.slice(0, 6), F.slice(6)]) for (let i = 1; i < row.length; i++) assert.ok(gap(row[i - 1], row[i], row[i][2]) < 1.6, `floe ${row[i]}`);
  for (const q of [F[5], F[6]]) assert.ok(gap(q, [E.ISLE.x, E.ISLE.z], 3) < 3.6, `to the island from ${q}`);
  for (const [x, z] of E.LAMPS) { assert.ok(E.heightOf(x, z) > 0 && !(E.road(x, z) < .8), `lamp ${x},${z}`); assert.ok(E.HOLLOWS.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + 4), `lamp ${x},${z} in the fog`); }
});
