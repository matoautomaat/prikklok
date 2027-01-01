// WOLKENTUIN: nothing is solid before you see it (echo/firm.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { firm } from '../../web/sky/echo/firm.js';
const cyl = (x, z, r, more) => ({ kind: 'cyl', cx: x, cy: 2, cz: z, r, ...more }), far = { x: 50, y: 0, z: 50 };

test('a body counts from the first picture on, not before', () => {
  let wait = true; const root = {}, l = [cyl(0, 0, 1), { kind: 'box', cx: 5, cy: 2, cz: 0, hx: 1, hz: .2 }], f = firm({ isWaiting: r => r === root && wait }, root, l);
  assert.ok(l.every(s => s.gone)); for (let i = 0; i < 300; i++) assert.equal(f(.016, far), false); assert.ok(l.every(s => s.gone), 'still not drawn'); wait = false; assert.equal(f(.016, far), true); assert.ok(l.every(s => !s.gone));
});
test('the first moment nobody waits yet: that is not the picture', () => { const l = [cyl(0, 0, 1)], f = firm({ isWaiting: () => false }, {}, l); f(.016, far); assert.ok(l[0].gone); for (let i = 0; i < 20; i++) f(.016, far); assert.ok(!l[0].gone); });
test('it never closes round you: only when you have stepped out, but who stands on top stays on top', () => {
  const l = [cyl(0, 0, 1), cyl(9, 0, 1)], f = firm({}, {}, l); for (let i = 0; i < 60; i++) assert.equal(f(.016, { x: .5, y: 0, z: 0 }), false); assert.ok(l[0].gone && !l[1].gone); assert.equal(f(.016, { x: 1.6, y: 0, z: 0 }), true); assert.ok(!l[0].gone);
  const q = [cyl(0, 0, 3)], g = firm({}, {}, q); for (let i = 0; i < 60; i++) g(.016, { x: 0, y: 2, z: 0 }); assert.ok(!q[0].gone);
});
test('what is meant for the lens alone stays that', () => { const l = [cyl(0, 0, 1, { gone: true, lens: true })], f = firm({}, {}, l); for (let i = 0; i < 60; i++) f(.016, far); assert.ok(l[0].gone); });
