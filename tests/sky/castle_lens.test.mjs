// WOLKENTUIN, the sky castle: what you see while you climb and fall. The real camera beside the great towers, the jet of the old whale, and
// the clock of the race while your book is open. It began with a player who slid down a tower for eight seconds with the lens inside the stones.
//   node tests/sky/castle_lens.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCamera } from '../../web/sky/camera.js';
import { DT } from '../../web/sky/sim.js';
import { createRace as gong, COUNT } from '../../web/sky/echo/race.js';
import { C, W, p, I, step, place, run } from './castle_walker.mjs';

const { hypot, sin, cos, tan, abs, max, min, PI } = Math, TOWERS = [C.plan.A, C.plan.B].map(T => C.solids.find(s => s.kind === 'cyl' && s.h > 10 && hypot(s.cx - T.x, s.cz - T.z) < 0.1));
const lens = () => ({ aspect: 1.91, fov: 50, near: 0.2, position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, lookAt(x, y, z) { this.t = [x, y, z]; }, updateProjectionMatrix() {}, setViewOffset() {}, clearViewOffset() {} });
const deep = q => { let d = 0; for (const s of TOWERS) if (q.y < s.cy && q.y > s.cy - s.h) d = max(d, min(s.r - hypot(q.x - s.cx, q.z - s.cz), s.cy - q.y, q.y - s.cy + s.h)); return d; }; // so far into the stones
const seenAt = c => { // how high in the picture the middle of the player is: -1 the lower edge, 1 the upper edge
  const e = c.position, f = [c.t[0] - e.x, c.t[1] - e.y, c.t[2] - e.z], l = hypot(...f), h = hypot(f[0], f[2]), d = [p.x - e.x, p.y + 0.9 - e.y, p.z - e.z], z = (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / l, u = (-d[0] * f[0] * f[1] / h + d[1] * h - d[2] * f[2] * f[1] / h) / l; return z > 0 ? u / z / tan(c.fov * PI / 360) : 9; };
const steps = C.way.map((q, i) => [i, [].concat(q.s)[0]]).filter(([, s]) => s?.cy > 8 && s.kind !== 'land' && TOWERS.some(T => hypot(s.cx - T.cx, s.cz - T.cz) < T.r + 3 && s.cy < T.cy - 2));

test('there are steps along both towers, and the middle of a tower counts as deep in it', () => { assert.ok(steps.length >= 8, String(steps.length)); assert.ok(TOWERS.every(T => deep({ x: T.cx, y: T.cy - 9, z: T.cz }) > 4)); });
test('turn the lens all the way round with the mouse on a step of a tower: it does not go into the stones and does not jump', () => {
  let n = 0, inside = 0, worst = 0, jump = 0; for (const [, s] of steps) for (const pitch of [0.05, 0.3, 0.8]) {
    place(s.cx, s.cy + 0.05, s.cz); assert.ok(p.ground); const c = lens(), cam = createCamera(c); cam.follow(p, 0.016, { C, snap: true }); cam.pitch = pitch; let was = null, v0 = null;
    for (let k = 0; k < 420; k++) { step(); if (k >= 60) cam.yaw += 2.2 * DT; cam.hands = 1; cam.follow(p, DT, { C }); if (k < 60) continue; const q = c.position, d = deep(q); n++; if (d > 0.02) inside++; worst = max(worst, d); if (was) { const v = [q.x - was[0], q.y - was[1], q.z - was[2]]; if (v0) jump = max(jump, hypot(v[0] - v0[0], v[1] - v0[1], v[2] - v0[2])); v0 = v; } was = [q.x, q.y, q.z]; }
  }
  assert.ok(inside / n < 0.02, `${inside} of ${n} pictures from inside the tower`); assert.ok(worst < 1.2, 'deepest ' + worst); assert.ok(jump < 0.25, 'jump ' + jump);
});
test('miss a step and slide down the tower: you stay in the picture, and you do not hang there', () => {
  let slid = 0; for (const [i, s] of steps) for (let a = 0; a < 8; a++) {
    W.t = 40 + i * 3 + a; step(); place(s.cx, s.cy + 0.05, s.cz); const c = lens(), cam = createCamera(c); cam.follow(p, 0.016, { C, snap: true }); cam.yaw = (a * 2.4 + i) % (2 * PI); for (let k = 0; k < 60; k++) { step(); cam.follow(p, DT, { C }); }
    let t = 0, off = 0, out = 0, wall = 0, inn = 0; while (t < 20) { if (!off || t - off < 0.3) run(sin(a * PI / 4), cos(a * PI / 4)); else I.x = I.z = 0; step(); cam.follow(p, DT, { C }); t += DT; if (p.sinking) wall += DT; if (abs(seenAt(c)) > 1) out += DT; if (deep(c.position) > 0.05) inn += DT; if (!off && !p.ground) off = t; if (off && p.ground && t - off > 0.5 || !off && t > 4) break; }
    if (wall > 1) slid++; assert.ok(wall < 4.5, `step ${i}: ${wall.toFixed(1)} s against the wall`); assert.ok(out < 0.9, `step ${i}, way ${a}: ${out.toFixed(1)} s out of the picture`); assert.ok(inn < 0.7, `step ${i}, way ${a}: ${inn.toFixed(1)} s in the stones`);
  } assert.ok(slid > 8, 'slides: ' + slid);
});
test('in the water the old whale blows you hang still at the top; steer and it throws you out', () => {
  const l = C.lifts.find(q => q.hover); assert.ok(l); place(l.x, l.y0 + 1, l.z); for (let i = 0; i < 180; i++) step(); let lo = 1e9, hi = -1e9; for (let i = 0; i < 240; i++) { step(); lo = min(lo, p.y); hi = max(hi, p.y); } assert.ok(hi - lo < 0.02, `up and down ${(hi - lo).toFixed(3)} m`); assert.ok(hi > l.y1 - 0.6, 'at the top');
  let top = 0; for (let i = 0; i < 60; i++) { run(1, 0); step(); top = max(top, p.y); } I.x = I.z = 0; assert.ok(top > l.y1 + 0.2, 'out over the top: ' + top); assert.notEqual(p.lift, l);
});
test('the clock of the race stands still while your book is open, unless somebody runs along', () => {
  for (const mate of [false, true]) {
    let ms = 1000, hear = null; const me = { x: 0, y: 0, z: 0, ground: {} }, R = gong({ start: { x: 0, y: 0, z: 0 }, finish: { x: 0, y: 78, z: -42, r: 3.8 }, me, clock: () => ms, wait: 0.5 }), go = sec => { for (let t = 0; t < sec; t += 0.016) { ms += 16; R.update(); } };
    R.join({ send() {}, hear(f) { hear = f; return () => {}; } }); R.press(); if (mate) hear({ id: 'b', name: 'Bo' }, { in: 1, id: R.id }); go(COUNT + 5); const s = R.s; ms += 20000; go(1); assert.ok(abs(R.s - s - (mate ? 21 : 1)) < 0.1, `${mate}: ${R.s - s}`);
  }
});
