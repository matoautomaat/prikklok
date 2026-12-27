// The one great moment in Vesper's hall as the lens sees it: his face readable, then the two men in one picture (or one after the other on an upright phone), never longer than eight seconds, never holding you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLens, createRoom, REST, STEP, CSS, shotAt, sideOf, wideAt, FACE, BACK, GLIDE, SIDE, SIDE_TALL } from '../../web/sky/echo/vesper/lens.js';
const { tan, PI, abs } = Math, high = o => o.dist * tan(o.fov * PI / 360), stage = (at = { x: 3, z: 0 }) => {
  const did = [], on = {}, root = { addEventListener: (n, f) => { on[n] = f; }, removeEventListener: n => { delete on[n]; } }, me = { ...at }, has = new Set(['sky']); root.classList = { toggle: (c, k) => (k ? has.add(c) : has.delete(c)), remove: c => has.delete(c) };
  return { did, on, me, has, L: createLens({ cam: { glide: s => did.push(s) }, me, q: { x: 0, y: 5, z: 0, yaw: 0 }, root }) }; };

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
test('a step, a finger over the picture and the end give the picture back at once, and your buttons too', () => {
  for (const [name, stop] of [['step', S => { S.me.x += 3; S.L.update(1, 1.1, false); }], ['finger', S => { S.on.pointerdown({ pointerId: 1, clientX: 10, clientY: 10 }); S.on.pointermove({ pointerId: 1, clientX: 80, clientY: 10 }); }], ['time', S => S.L.update(BACK, 1.1, false)], ['skip', S => S.L.off()]]) {
    const S = stage(); S.L.begin(1); S.L.update(.1, 1.1, false); assert.ok(S.L.view, name); assert.ok(S.has.has('is-lens')); assert.equal(S.L.view.orbit.dist, shotAt(.1, false, 1.1).dist); stop(S); assert.equal(S.L.view, null, name); assert.deepEqual(Object.keys(S.on), []); assert.ok(!S.has.has('is-lens') && S.has.has('was-lens'), 'softly'); const n = S.did.length; S.L.off(); assert.equal(S.did.length, n); }
  const S = stage(); S.L.begin(1); S.L.update(.1, 1.1, false); S.on.pointerdown({ pointerId: 1, clientX: 10, clientY: 10 }); S.on.pointermove({ pointerId: 1, clientX: 14, clientY: 12 }); assert.ok(S.L.view, 'a tap is not a drag');
});
test('while it is close only Skip and the words are there; the finger still finds the world', () => {
  for (const s of ['.sky-btns', '.sky-hud', '.sky-stick', '.sky-hint', '.sky-turn']) assert.ok(CSS.includes(`.sky.is-lens ${s}`), s); assert.ok(CSS.includes('.sky-layer:not(.vh-l):not(.tl-layer)')); assert.ok(!/is-lens \.sky-pad|is-lens \.vh-l/.test(CSS));
});
test('your animals are away while the three are the picture, and back when you walk on, after a while, or never out of a fight or from under you', () => {
  const make = () => { const did = [], me = { x: 0, z: 0 }, S = { did, me, ride: false, fight: false }; S.R = createRoom({ me, pets: () => ({ calm: v => did.push(v), aside: () => { S.gone = (S.gone || 0) + 1; } }), riding: () => S.ride, fights: () => S.fight }); return S; };
  let S = make(); S.R.update(.1, false); assert.deepEqual(S.did, []); S.R.update(.1, true); S.R.update(.1, true); S.R.update(5, false); assert.deepEqual(S.did, [true]); assert.equal(S.gone, 3); S.me.x = STEP + .1; S.R.update(.1, false); assert.deepEqual(S.did, [true, false]); S.me.x = 0; S.R.update(.1, false); assert.deepEqual(S.did, [true, false]);
  S = make(); S.R.update(.1, true); S.R.update(REST + 1, false); assert.deepEqual(S.did, [true, false]);
  S = make(); S.R.update(.1, true); S.fight = true; S.R.update(.1, false, false); assert.deepEqual(S.did, [true], 'the fight gives them back');
  S = make(); S.ride = true; S.R.update(.1, true); assert.deepEqual(S.did, []); S = make(); S.R.update(.1, true); S.R.off(); S.R.off(); assert.deepEqual(S.did, [true, false]);
});
