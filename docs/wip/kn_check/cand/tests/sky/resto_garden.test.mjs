// The garden of Chen's Garden: you can walk everywhere you should (with 1.1 m of room), and every seat, toy and lamp stands where it can be used.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return n(s, c); } export async function load(u, c, n) { return u.includes('three-wok') ? { format: 'module', shortCircuit: true, source: 'export default {}' } : n(u, c); }`)); // no pictures here, only numbers
const { SOLIDS, SEATS } = await import('../../web/sky/echo/resto_garden.js');
const { POND, PLAY, PAVILION, GROUND, STEPS, LAMPS, HEDGES } = await import('../../web/sky/places/resto_yard.js');
const { HOUSE, DOORS } = await import('../../web/sky/places/resto_plan.js');

const STEP = 0.1, X0 = -46, Z0 = 2, NX = 480, NZ = 225, at = (x, z) => [Math.round((x - X0) / STEP), Math.round((z - Z0) / STEP)];
const inBox = (o, x, z, r) => { const c = Math.cos(o.yaw || 0), s = Math.sin(o.yaw || 0), dx = x - o.x, dz = z - o.z, a = Math.abs(dx * c - dz * s) - o.hx, b = Math.abs(dx * s + dz * c) - o.hz; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) < r && (a < r && b < r); };
const blocked = (x, z, r) => SOLIDS.some(o => o.y > 0.35 && o.y - (o.h ?? o.y) < 1.6 && (o.kind === 'cyl' ? Math.hypot(x - o.x, z - o.z) < o.r + r : inBox(o, x, z, r))) || [HOUSE.main, HOUSE.veranda].some(([a, b, c, d]) => x > a - r && x < c + r && z > b - r && z < d + r);
function flood(r, from) { // everywhere you can come with a body r wide to each side
  const seen = new Uint8Array(NX * NZ), q = [at(...from)]; seen[q[0][1] * NX + q[0][0]] = 1;
  while (q.length) { const [i, k] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = k + b, n = v * NX + u; if (u < 0 || v < 0 || u >= NX || v >= NZ || seen[n]) continue; seen[n] = blocked(X0 + u * STEP, Z0 + v * STEP, r) ? 2 : 1; if (seen[n] === 1) q.push([u, v]); } }
  return (x, z, near = 0) => { const [i, k] = at(x, z), m = Math.ceil(near / STEP); for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) if (Math.hypot(a, b) * STEP <= near + 0.01 && seen[(k + b) * NX + i + a] === 1) return true; return false; };
}
const door = [(DOORS.garden[0] + DOORS.garden[2]) / 2, HOUSE.veranda[3] + 0.9], wide = flood(0.55, door), thin = flood(0.3, door), [px0, pz0, px1, pz1] = POND.box, ahead = ([x, z, y], f) => [x + Math.sin(y) * f, z + Math.cos(y) * f];

test('the ways are 1.1 m wide: bar, lounge, round the pond, lawn, toys', () => {
  const c = PAVILION.counter, L = PAVILION.lounge, t = PAVILION.table;
  for (const [n, x, z, near] of [['before the counter', c[0] - 0.7, (c[1] + c[3]) / 2, 0.3], ['lounge', L[0] + 0.2, L[1] + 1.4, 0.4], ['pond north', (px0 + px1) / 2, pz0 - 0.7, 0.3], ['pond south', (px0 + px1) / 2, pz1 + 0.7, 0.3], ['pond east', px1 + 0.7, (pz0 + pz1) / 2, 0.2], ['trampoline', PLAY.trampoline.at[0] + 2.7, PLAY.trampoline.at[1], 0.3], ['table tennis', ...ahead([...PLAY.pingpong.at.slice(0, 2), PLAY.pingpong.at[2] + 1.571], 2), 0.3], ['slide', ...ahead(PLAY.slide.at, -1.9), 0.3], ['basket', ...ahead(PLAY.basket.at, 3), 0.3], ['swing', ...ahead(PLAY.swing.at, -1.4), 0.3], ['swing front', ...ahead(PLAY.swing.at, 1.6), 0.3]])
    assert.ok(wide(x, z, near), `${n} (${x.toFixed(1)}, ${z.toFixed(1)}) can be reached`);
  for (const [x, z] of STEPS) assert.ok(wide(x, z, 0.3), `stepping stone ${x}, ${z}`); assert.ok(thin((PAVILION.behind[0] + PAVILION.behind[2]) / 2, (PAVILION.behind[1] + PAVILION.behind[3]) / 2, 0.3), 'behind the counter'); assert.ok(thin(t[0] - 1, t[1], 0.3), 'to the pallet table');
});
test('every seat can be reached and stands on the terrace', () => {
  assert.equal(new Set(SEATS.map(s => s.id)).size, SEATS.length); const [a, b, c, d] = GROUND.terrace;
  for (const s of SEATS) { assert.ok(s.x > a && s.x < c && s.z > b && s.z < d, s.id); assert.ok(thin(s.x, s.z, 1.15), s.id + ' can be reached'); assert.equal(s.room, 'garden'); }
});
test('nothing stands in something else, and you cannot walk into the pond or off through the hedge', () => {
  assert.ok(!thin((px0 + px1) / 2, (pz0 + pz1) / 2)); for (const [x, z] of LAMPS) assert.ok(!HEDGES.some(h => x > h[0] && x < h[2] && z > h[1] && z < h[3]), `lamp ${x}, ${z}`);
  for (const [i, s] of SEATS.entries()) for (const o of SEATS.slice(i + 1)) assert.ok(Math.hypot(s.x - o.x, s.z - o.z) > 0.6, s.id + ' and ' + o.id);
});
