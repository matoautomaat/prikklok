// What may go together in one drawing (web/sky/echo/gather.js): pieces whose paint is kin, whether they throw a shadow or not, and also when their shape carries numbers that paint never reads
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { paintOf } from '../../web/sky/echo/gather.js';
const piece = ({ arm = false, cast = true, take = true, m = new THREE.MeshLambertMaterial() } = {}) => { const g = new THREE.BoxGeometry(1, 1, 1); if (arm) g.setAttribute('arm', new THREE.BufferAttribute(new Float32Array(24), 1)); const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = take; return o; };
test('kin: the shadow it throws and the paw of a cat are no reason to be drawn apart; the shadow it catches is', () => {
  const kin = () => 'same', a = paintOf(piece(), kin); assert.ok(a); assert.equal(paintOf(piece({ arm: true }), kin), a); assert.equal(paintOf(piece({ cast: false }), kin), a); assert.notEqual(paintOf(piece({ take: false }), kin), a);
});
test('no kin: everything stays apart as it was', () => {
  const m = new THREE.MeshLambertMaterial(), a = paintOf(piece({ m })); assert.ok(a); assert.notEqual(paintOf(piece({ m, arm: true })), a); assert.notEqual(paintOf(piece({ m, cast: false })), a); assert.notEqual(paintOf(piece()), a);
});
