// Steam: soft round puffs that rise, grow and go. One drawing for a whole table or a whole roof; where they are follows from the time alone.
//   puffs({ n, spots: [[x, y, z, how wide]], size, rise, name }) -> { mesh, strong 0..1, low(0..1) less high, update(t, night), dispose() }
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
export function puffs({ n = 12, spots, size = .5, rise = 1.2, name = 'steam' }) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n * spots.length;
  const P = [], K = []; spots.forEach(([x, y, z, r], s) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + s, q = r * Math.sqrt(((i * 7) % n + .5) / n); P.push(x + Math.sin(a) * q, y, z + Math.cos(a) * q); K.push(i / n + s * .37, (i * 13 % 10) / 10); } });
  g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(P), 3)); g.setAttribute('ph', new T.InstancedBufferAttribute(new Float32Array(K), 2));
  const u = { t: { value: 0 }, k: { value: 1 }, c: { value: new T.Color('#fffaf0') }, s: { value: size }, h: { value: rise } };
  const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'attribute vec3 at; attribute vec2 ph; uniform float t, s, h; varying vec2 q; varying float a; void main() { float l = fract(ph.x + t * (.16 + .06 * ph.y)); q = position.xy; a = smoothstep(0., .18, l) * (1. - smoothstep(.45, 1., l)); vec3 p = at + vec3(sin(t * .7 + ph.y * 9. + l * 3.) * .18 * h * l, l * h, cos(t * .6 + ph.y * 7. + l * 3.) * .14 * h * l); vec4 v = viewMatrix * vec4(p, 1.); v.xy += position.xy * s * (.35 + .75 * l); gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform float k; uniform vec3 c; varying vec2 q; varying float a; void main() { float d = 1. - length(q); if (d <= 0.) discard; gl_FragColor = vec4(c, a * k * d * d * .42);\n#include <colorspace_fragment>\n}' });
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false; mesh.name = name; mesh.renderOrder = 4;
  return { mesh, get strong() { return u.k.value; }, set strong(v) { u.k.value = v; }, low(v) { u.h.value = rise * v; u.s.value = size * (.4 + .6 * v); }, update(t, night = 0) { u.t.value = t; u.c.value.setRGB(1 - .45 * night, .98 - .47 * night, .94 - .4 * night); }, dispose() { g.dispose(); m.dispose(); mesh.removeFromParent(); } };
}
