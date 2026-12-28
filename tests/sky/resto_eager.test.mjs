// What you stand in is painted first (web/sky/echo/resto_eager.js)
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js'; import { createEager, RANK, MOST } from '../../web/sky/echo/resto_eager.js';
test('at the door the parts of the restaurant go before spells and after who fights you; what is there, or left behind, gets its old place back', () => {
  const scene = new THREE.Scene(), waits = new Set(), look = { quiet: false, isWaiting: r => waits.has(r) }, eager = createEager(look, scene), house = new THREE.Group(), inn = new THREE.Group(), crowd = new THREE.Group(), deep = new THREE.Group(); crowd.add(deep); crowd.userData.first = .5; scene.add(house, inn, crowd); for (const o of [house, inn, crowd]) waits.add(o); const parts = { house, inn, crowd: deep };
  eager(parts, false); assert.equal(house.userData.first, undefined, 'far away: as it was'); eager(parts, true); const f = [house, inn, crowd].map(o => o.userData.first); assert.ok(f[0] > f[1] && f[1] > f[2] && f[2] > 1, f.join()); assert.ok(Math.max(...Object.values(RANK)) < 2);
  waits.delete(house); eager(parts, true); assert.ok(!('first' in house.userData)); assert.ok(inn.userData.first > 1); eager(parts, true); eager(parts, false); assert.ok(!('first' in inn.userData)); assert.equal(crowd.userData.first, .5);
  eager({ house: new THREE.Group() }, true); // not in the world yet: no harm
});
test('in a fight, or when one is about to begin, nothing of the house goes first; you go before the house; and nothing goes first for ever', () => {
  const scene = new THREE.Scene(), look = { quiet: false, waiting: 3, isWaiting: () => true }, eager = createEager(look, scene), house = new THREE.Group(), you = new THREE.Group(); you.userData.first = true; scene.add(house, you);
  eager({ house }, true, { you }); assert.ok(you.userData.first > house.userData.first && house.userData.first > 1); assert.ok(you.userData.first < 2, 'who fights you stays first');
  look.quiet = true; eager({ house }, true, { you }); assert.ok(!('first' in house.userData), 'scenery again, in the same picture'); assert.equal(you.userData.first, true);
  look.quiet = false; for (let i = 0; i < MOST + 5; i++) eager({ house }, true, { you }); assert.ok(!('first' in house.userData), 'its turn is over: the rest goes on'); assert.equal(you.userData.first, true);
});
