// While you cook or carry a plate she waits with her stories, and right before the lens she is thin.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHands, beside, WAIT, GONE, WHOLE } from '../../web/sky/echo/snow/hands.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createFollow } from '../../web/sky/echo/snow/follow.js';
test('her stories wait while you cook, while you carry a plate and a moment after Give', () => {
  let R = null; const A = { has: '' }, H = createHands(() => R); assert.equal(H.full(.1), false, 'no restaurant here');
  R = { busy: '', part: n => n === 'acts' ? A : null }; assert.equal(H.full(.1), false);
  R.busy = 'acts'; assert.equal(H.full(.1), true); assert.equal(H.begins, true); assert.equal(H.full(.1), true); assert.equal(H.begins, false, 'only once');
  R.busy = ''; A.has = 'tea'; for (let i = 0; i < 100; i++) assert.equal(H.full(.1), true); A.has = '';
  let t = 0; while (H.full(.1)) t += .1; assert.ok(t > WAIT - .3 && t < WAIT + .3, 'after Give: ' + t); assert.equal(H.full(.1), false);
});
test('right before the lens nothing of her, a good metre on all of her, and never a jump', () => {
  const e = new Array(16).fill(0); e[13] = 1.2; assert.equal(beside(null, 0, 0, 0), 1); assert.equal(beside(e, GONE - .1, 0, 0), 0); assert.equal(beside(e, WHOLE + .1, 0, 0), 1); let was = 0;
  for (let d = 0; d < 2; d += .01) { const k = beside(e, d, 0, 0); assert.ok(k >= was && k - was < .03); was = k; } e[13] = 4; assert.equal(beside(e, 0, 0, 0), 1, 'the lens high above her');
});
test('she who walks with you is thin before the lens and whole again after it', () => {
  const C = makeCourse({ level: 2 }), e = new Array(16).fill(0); e[0] = e[5] = e[10] = e[15] = 1; let k = 1;
  const f = { root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } }, r: .3, h: 1.6, place(x, y, z) { Object.assign(f.root.position, { x, y, z }); return f; }, fade(v) { k = v; }, lookAt() {} }, me = { x: -66, y: -2.4, z: -6, yaw: 0, vx: 0, vz: 0, ground: true };
  e[12] = me.x; e[13] = me.y + 2; e[14] = me.z - 7; const F = createFollow({ C, me, w: { camera: { fov: 50, aspect: .46, matrixWorld: { elements: e } } }, say() {} }, f); F.start({ x: me.x + 1, y: me.y, z: me.z + 1.4, yaw: 0 }); for (let i = 0; i < 300; i++) F.update(1 / 60); assert.equal(k, 1);
  const far = [e[12], e[14]]; e[12] = F.b.x + .3; e[13] = F.b.y + 1.2; e[14] = F.b.z; F.update(1 / 60); assert.equal(k, 0); [e[12], e[14]] = far; F.update(1 / 60); assert.equal(k, 1); assert.equal(F.shown, 1, 'she herself was there all the time'); F.dispose();
});
