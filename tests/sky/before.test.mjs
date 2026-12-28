import test from 'node:test';
import assert from 'node:assert/strict';
import { createFront } from '../../web/sky/echo/before.js';

const eye = { position: { x: 0, y: 4, z: 8 } }, me = { x: 0, y: 0, z: 0 };
const make = (focus, posts) => { const w = { got: null, cam: { view: { focus } }, opens(o, at) { this.got = at; } }, f = createFront(w, {}, posts); f.step(eye, me); return { w, f }; };

test('a post before the one you fight counts as one before you; the opening of the world hears of it', () => {
  const { w, f } = make({ x: 4, y: 0, z: -2 }, [{ x: 2, y: 0, z: 3 }]);
  assert.ok(w.got.includes(f.STAND)); assert.deepEqual({ ...f.STAND }, { x: 0, y: 0, z: 4 });
});
test('beside, behind, on another floor or without a fight nothing opens', () => {
  for (const [focus, p] of [[{ x: 4, y: 0, z: -2 }, { x: -3, y: 0, z: 3 }], [{ x: 4, y: 0, z: -2 }, { x: 6, y: 0, z: -7 }], [{ x: 4, y: 0, z: -2 }, { x: 2, y: 9, z: 3 }], [null, { x: 2, y: 0, z: 3 }]]) assert.equal(make(focus, [p]).f.STAND.y, -99);
});
test('it closes again, and a post that moved counts where it is now', () => {
  const p = { x: 2, y: -99, z: 3 }, { w, f } = make({ x: 4, y: 0, z: -2 }, [p]); assert.equal(f.STAND.y, -99); p.y = 0; f.step(eye, me); assert.equal(f.STAND.y, 0); w.cam.view.focus = null; f.step(eye, me); assert.equal(f.STAND.y, -99);
});
