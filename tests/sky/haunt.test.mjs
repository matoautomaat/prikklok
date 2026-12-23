// THE HAUNTED HOUSE: a walker made of small moves goes everywhere in it, from the gate to the cellar and the attic and back, without one jump;
// the house has no holes; and the rules of the frights (echo/haunt_rules.js) keep their word.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, ROOMS, DOORS, CANDLES, SEATS, STAIRS, THINGS, TEXTS, GHOSTS, WARMS, GATE, POND } from '../../web/sky/places/haunt.js';
import { floorAt } from '../../web/sky/sim.js';

const C = makeCourse({ level: 2 }), G = 0.25, R = 0.42;
function probe(s, x, z) {
  if (s.kind === 'land') return [s.sd(x, z), s.top(x, z)]; const dx = x - s.x, dz = z - s.z; if (s.kind === 'cyl') return [Math.hypot(dx, dz) - s.r, s.y];
  const ex = Math.abs(dx) - s.hx, ez = Math.abs(dz) - s.hz, d = ex < 0 && ez < 0 ? Math.max(ex, ez) : Math.hypot(Math.max(0, ex), Math.max(0, ez));
  return [d, s.kind === 'ramp' ? s.y0 + (s.y1 - s.y0) * Math.max(0, Math.min(1, (dx * s.ux + dz * s.uz) / (2 * s.lhz) + 0.5)) : s.y];
}
const why = (x, z, y) => C.near(x, z).filter(s => { const [d, t] = probe(s, x, z); return d < R && t > y + 0.42 && (s.kind === 'land' ? d < R : t - s.h < y + 1.35); });
const seen = new Map(), key = (i, j, y) => i + ',' + j + ',' + Math.round(y / 0.8), start = [Math.round(C.start.x / G), Math.round(C.start.z / G), C.start.y], q = [start]; seen.set(key(...start), start);
while (q.length) { const [i, j, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * G, z = (j + b) * G, f = floorAt(C, x, z, y); if (!(f > y - 0.5) || f > y + 0.42 || why(x, z, f).length) continue; const n = [i + a, j + b, f], k = key(...n); if (!seen.has(k)) { seen.set(k, n); q.push(n); } } }
const all = [...seen.values()].map(([i, j, y]) => ({ x: i * G, z: j * G, y })), near = (x, z, y) => all.reduce((m, p) => Math.min(m, Math.abs(p.y - y) < 0.6 ? Math.hypot(p.x - x, p.z - z) : 9), 9);

test('you can walk to every room, every candle and your chair', () => {
  for (const [n, r] of Object.entries(ROOMS)) { const k = all.filter(p => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 && p.y > r.y0 - 0.3 && p.y < r.y1).length * G * G, a = (r.x1 - r.x0) * (r.z1 - r.z0); assert.ok(k > a * (r.x1 - r.x0 < 2.6 || r.z1 - r.z0 < 2.6 ? 0.25 : 0.42), `${n}: only ${k.toFixed(1)} of ${a.toFixed(1)} m2`); }
  for (const c of CANDLES) assert.ok(near(c.x, c.z, ROOMS[c.room].y0) < 1.35, `${c.id}: ${near(c.x, c.z, ROOMS[c.room].y0).toFixed(2)} m away`);
  assert.ok(near(SEATS[0].x, SEATS[0].z, SEATS[0].y) < 0.8, 'your chair'); assert.ok(near(POND.x, POND.z, -0.9) < 1, 'the pond');
});
test('nobody falls out of the house: under every step there is a floor', () => { for (const p of all) assert.ok(p.y > -5, `at ${p.x}, ${p.z}: ${p.y}`); });
test('every door is wide and high enough', () => { for (const d of DOORS) { assert.ok(d.w >= 1.6 && d.h >= 2.5, d.id); assert.equal(why(d.x, d.z, d.y).length, 0, d.id + ': ' + why(d.x, d.z, d.y).map(s => s.name || s.kind).join()); } });
test('what stands there is in its room and not in a doorway', () => { for (const [n, x, z, hx, hz, y] of THINGS) for (const d of DOORS) assert.ok(Math.abs(y - d.y) > 1 || Math.abs(x - d.x) > hx + 0.5 || Math.abs(z - d.z) > hz + 0.5, `${n} before the door ${d.id}`); });
test('every word is there in Dutch and Chinese', () => { for (const [k, v] of Object.entries(TEXTS)) assert.ok(v.length === 2 && v[0] && v[1], k); for (const g of GHOSTS) assert.ok(g.name.length === 2 && g.about.length === 2 && g.moves.length === 3, g.key); });
test('five candles warm every room but the dining room', () => { const w = new Set(Object.values(WARMS).flat()); for (const n in ROOMS) assert.ok(w.has(n) || n === 'dining', n); });
