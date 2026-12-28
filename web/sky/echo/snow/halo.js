// WOLKENTUIN, the palace of ice: the soft rounds of light about its lamps, all in one stroke; and the breath of light in the open gate.
//   halos(K, root, [[x, y, z, size, strength]], far) -> { on 0|1, set(height that is lit, melted 0..1, strength 0..1), dispose }   breath(K, root) -> the same
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { lights } from '../habitat/shapes_b.js';
import { clamp } from './shapes.js';
import { meltTop } from './ice.js';

const units = look => look.U ?? { time: { value: 0 }, night: { value: 0 }, fogFar: { value: 120 } };
export function halos(K, root, L, far = false) {
  const kept = [], U = units(K.look), B = { G: root, keep: o => (kept.push(o), o) }, l = lights(B, far ? { time: U.time, night: U.night, fogFar: { value: 420 } } : U, L.length); l.mesh.userData.always = true; l.mesh.visible = false; let was = ''; // far: they shine through the haze
  const o = root.position; // the light of a home knows only the world
  L.forEach(([x, y, z, s], i) => l.set(i, { x: o.x + x, y: o.y + y, z: o.z + z, s, c: i ? '#ffc46e' : '#ffe2ae', a: 0, kind: 0, yaw: 0, w: 1 }));
  return { get on() { return l.mesh.visible ? 1 : 0; }, set(up, melt, k) { const now = `${up.toFixed(1)} ${melt.toFixed(3)} ${k.toFixed(2)}`; if (now === was) return; was = now; const top = melt > 0 ? meltTop(melt) : 99; l.mesh.visible = up > .5 && k > .01 && melt < .95; L.forEach(([, y, , , a], i) => l.set(i, { a: a * k * clamp((up - y) / 2.5) * clamp((top - y) / 3) })); }, dispose() { l.mesh.removeFromParent(); for (const o of kept) o.dispose?.(); } };
}
export function breath(K, root) {
  const U = units(K.look), g = new THREE.PlaneGeometry(7, 7), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.time, night: U.night, k: { value: 0 } }, vertexShader: 'varying vec2 q; varying float d; void main() { q = position.xy / 2.6; vec4 p = modelViewMatrix * vec4( position, 1. ); d = smoothstep( 3., 9., - p.z ); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float t, night, k; varying vec2 q; varying float d; void main() { float r = length( q * vec2( 1., .95 ) ), a = pow( max( 0., 1. - r / 1.3 ), 1.6 ) * ( .85 + .15 * sin( t * .8 ) ) * k * d * mix( .30, .62, night ); gl_FragColor = vec4( mix( vec3( 1., .42, .10 ), vec3( 1., .74, .36 ), clamp( 1. - r, 0., 1. ) ), a );\n#include <colorspace_fragment>\n}' }), o = new THREE.Mesh(g, m); o.position.set(0, 5.9, 5.5); o.frustumCulled = false; o.userData.always = true; o.renderOrder = 4; o.name = 'breath'; o.visible = false; root.add(o);
  return { get on() { return o.visible ? 1 : 0; }, set(up, melt, s) { const v = clamp(up / 6) * clamp(1 - melt * 1.6) * s; m.uniforms.k.value = v; o.visible = v > .01; }, dispose() { o.removeFromParent(); g.dispose(); m.dispose(); } };
}
