// the coats of the lion turtles: every land with a turtle has its own, and a coat costs no triangle, no drawing and no second program
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { COATS, coated, clothe, wounds, WOUND } from '../../web/sky/echo/turtle_looks.js'; import { HERD } from '../../web/sky/places/turtle.js';
test('every land has its own coat, and no two are the same', () => {
  for (const k of Object.keys(HERD)) assert.ok(COATS[k], 'no coat for ' + k); const l = Object.values(COATS).map(c => JSON.stringify(c)); assert.equal(new Set(l).size, l.length);
  for (const [k, c] of Object.entries(COATS)) { assert.ok((c.scars || []).length <= 3, k); assert.ok(!c.lid || c.lid > 0.2 && c.lid < 0.5, k); } assert.ok(!COATS.park.scars, 'the one of the park is the friendly one');
});
test('a coat keeps the mist of its land (the same live value) and is made once', () => {
  const v = { id: 1, own: true, value: { value: new THREE.Vector4() } }, a = coated(v, 'haunt'); assert.equal(a, coated(v, 'haunt')); assert.notEqual(a.id, v.id); assert.equal(a.value, v.value); assert.equal(a.own, true); assert.equal(coated(v, 'nowhere'), v);
});
test('one program for all: the words of the shader do not depend on the land', () => {
  const s = k => { const o = { uniforms: {}, fragmentShader: 'void main() {\n#include <map_fragment>\n}' }; clothe(o, COATS[k]); return o; }, a = s('peak'), b = s('park'); assert.equal(a.fragmentShader, b.fragmentShader); assert.ok(a.fragmentShader.includes('uTone')); assert.notDeepEqual(a.uniforms.uTone.value, b.uniforms.uTone.value);
  const w = wounds(COATS.haunt, new THREE.Matrix4().makeScale(2, 2, 2), THREE); assert.equal(w.uScarA.value.length, 3); assert.ok(Math.abs(w.uScarA.value[0].w - 0.84) < 1e-6); assert.equal(wounds(null, new THREE.Matrix4(), THREE).uScarA.value[0].w, 0); assert.ok(WOUND.includes('uScarB'));
});
