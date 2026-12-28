// WOLKENTUIN: a friend in the palace of ice that you do not have. In its hall and on its terrace he is not drawn, at the door he fades, on the bridge and the shore he is there.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createHaze, UP, DOWN } from '../../web/sky/echo/snow/haze.js';
import { createThin } from '../../web/sky/echo/mates_thin.js';
import { H } from '../../web/sky/echo/snow/places.js';
import { solids, SLIDE } from '../../web/sky/echo/snow/castle_plan.js';
import { makeCourse } from '../../web/sky/places/skerry.js';
import { floorAt } from '../../web/sky/sim.js';

const C = makeCourse(), G = { own: false, now: 1000 }, make = () => createHaze({ own: () => G.own, now: () => G.now });
const friend = (castle = [5000, 0]) => ({ P: { castle }, o: {} }), at = (F, x, y, z) => { F.o.x = H.x + x; F.o.y = y; F.o.z = H.z + z; return F; };

test('in and out: the hall, the gallery, the terrace, the bridge up there and the slide hide him; the shore and the bridge of feathers do not', () => {
  const Z = make(), F = friend(); G.own = false; G.now = 1000;
  for (const [n, x, y, z, v] of [['shore', 0, 1, 23, false], ['bridge of feathers', 0, .2, 17.9, false], ['foot of the stair', 0, .3, 14.8, false], ['door', 0, 4.2, 8, true], ['hall', 0, 4.2, 1, true], ['gallery', 8.4, 9.4, 0, true], ['terrace', 0, 17.5, 0, true], ['bridge up there', 0, 26.2, -7.6, true], ['down the stair', 0, 3, 10, true], ['out again', 0, .2, 17.9, false]]) assert.equal(Z.hides(at(F, x, y, z)), v, n);
  for (const [x, y, z] of SLIDE.slice(0, -2)) assert.equal(Z.hides(at(F, x, y, z)), true, 'slide ' + [x, y, z]); assert.equal(Z.hides(at(F, 33, .05, 4)), false, 'he slid out on the snow');
  for (const s of solids().filter(s => s.kind === 'box' && ['gallery', 'terrace', 'bridge', 'plinth'].includes(s.name))) assert.equal(Z.hides(at(friend(), s.x, s.y, s.z)), true, s.name);
  assert.equal(Z.near(at(F, 0, 1, 30)), true); assert.equal(Z.near(at(F, 0, 1, 60)), false);
});
test('without the palace there is nothing so high to stand on: nobody is hidden who stands on what you see', () => {
  let top = -9; for (let x = -30; x <= 30; x++) for (let z = -26; z <= 15; z++) top = Math.max(top, floorAt(C, H.x + x, H.z + z, 40)); assert.ok(top <= DOWN, String(top)); assert.ok(DOWN < UP && UP < 4.2);
});
test('who has the palace sees everybody in it, and who has none and glides over the bay is seen as well', () => {
  const Z = make(); G.own = true; assert.equal(Z.hides(at(friend(), 0, 4.2, 1)), false); G.own = false; assert.equal(Z.hides(at(friend(null), 0, 9, 1)), false); assert.equal(Z.near(at(friend(null), 0, 9, 1)), false); assert.equal(Z.hides({ P: {}, o: {} }), false, 'nothing heard yet');
});
test('it melts while he is in it: he comes back where he comes out, not in the air', () => {
  const Z = make(), F = friend([2000, 0]); G.own = false; G.now = 1000; assert.equal(Z.hides(at(F, 0, 17.5, 0)), true); G.now = 3000; assert.equal(Z.hides(F), true, 'still in the air'); F.P.castle = null; assert.equal(Z.hides(at(F, 0, 9, 0)), true); assert.equal(Z.hides(at(F, 0, 1, 23)), false, 'on the shore'); assert.equal(Z.hides(at(F, 0, 9, 0)), false, 'no palace any more'); G.now = 1000;
});
test('he fades in thin copies, and gets his own cloth back; the cloth of others is never touched', async () => {
  const root = new THREE.Group(), cloth = new THREE.MeshLambertMaterial(), g = new THREE.BufferGeometry(), a = new THREE.Mesh(g, cloth), line = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); cloth.onBeforeCompile = () => 7; cloth.customProgramCacheKey = () => 'cloth'; line.userData.line = true; root.add(a, line);
  const seen = [], T = createThin({ compile: async () => { seen.push(a.material.transparent); } }, root); T.set(.5); assert.equal(a.material, cloth, 'not made yet'); T.warm(); T.warm(); assert.deepEqual(seen, [true], 'made once, before it is needed'); assert.equal(a.material, cloth); await 0; await 0; assert.equal(T.ready, true);
  T.set(.4); assert.notEqual(a.material, cloth); assert.equal(a.material.opacity, .4); assert.equal(a.material.customProgramCacheKey(), 'cloth'); assert.equal(a.material.onBeforeCompile, cloth.onBeforeCompile); assert.equal(line.layers.mask, 0); assert.deepEqual([cloth.transparent, cloth.opacity], [false, 1]);
  T.set(1); assert.equal(a.material, cloth); assert.equal(line.layers.mask, 1); T.set(.2); T.set(0); assert.equal(a.material, cloth); T.set(.2); const other = new THREE.MeshLambertMaterial(); a.userData.mine = other; T.set(1); assert.equal(a.material, other, 'he changed his clothes meanwhile'); T.set(.3); T.dispose(); assert.equal(a.material, other);
});
