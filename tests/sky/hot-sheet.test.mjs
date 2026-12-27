// The night of Hot Lines (combat/view_sheet.js): it hides the world, lets it be while nobody can see it, and leaves nothing behind. And whose colour the strokes have.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createSheet, covers } from '../../web/sky/combat/view_sheet.js';
import { dyeOf, hueOf, OWN_COLOUR } from '../../web/sky/combat/own_colour.js';

const LOOK = { deep: 1, high: 2, rim: 3, hot: 4, white: 5 };
const place = () => { const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 2), you = new T.Group(), body = new T.Mesh(new T.BoxGeometry()), away = new T.Mesh(new T.BoxGeometry()), rock = new T.Mesh(new T.BoxGeometry()), sun = new T.DirectionalLight(), other = new T.PointLight();
  away.layers.mask = 0; other.layers.set(7); body.renderOrder = 2; you.add(body, away); scene.add(you, rock, sun, other);
  const range = [], gl = { shadowMap: { autoUpdate: true, needsUpdate: true }, getContext: () => ({ depthRange: (a, b) => range.push([a, b]) }) };
  return { scene, camera, you, body, away, rock, sun, other, gl, range, S: createSheet({ T, scene, camera }) }; };
const seen = (P, o) => { P.scene.onBeforeRender(P.gl, P.scene, P.camera); const r = o.map(q => q.layers.test(P.camera.layers)), shadows = P.gl.shadowMap.autoUpdate; P.scene.onAfterRender(P.gl, P.scene, P.camera); return [...r, shadows]; };

test('while the night is whole only you, the lamps and the night are drawn; before and after it everything is', () => {
  const P = place(), all = [P.body, P.rock, P.sun, P.S.mesh], on = add => add(P.you), mask = P.camera.layers.mask;
  P.S.step({ cover: .4, burn: -1, look: LOOK }, on); assert.deepEqual(seen(P, all), [true, true, true, true, true]);
  P.S.step({ cover: 1, burn: -1, look: LOOK }, on); assert.deepEqual(seen(P, all), [true, false, true, true, false]);
  assert.deepEqual(seen(P, [P.away, P.other]), [false, false, false], 'who was hidden, or lit another room, stays so');
  assert.equal(P.camera.layers.mask, mask); assert.deepEqual(P.gl.shadowMap, { autoUpdate: true, needsUpdate: true }, 'nobody finds the lens or the shadows changed');
  P.S.step({ cover: 1, burn: .01, look: LOOK }, on); assert.deepEqual(seen(P, all), [true, true, true, true, true]);
});

test('the world is let be as soon as the last corner is under the ink, and never sooner', () => {
  for (const wide of [390 / 844, 1, 844 / 390]) for (const from of [{ x: .5, y: .3 }, { x: .05, y: .05 }, { x: .95, y: .6 }]) { let first = 0; for (let c = 0; c <= 1; c += .005) if (covers(c, from, wide)) { first = c; break; }
    assert.ok(first > .3 && first < 1, `${wide} ${first}`); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) assert.ok(first * (Math.hypot(wide, 1) + .5) - Math.hypot((x - from.x) * wide, y - from.y) - .17 >= .05, 'the roughest edge and its glow are past the corner'); }
  const P = place(); P.S.step({ cover: .9, burn: -1, look: LOOK }, add => add(P.you)); assert.deepEqual(seen(P, [P.body, P.rock]), [true, false, false]);
});

test('whoever stands on it is let go: when they leave, when it ends, and when the fight is gone', () => {
  for (const end of [P => P.S.step({ cover: 1, burn: -1, look: LOOK }, () => {}), P => P.S.step(null), P => P.S.clear(), P => P.S.dispose()]) {
    const P = place(), own = () => {}; P.body.onBeforeRender = own; const was = [P.body.renderOrder, P.body.layers.mask, P.away.layers.mask];
    P.S.step({ cover: 1, burn: -1, look: LOOK }, add => add(P.you)); assert.ok(P.body.renderOrder > P.S.mesh.renderOrder); P.body.onBeforeRender(P.gl); P.body.onAfterRender(P.gl); assert.deepEqual(P.range, [[0, .012], [0, 1]]);
    end(P); assert.deepEqual([P.body.renderOrder, P.body.layers.mask, P.away.layers.mask], was); assert.equal(P.body.onBeforeRender, own); assert.ok(!Object.hasOwn(P.body, 'onAfterRender'));
  }
  const P = place(); P.S.dispose(); assert.ok(!P.scene.children.includes(P.S.mesh)); assert.equal(seen(P, [P.rock])[0], true);
});

test('the fire goes from the strokes, one after another, and the last corner is gone in time', () => {
  const P = place(); P.S.fire([[.1, .5, .3, .5], [.7, .5, .9, .5]], [0, .35], 1.15); const d = P.S.mesh.material.uniforms.hour.value.image.data, at = (x, y) => d[Math.floor(y * 40) * 80 + Math.floor(x * 80)] / 255 * 1.6;
  assert.ok(at(.2, .5) < .03); assert.ok(at(.2, .9) > at(.2, .6)); assert.ok(at(.8, .5) > .3 && at(.8, .5) < .4); assert.ok(Math.max(...d) / 255 * 1.6 < .74);
});

test('Hot Lines burns in the colour of whoever casts it, and the button keeps the plain one', () => {
  const all = Object.keys(OWN_COLOUR).map(who => dyeOf(who, 60)); assert.ok(all.every(Boolean)); assert.equal(new Set(all).size, 5); assert.equal(dyeOf(null, 60), null); assert.equal(hueOf('lan', 60), null); assert.equal(dyeOf('xin', 49), null);
});
