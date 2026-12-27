// The one great moment in Vesper's hall as the lens sees it: his face readable, then the two men in one picture (or one after the other on an upright phone), never longer than eight seconds, never holding you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLens, shotAt, sideOf, wideAt, FACE, BACK, GLIDE, SIDE, SIDE_TALL } from '../../web/sky/echo/vesper/lens.js';
const { tan, PI, abs } = Math, high = o => o.dist * tan(o.fov * PI / 360), stage = (at = { x: 3, z: 0 }) => {
  const did = [], on = {}, root = { addEventListener: (n, f) => { on[n] = f; }, removeEventListener: n => { delete on[n]; } }, me = { ...at }, pets = { calm: v => did.push('calm ' + v), aside: () => did.push('aside') };
  return { did, on, me, L: createLens({ cam: { glide: s => did.push(s) }, me, q: { x: 0, y: 5, z: 0, yaw: 0 }, root, pets: () => pets }) }; };

test('first his face, in the upper half and from the waist up; upright and lying down', () => {
  for (const tall of [false, true]) for (const t of [0, 1, 2, FACE - .01]) { const o = shotAt(t, tall, 1.15), up = (1.15 - o.y) / high(o); assert.ok(up > .15 && up < .7, `${tall} ${t} ${up}`); assert.ok(high(o) * 2 < 2, 'close'); assert.equal(o.aside, 0); }
});
test('then the two: lying down in one picture, upright one after the other, whole faces and not the feet', () => {
  for (const [w, h] of [[844, 390], [667, 375], [932, 430]]) { const o = shotAt(4.5, false, 1.15), wide = wideAt(o, w / h); assert.ok(wide > SIDE + .35, `${w}: ${wide}`); assert.ok(o.y + high(o) > 1.95 && o.y - high(o) > .1); }
  for (const [w, h] of [[390, 844], [375, 667], [430, 932]]) for (const [t, side] of [[3.6, -1], [4.2, -1], [5.2, 1], [BACK - .05, 1]]) { const o = shotAt(t, true, 1.15); assert.ok(abs(o.aside - side * SIDE_TALL) < .02, `${t} ${o.aside}`); assert.ok(wideAt(o, w / h) > .35); assert.ok(o.y + high(o) > 1.95); }
  assert.ok(shotAt(5, true, 1.1, {}, -1).aside < 0, 'one of the two is with you already: only the other is looked at'); assert.ok(BACK + GLIDE <= 7.6);
});
test('it stands aside of you, further when you are close, and on the side that does not look at his throne', () => {
  for (const to of [-3, -1, 0, .5, 2, 3.1]) for (const [far, off] of [[1.5, 1.15], [4, .8], [8, .4]]) { const a = sideOf(to, far, .3), d = PI * 2 * Math.round((a - to) / (PI * 2)); assert.ok(abs(abs(a - to - d) - off) < 1e-9); const o = 2 * to - a, wr = x => abs(x - PI * 2 * Math.round(x / (PI * 2))); assert.ok(wr(a - .3) <= wr(o - .3) + 1e-9); }
});
test('a step, a finger over the picture and the end give the picture back at once, and the animals too', () => {
  for (const [name, stop] of [['step', S => { S.me.x += 3; S.L.update(1, 1.1, false); }], ['finger', S => { S.on.pointerdown({ pointerId: 1, clientX: 10, clientY: 10 }); S.on.pointermove({ pointerId: 1, clientX: 80, clientY: 10 }); }], ['time', S => S.L.update(BACK, 1.1, false)], ['skip', S => S.L.off()]]) {
    const S = stage(); S.L.begin(1); S.L.update(.1, 1.1, false); assert.ok(S.L.view, name); assert.equal(S.L.view.orbit.dist, shotAt(.1, false, 1.1).dist); stop(S); assert.equal(S.L.view, null, name); assert.deepEqual(Object.keys(S.on), []); assert.deepEqual(S.did.filter(x => typeof x === 'string'), ['calm true', 'aside', 'calm false']); S.L.off(); assert.equal(S.did.filter(x => x === 'calm false').length, 1); }
  const S = stage(); S.L.begin(1); S.L.update(.1, 1.1, false); S.on.pointerdown({ pointerId: 1, clientX: 10, clientY: 10 }); S.on.pointermove({ pointerId: 1, clientX: 14, clientY: 12 }); assert.ok(S.L.view, 'a tap is not a drag');
});
