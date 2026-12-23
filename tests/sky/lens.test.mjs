// The lens between the walls of Chen's Garden: it walks through the whole house, turns everywhere, and is never in or right at a wall,
// never on the other side of one, and never jumps. Only with the plan (places/resto_plan.js), so it is right for every size of the house.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../../web/sky/places/resto_plan.js';
import { solidsOf, wallsOf, roofsOf } from '../../web/sky/echo/resto_solids.js';
import { lensAt, clearOf, hit, MARGIN } from '../../web/sky/lens.js';

const flat = { x: 0, y: 0, z: 0, yaw: 0 }, lids = roofsOf(plan).filter(s => s.kind === 'box'), W = solidsOf([...wallsOf(plan), ...lids], flat).map(s => ({ ...s, cx: s.x, cy: s.y, cz: s.z })), EYE = plan.FLOOR + 1.3, BACK = 2.8, RISE = 0.6;
const free = (x, z, r = 0.42) => !W.some(s => s.cy - s.h < 1.4 && Math.hypot(s.r ? Math.max(0, Math.hypot(x - s.cx, z - s.cz) - s.r) : Math.max(0, Math.abs(x - s.cx) - s.hx), s.r ? 0 : Math.max(0, Math.abs(z - s.cz) - s.hz)) < r - 0.001);
const see = (x, z, yaw, o = {}) => { lensAt(W, x, EYE, z, yaw, RISE, BACK, o); o.x = x - Math.sin(yaw) * o.back; o.y = EYE + o.rise; o.z = z - Math.cos(yaw) * o.back; return o; };
const rooms = Object.entries(plan.ROOMS).map(([k, r]) => [k, r.box]);

test('hit: straight on, past it, and from too near', () => {
  const b = { kind: 'box', cx: 0, cz: 0, hx: 1, hz: 1 }; assert.equal(hit(b, 0, 5, 0, -1, 10, 0.25), 3.75); assert.equal(hit(b, 3, 5, 0, -1, 10, 0.25), 10); assert.equal(hit(b, 0, 1.1, 0, 1, 10, 0.25), 10); assert.ok(hit(b, 0, 1.1, 0, -1, 10, 0.25) < 0.05);
  const c = { kind: 'cyl', cx: 0, cz: 0, r: 1 }; assert.equal(hit(c, 0, 5, 0, -1, 10, 0.25), 3.75); assert.equal(hit(c, 0, 5, 0, 1, 10), 10);
});
test('anywhere in the house, looking any way: the lens is in the room, a quarter of a metre from everything', () => {
  let n = 0, small = 9, far = 0; for (const [k, [x0, z0, x1, z1]] of rooms) for (let x = x0 + 0.5; x < x1; x += 0.37) for (let z = z0 + 0.5; z < z1; z += 0.37) { if (!free(x, z)) continue; for (let i = 0; i < 24; i++) {
    const o = see(x, z, i * Math.PI / 12), c = clearOf(W, o.x, o.y, o.z), l = Math.hypot(o.back, o.rise); n++; if (o.back > 2.5) far++; small = Math.min(small, l);
    assert.ok(c > -0.02, `${k} ${x.toFixed(2)} ${z.toFixed(2)} ${i}: ${c.toFixed(3)}`); for (let u = 0.1; u < 1; u += 0.1) assert.ok(clearOf(W, x + (o.x - x) * u, EYE + o.rise * u, z + (o.z - z) * u, 0) > 0.05, 'nothing between you and the lens'); assert.ok(l > 0.9, `not in your head: ${k} ${x.toFixed(2)} ${z.toFixed(2)} ${i} ${l.toFixed(2)}`);
  } }
  assert.ok(n > 20000); assert.ok(far / n > 0.35, 'mostly there is room: ' + (far / n).toFixed(2)); console.log(`# ${n} looks, nearest ${small.toFixed(2)} m, wide ${(far / n * 100).toFixed(0)}%`);
});
test('turning round slowly and walking through every door: no jumps', () => {
  let most = 0, where = ''; const step = (a, b, w) => { const d = Math.abs(a.back - b.back); if (d > most) { most = d; where = w; } };
  for (const [k, [x0, z0, x1, z1]] of rooms) for (const [u, v] of [[0.5, 0.5], [0.25, 0.3], [0.8, 0.7]]) { const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v; if (!free(x, z)) continue; let was = see(x, z, 0); for (let a = 0.02; a < 6.3; a += 0.02) { const o = see(x, z, a); step(was, o, `turn ${k} ${x.toFixed(1)} ${z.toFixed(1)} ${a.toFixed(2)}`); was = o; } }
  for (const k in plan.DOORS) { const [x0, z0, x1, z1] = plan.DOORS[k], along = Math.abs(z1 - z0) < 0.01, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const way of [1, -1]) for (const off of [-0.3, 0, 0.3]) { const yaw = (along ? 0 : Math.PI / 2) + (way < 0 ? Math.PI : 0); let was = null; for (let s = -2.4; s < 2.4; s += 0.05) { const x = cx + (along ? off : s * way), z = cz + (along ? s * way : off); if (!free(x, z)) { was = null; continue; } const o = see(x, z, yaw); if (was) step(was, o, `door ${k} ${way} ${s.toFixed(2)}`); was = o; } } }
  console.log(`# most in one step ${most.toFixed(3)} m, ${where}`); assert.ok(most < 0.3, `${most.toFixed(2)} ${where}`);
});
