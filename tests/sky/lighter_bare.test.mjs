// A shape without a list of triangles, like the walls of the demon castle: while its simpler forms are being made, and when there is nothing to gain, it is still drawn. It broke the picture there.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { keep, simplify } from '../../web/sky/echo/lighter.js';

const bare = () => { const g = new THREE.BufferGeometry(), a = new Float32Array(600 * 9); for (let i = 0; i < a.length; i++) a[i] = ((i * 7919) % 1000) / 300; g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; };
test('without a list of triangles: drawn whole, before, while and after its simpler forms are made', () => {
  const g = bare(); assert.doesNotThrow(() => keep(g)); let n = 0; for (const _ of simplify(g)) { n++; assert.doesNotThrow(() => keep(g)); assert.equal(g.index, null); } assert.ok(n > 0); assert.doesNotThrow(() => keep(g)); assert.ok(g.userData.lite.full === 1800);
  const h = bare(); h.userData.lite = { full: 1800, forms: [] }; keep(h); assert.equal(h.drawRange.count, Infinity); // nothing to gain: it stays without a list
});
