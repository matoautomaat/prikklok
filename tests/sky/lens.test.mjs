// The lens between the walls of Chen's Garden: it walks through the whole house, turns everywhere, and is never in or right at a wall,
// never on the other side of one, and never jumps. Only with the plan (places/resto_plan.js), so it is right for every size of the house.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../../web/sky/places/resto_plan.js';
import { solidsOf, wallsOf, roofsOf } from '../../web/sky/echo/resto_solids.js';
import { lensAt, clearOf, hit, MARGIN } from '../../web/sky/lens.js';
import { nearDoor, inwards } from '../../web/sky/echo/resto_solids.js';
import { createCamera } from '../../web/sky/camera.js';
import { DT } from '../../web/sky/sim.js';
import { C, walker, through } from './resto_ground.mjs';
const walls = C.solids.filter(s => s.wall);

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
  console.log(`# most in one step ${most.toFixed(3)} m, ${where}`); assert.ok(most < 0.4, `${most.toFixed(2)} ${where}`);
});

// The real camera behind somebody who walks through the house (resto_ground.mjs), as resto.js holds it: what is it like for who plays?
const ROUTE = [[7, 1.5], [1.5, 1.5], [-1.5, 1.5], [-3.3, 0.7], [-3.4, -1.4], [-2.75, -3.6], [-2.75, -8], [-2.75, -3.6], [-5, -3.6], [-7.4, -2.6], [-7.3, 0.6], [-7.4, 2.4], [-9.1, 3], [-9.1, 5.4], [-9.2, 7.8], [-5.2, 8.3], [-2.75, 8.2], [-2.75, 5.6], [-2.75, 8.2], [-9.2, 8.4], [-9.1, 5.4], [-9.1, 3], [-11.2, 2.4]], OUT = [[-9.2, 8.4], [-12.6, 9.2], [-14.4, 10], [-14.4, 13.4], [-14.4, 10], [-12.6, 9.2], [-9.2, 8.4]], COOK = [[-9.1, 3], [-10.7, 2.5], [-11.6, 0.7], [-15.2, 0.64], [-17.2, 0.2], [-21.8, 0.2], [-23.2, 1], [-23.2, 3.4], [-23.2, 6], [-23.2, 3.4], [-23.2, 1], [-21.8, 0.2], [-17.2, 0.2], [-15.2, 0.64], [-11.6, 0.7]];
for (const [name, route] of [['every room', ROUTE], ['garden door', OUT], ['kitchen', COOK]]) for (const aspect of [0.46, 1.78]) test(`the real camera, ${name}, ${aspect < 1 ? 'phone' : 'computer'}: in the room, out of the walls, without a jerk`, () => {
  const lens = { position: { x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); } }, aspect, fov: 50, near: 0.2, lookAt(x, y, z) { this.at = [x, y, z]; }, updateProjectionMatrix() {} }, cam = createCamera(lens), o = walker(route[0]), p = o.p; let k = 0, room = null, first = true, was = null, tight = 9, close = 9, sum = 0, n = 0, jerk = 0, where = '', turned = 0, spin = '', near = '';
  cam.yaw = Math.atan2(route[1][0] - route[0][0], route[1][1] - route[0][1]);
  o.each = () => { const q = o.at; room = plan.inRoom(q.x, q.z, room ? 0.3 : -0.35); k = Math.max(0, Math.min(1, k + (room ? DT : -DT) / 0.45)); cam.indoors = inwards(cam.indoors, room, nearDoor(plan, q.x, q.z), DT); through.on = k > 0.3; cam.walls = C.near(p.x, p.z).length ? walls.filter(s => Math.abs(s.cx - p.x) - (s.r ?? s.hx) < 12 && Math.abs(s.cz - p.z) - (s.r ?? s.hz) < 12) : null;
    cam.follow(p, DT, { C, snap: first }); first = false; const e = lens.position, l = { x: e.x - p.x, y: e.y - p.y, z: e.z - p.z }, c = clearOf(cam.walls, e.x, e.y, e.z), yaw = cam.now.yaw; if (room && k === 1) { sum += Math.hypot(l.x, l.z); n++; const c2 = Math.hypot(l.x, l.y - 1.3, l.z); if (c2 < close) { close = c2; near = `${q.x.toFixed(2)}, ${q.z.toFixed(2)}`; } } if (c < tight) { tight = c; where = `${q.x.toFixed(2)}, ${q.z.toFixed(2)}`; }
    if (process.env.TRACE && was && (q.x.toFixed(1) + q.z.toFixed(1)).match(process.env.TRACE)) console.log('#', q.x.toFixed(2), q.z.toFixed(2), 'yaw', yaw.toFixed(2), 'lens', l.x.toFixed(2), l.y.toFixed(2), l.z.toFixed(2), 'in', cam.indoors.toFixed(2), 'raw', JSON.stringify(cam.asked, (k, v) => v?.toFixed ? +v.toFixed(2) : v)); if (was) { const d = Math.hypot(l.x - was.x, l.y - was.y, l.z - was.z), t = Math.abs(Math.atan2(Math.sin(yaw - was.yaw), Math.cos(yaw - was.yaw))); if (d > jerk) { jerk = d; spin = `${q.x.toFixed(2)}, ${q.z.toFixed(2)}`; } turned = Math.max(turned, t); } was = { ...l, yaw }; };
  for (const [x, z] of route.slice(1)) assert.ok(o.to(x, z), `gets to ${x}, ${z}`);
  console.log(`# ${name} ${aspect}: ${(sum / n).toFixed(2)} m behind you on average, nearest ${close.toFixed(2)} at ${near}, to a wall ${(tight + MARGIN).toFixed(2)} at ${where}, most in one picture ${jerk.toFixed(3)} m at ${spin}, turn ${turned.toFixed(3)}`);
  assert.ok(tight > -0.06, `too near a wall: ${(tight + MARGIN).toFixed(2)} at ${where}`); assert.ok(close > 0.9, 'never in your head: ' + close.toFixed(2)); assert.ok(jerk < 0.32, `jerk ${jerk.toFixed(3)} at ${spin}`);
});
