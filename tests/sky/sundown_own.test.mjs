// Sundown on your own hero and on a friend: both travel together, and it opens only where and when it may.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Object3D } from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createWear, roomAt } from '../../web/sky/wear.js';
import { floorAt } from '../../web/sky/sim.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { cleanLook } from '../../web/sky/echo/together.js';
import { cleanOwn, allowed } from '../../web/sky/echo/rules/wear.js';

const own = cleanOwn({ v: 1, skin: 7, hair: 9, tone: 1, brow: 2, eye: 1, iris: 3, nose: 0, jaw: 0, mouth: 1, dots: 0, scar: 0, beard: 0, build: 2 }), C = makeCourse(), DT = 1 / 30;
const somebody = (x, y, z) => { const c = { wearKey: 'k', who: 'lan', look: { who: 'lan', back: 'sundown', own }, bones: { w_1: new Object3D(), w_2: new Object3D() }, root: new Object3D() }; c.root.position.set(x, y, z); return c; };
const W = createWear({ toon: () => ({}) }, { info: {}, geo: {} }); W.land = C;
const stand = (c, s, p = {}, busy = false) => { for (let i = 0; i < s / DT; i++) W.move(c, DT, i * DT, { ground: {}, vx: 0, vy: 0, vz: 0, ...p }, busy); return c.up; };

test('a friend hears your own hero and the wings together, and unknown wings are left out', () => {
  const l = cleanLook({ who: 'lan', back: 'sundown', own }); assert.equal(l.back, 'sundown'); assert.deepEqual(l.own, own); assert.ok(!cleanLook({ who: 'lan', back: 'dusk', own }).back);
  const kept = allowed({ who: 'lan', back: 'sundown', own }, []); assert.ok(!kept.back, 'not yours, not worn'); assert.deepEqual(kept.own, own, 'your hero stays');
});
test('open after a second and a half in the open, folded with a step, a glide, a fight or in the air', () => {
  const y = floorAt(C, -14, -60, 9), c = somebody(-14, y, -60); assert.equal(stand(c, 1.4), 0); assert.equal(stand(c, 1), 1); assert.ok(c.hover > .2 && c.hover < .27);
  for (const [p, busy] of [[{ vx: 3 }], [{ glide: true }], [{ ground: null, vy: 4 }], [{}, true]]) { assert.equal(stand(c, .3, p, busy), 0, JSON.stringify([p, busy])); assert.equal(c.hover, 0); assert.equal(stand(c, 2.4), 1); }
});
test('never under a low roof, on the real map too', () => {
  const box = (foot, top, x = 0) => ({ kind: 'box', cx: x, cz: 0, hx: 1, hz: 1, cy: top, h: top - foot }), at = (...l) => roomAt({ near: () => l }, 0, 0, 0);
  assert.ok(at()); assert.ok(at(box(-1, 0))); assert.ok(at(box(3.4, 5))); assert.ok(!at(box(2.2, 3))); assert.ok(!at(box(0, 4, 1.4))); assert.ok(at(box(0, 4, 3))); assert.ok(at({ ...box(2, 3), gone: true })); assert.ok(roomAt(null, 0, 0, 0));
  let low = 0; for (const s of C.solids) { if (s.kind !== 'box' || s.cy - s.h < 1.5) continue; const under = s.cy - s.h, y = floorAt(C, s.cx, s.cz, under - .6); if (!(y > under - 3 && y < under - 1)) continue; low++; assert.equal(stand(somebody(s.cx, y, s.cz), 3), 0, s.look); } assert.ok(low > 0);
});
test('who asked for less movement: half open while standing, folded otherwise, and nothing ever lifts or breathes', async () => {
  const had = globalThis.matchMedia; globalThis.matchMedia = () => ({ matches: true }); const Q = createWear({ toon: () => ({}) }, { info: {}, geo: {} }); globalThis.matchMedia = had; Q.land = C;
  const c = somebody(-14, floorAt(C, -14, -60, 9), -60), go = (s, p = {}, busy = false) => { const seen = new Set(); for (let i = 0; i < s / DT; i++) { Q.move(c, DT, i * DT, { ground: {}, vx: 0, vy: 0, vz: 0, ...p }, busy); assert.equal(c.hover, 0); seen.add(+c.bones.w_2.rotation.y.toFixed(3)); } return [...seen]; };
  assert.deepEqual(go(1.4), [.62]); go(.3); assert.deepEqual(go(3), [.3], 'it stands still');
  for (const [p, busy] of [[{ vx: 3 }], [{ glide: true }], [{ ground: null, vy: 4 }], [{}, true]]) { assert.deepEqual(go(.3, p, busy), [.62]); go(2); assert.deepEqual(go(.3), [.3]); }
  c.root.position.set(0, 0, 0); Q.land = { near: () => [{ kind: 'box', cx: 0, cz: 0, hx: 1, hz: 1, cy: 3, h: .5 }] }; go(.1, { vx: 3 }); assert.deepEqual(go(3), [.62], 'no room');
});
