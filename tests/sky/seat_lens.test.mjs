// The lens while you sit at a table (echo/seat_lens.js): every chair of Chen's Garden, with the phone lying down and standing up. Your head and your plate are in the
// picture and away from the buttons, the lens is never in a wall, and it does what your finger says without a jump.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as plan from '../../web/sky/places/resto_plan.js';
import { solidsOf, wallsOf, roofsOf } from '../../web/sky/echo/resto_solids.js';
import { clearOf } from '../../web/sky/lens.js';
import { choose, shown, createSeatLens, EYE } from '../../web/sky/echo/seat_lens.js';
const flat = { x: 0, y: 0, z: 0, yaw: 0 }, W = solidsOf([...wallsOf(plan), ...roofsOf(plan).filter(s => s.kind === 'box')], flat).map(s => ({ ...s, cx: s.x, cy: s.y, cz: s.z })), PHONES = { lying: 844 / 390, standing: 390 / 844 };
const chair = q => ({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, h: q.h ?? plan.SEAT_H, top: q.top ?? plan.TABLE_H, far: q.far ?? 0.47 }), headOf = s => [s.x, s.y + s.h + EYE, s.z], plateOf = s => [s.x + Math.sin(s.yaw) * s.far, s.y + s.top + 0.02, s.z + Math.cos(s.yaw) * s.far];
const eye = L => { const c = Math.cos(L.pitch) * L.dist; return [L.x - Math.sin(L.yaw) * c, L.y + Math.sin(L.pitch) * L.dist, L.z - Math.cos(L.yaw) * c]; };

for (const [how, aspect] of Object.entries(PHONES)) test(`every chair, the phone ${how}: head and plate in the picture, and room for the lens`, () => {
  let n = 0, near = 9; for (const q of plan.SEATS) {
    const s = chair(q), L = choose(s, aspect, W), a = shown(L, aspect, ...headOf(s)), b = shown(L, aspect, ...plateOf(s)), c = clearOf(W, ...eye(L), 0); n++; near = Math.min(near, L.dist);
    assert.ok(b[1] >= 0.45 && b[1] <= 0.8 && b[0] > 0.15 && b[0] < 0.82, `${q.id}: the plate is at ${b.map(v => v.toFixed(2))}`); assert.ok(a[1] > 0.05 && a[1] < 0.6 && a[0] > 0.1 && a[0] < 0.9, `${q.id}: your head is at ${a.map(v => v.toFixed(2))}`);
    assert.ok(c > 0.2, `${q.id}: ${c.toFixed(2)} m from a wall`); assert.ok(L.dist > 1.2, `${q.id}: ${L.dist.toFixed(2)} m is in your neck`);
  }
  assert.equal(n, plan.SEATS.length); assert.ok(n > 80); console.log(`# nearest ${near.toFixed(2)} m`);
});

test('your finger turns it all the way round on every chair: it stays in the room, it does not jump, and it stays where you leave it', () => {
  let most = 0, small = 9; for (const q of plan.SEATS) {
    const cam = { yaw: 0, pitch: 0.2, walls: W, glided: 0, glide() { this.glided++; } }, L = createSeatLens({ cam, aspect: () => PHONES.lying }); assert.equal(L.view, null); L.start(chair(q)); assert.equal(cam.glided, 1); let was = eye(L.orbit);
    const step = look => { if (look) L.view.turn(look); L.update(1 / 30); const e = eye(L.orbit), d = Math.hypot(e[0] - was[0], e[1] - was[1], e[2] - was[2]); was = e; most = Math.max(most, d); small = Math.min(small, clearOf(W, ...e, 0)); assert.ok(clearOf(W, ...e, 0) > 0.15, `${q.id}: ${clearOf(W, ...e, 0).toFixed(2)} m from a wall`); };
    for (let i = 0; i < 60; i++) step(); const held = cam.yaw; for (let i = 0; i < 180; i++) step({ lookX: 8, lookY: i % 60 < 30 ? 3 : -3 }); const left = cam.yaw; for (let i = 0; i < 90; i++) step(); assert.equal(cam.yaw, left, 'nobody turns it back'); assert.notEqual(held, left); assert.ok(Math.abs(Math.sin(L.orbit.yaw - left)) < 0.01);
    L.stop(); assert.equal(L.view, null); assert.equal(cam.glided, 2); assert.equal(L.on, null);
  }
  assert.ok(most < 0.4, 'most in one picture ' + most.toFixed(2)); console.log(`# most ${most.toFixed(2)} m in a picture, nearest a wall ${small.toFixed(2)} m`);
});

test('who serves you, and who sits beside you, does not stand before your plate when there is another side', () => {
  const s = { x: 0, y: 0, z: 0, yaw: 0, h: 0.5, top: 0.74, far: 0.47 }, side = L => Math.sign(Math.sin(L.off)), free = side(choose(s, 2.1, []));
  for (const k of [-1, 1]) { const L = choose({ ...s, server: [k * 0.62, 0.15] }, 2.1, []), e = eye(L), p = plateOf(s), t = Math.max(0, Math.min(1, ((k * 0.62 - p[0]) * (e[0] - p[0]) + (0.15 - p[2]) * (e[2] - p[2])) / ((e[0] - p[0]) ** 2 + (e[2] - p[2]) ** 2))); assert.ok(Math.hypot(p[0] + (e[0] - p[0]) * t - k * 0.62, p[2] + (e[2] - p[2]) * t - 0.15) > 0.3); }
  assert.ok(free);
});

test('with room you see your face too, from across the table; with somebody close opposite, or the oil in between, it goes elsewhere', () => {
  const s = { x: 0, y: 0, z: 0, yaw: 0, h: 0.5, top: 0.74, far: 0.47 };
  for (const aspect of Object.values(PHONES)) {
    const L = choose(s, aspect, []); assert.ok(Math.abs(L.off) > 2, 'your face: ' + L.off.toFixed(2)); assert.ok(L.pitch < 0.6, 'not from above: there is only hair'); assert.ok(L.dist < 2.5);
    const full = [[0, 1.44], [0.64, 1.44], [-0.64, 1.44]].map(([x, z]) => ({ x, z, y: 0, h: 1.25, r: 0.24 })), M = choose(s, aspect, [], full), e = eye(M); for (const o of full) assert.ok(Math.hypot(e[0] - o.x, e[2] - o.z) > 0.8, 'the back of a head is close to the lens');
    const tray = [Math.sin(L.off + Math.PI) * 0.12, s.far - Math.cos(L.off) * 0.12], N = choose({ ...s, tray }, aspect, []), g = eye(N), p = plateOf(s), k = Math.hypot(g[0] - p[0], g[2] - p[2]), across = Math.abs((tray[0] - p[0]) * (g[2] - p[2]) - (tray[1] - p[2]) * (g[0] - p[0])) / k, along = ((tray[0] - p[0]) * (g[0] - p[0]) + (tray[1] - p[2]) * (g[2] - p[2])) / k; assert.ok(N.off !== L.off || N.pitch !== L.pitch, 'the same place'); assert.ok(across > 0.1 || along < 0 || N.pitch > 0.6, 'the oil is before your plate');
  }
});
