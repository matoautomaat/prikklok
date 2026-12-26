// Things in a big land that are only there while you are near (echo/big/index.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBig, MS, HURRY } from '../../../web/sky/echo/big/index.js';

const world = () => { const l = new Set(); let t = 0; const root = { add: o => l.add(o), remove: o => l.delete(o) }; return { l, root, now: () => t, work: ms => { t += ms; }, get t() { return t; } }; };
test('stands before you are there, is given back when you are well past, and comes again', () => {
  const W = world(), B = createBig(W); let made = 0, freed = 0; const q = B.put({ x: 100, z: 0, r: 5, near: 60, make: () => ({ n: ++made }), free: () => freed++ });
  B.update({ x: 0, z: 0 }); assert.equal(q.object, null); B.update({ x: 40, z: 0 }); assert.equal(W.l.size, 1); B.update({ x: 20, z: 0 }); assert.equal(W.l.size, 1, 'a few steps back: it stays'); B.update({ x: -20, z: 0 }); assert.equal(W.l.size, 0); assert.equal(freed, 1); B.update({ x: 40, z: 0 }); assert.equal(made, 2);
});
test('never much more than its time in one picture, the nearest first', () => {
  const W = world(), B = createBig(W), order = []; for (let i = 0; i < 12; i++) B.put({ x: 30 + (11 - i) * 3, z: 0, *make() { for (let k = 0; k < 6; k++) { W.work(.5); yield; } order.push(30 + (11 - i) * 3); return {}; } });
  let n = 0; for (; B.size < 12 && n < 100; n++) { const t = W.t; B.update({ x: 0, z: 0 }); assert.ok(W.t - t <= MS + .5, 'took ' + (W.t - t)); } assert.ok(n < 25); assert.deepEqual(order, [...order].sort((a, b) => a - b));
  const C = createBig(W); for (let i = 0; i < 9; i++) C.put({ x: 2, z: i, *make() { for (let k = 0; k < 6; k++) { W.work(.5); yield; } return {}; } }); const t = W.t; C.update({ x: 0, z: 0 }); assert.ok(W.t - t > MS && W.t - t <= HURRY + .5, 'in a hurry when you stand next to it');
});
test('one that cannot be made does not stop the others; leaving halfway and dispose leave nothing', () => {
  const W = world(), B = createBig(W), say = console.error; console.error = () => {}; let tries = 0; B.put({ x: 0, z: 0, make() { tries++; throw Error('no'); } }); const q = B.put({ x: 5, z: 0, make: () => ({}) }); B.update({ x: 0, z: 0 }); B.update({ x: 0, z: 0 }); console.error = say; assert.equal(tries, 1); assert.ok(q.object);
  let ended = false; B.put({ x: 60, z: 0, *make() { try { for (;;) { W.work(3); yield; } } finally { ended = true; } } }); B.update({ x: 0, z: 0 }); B.update({ x: 500, z: 0 }); B.update({ x: 500, z: 0 }); assert.ok(ended); B.update({ x: 0, z: 0 }); B.dispose(); assert.equal(W.l.size, 0);
});
test('while loading everything near the beginning stands at once', () => { const W = world(), B = createBig(W); for (const x of [10, 40, 400]) B.put({ x, z: 0, *make() { yield; return {}; } }); assert.equal([...B.first({ x: 0, z: 0 })].length, 2); assert.equal(B.size, 2); });
test('without free() geometry is given back, but not what is shared', () => { const W = world(), B = createBig(W); let n = 0; const g = s => ({ geometry: { userData: { shared: s }, dispose: () => n++ } }); B.put({ x: 0, z: 0, make: () => ({ traverse: f => [g(false), g(true)].forEach(f) }) }); B.update({ x: 0, z: 0 }); B.dispose(); assert.equal(n, 1); });
