// WOLKENTUIN: what nine more homes of visitors share (homes_b.js): light in one stroke, threads of light, a hollow log, reeds, a lotus. The bench,
// stones and bent wood come from shapes_a.js. Everything out of numbers: nothing to load.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { hex, blend, sheet, leaf } from './shells.js';
export { maker, hex, blend, bench, rock, branch, clamp, ease, pop, V3, curve, cap, sprig } from './shapes_a.js';
export { coarser, sheet, leaf, pad, stone, fan, fanInk, spiral } from './shells.js';
const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = PI * 2;
// sheet() looks inward when you go round with sin, cos and up: out() turns it over (else it throws shadow on itself in stripes)
export const out = g => { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const k = I[i]; I[i] = I[i + 1]; I[i + 1] = k; } g.computeVertexNormals(); return g; };
// paint with a light behind it: .glow (0..1) may change all the time
export const lit = (X, B, glow = 0.3) => B.keep(X.look.toon({ vertexColors: true, kind: 'plain', side: THREE.DoubleSide, glow, gloss: 2 }));
export const near = (v, to, dt, speed = 5) => v + (to - v) * min(1, dt * speed); // slides there
export const lathe = (l, k = 20) => new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), k);

// ---------------------------------------------------------------- all the light of a home in one stroke. By day it stays visible, at night it shines
//   L.set(i, { x, y, z, s, c, a, kind, yaw, w })   kind 0: a point of light (s: how big), 1: a beam that lies flat (from x, z over s metres to yaw, w wide), 2: a soft round on the ground
export function lights(B, U, n) {
  const g = B.keep(new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); g.instanceCount = n;
  const [P, C, K] = [['iP', 4], ['iC', 4], ['iK', 3]].map(([k, s]) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; });
  const m = B.keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { t: U.time, night: U.night, ff: U.fogFar },
    vertexShader: `attribute vec4 iP, iC; attribute vec3 iK; uniform float t, ff; varying vec2 q; varying vec4 c; varying float k; void main() { q = position.xy; c = iC; k = iK.x; float s = sin(iK.y), o = cos(iK.y); vec4 m;
      if (k < 0.5) { m = viewMatrix * vec4(iP.xyz, 1.0); m.xy += q * iP.w; c.a *= 0.88 + 0.12 * sin(t * 2.1 + iP.x * 7.0 + iP.z * 5.0); } else { vec2 l = k < 1.5 ? vec2(q.x * iK.z, (q.y * 0.5 + 0.5) * iP.w) : q * iP.w; m = viewMatrix * vec4(iP.xyz + vec3(o * l.x + s * l.y, 0.0, -s * l.x + o * l.y), 1.0); }
      c.a *= smoothstep(ff, ff * 0.4, -m.z); gl_Position = iC.a > 0.004 ? projectionMatrix * m : vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform float night; varying vec2 q; varying vec4 c; varying float k; void main() { float r = length(q), d; vec3 col = c.rgb;
      if (k < 0.5) { d = pow(max(0.0, 1.0 - r), 2.0) * mix(0.8, 1.05, night) + smoothstep(0.24, 0.10, r); col = mix(col, vec3(1.0, 0.99, 0.94), smoothstep(0.24, 0.04, r) * 0.75); }
      else if (k < 1.5) { float v = q.y * 0.5 + 0.5, e = mix(0.20, 1.0, v); d = smoothstep(e, e * 0.1, abs(q.x)) * mix(1.0, 0.34, v) * smoothstep(1.0, 0.86, v) * smoothstep(0.0, 0.05, v) * 0.8; }
      else d = pow(max(0.0, 1.0 - r), 1.5);
      float a = min(1.0, d * c.a) * mix(0.9, 0.8, night); if (a < 0.004) discard; gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, a * mix(0.72, 0.30, night)); }` }));
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; o.name = 'home light'; B.G.add(o); const T = new THREE.Color();
  return { mesh: o, set(i, q) { const j = i * 4, h = i * 3; if (q.x !== undefined) { P.array[j] = q.x; P.array[j + 1] = q.y; P.array[j + 2] = q.z; } if (q.s !== undefined) P.array[j + 3] = q.s; if (q.c !== undefined) { T.set(q.c); C.array[j] = T.r; C.array[j + 1] = T.g; C.array[j + 2] = T.b; } if (q.a !== undefined) C.array[j + 3] = q.a; if (q.kind !== undefined) K.array[h] = q.kind; if (q.yaw !== undefined) K.array[h + 1] = q.yaw; if (q.w !== undefined) K.array[h + 2] = q.w; P.needsUpdate = C.needsUpdate = K.needsUpdate = true; } };
}
// a thread of light along points: set(k) draws the first part of it; it hangs in the scene from then on (look.js shows a home only when all that hangs in it is ready)
export function thread(B, U, pts, r, c, seg = 28) {
  const q = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), g = B.keep(new THREE.TubeGeometry(q, seg, r, 5)), m = B.keep(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false })), o = new THREE.Mesh(g, m), n = g.index.count; o.name = 'thread'; o.visible = false; o.renderOrder = 4;
  return { mesh: o, curve: q, set(k, a = 0.85) { const v = Math.floor(n / 6 * max(0, min(1, k))) * 6; g.setDrawRange(0, v); o.visible = v > 0; if (v && !o.parent) B.G.add(o); m.opacity = a; } };
}
// a small round of water. u.sun: how golden it is at one side ([x, z] from the middle), u.dark: a night sky in it
export function pond(B, U, list, { sun = null, dark = 0, rim = 0.02 } = {}) { // list: [x, y, z, radius | f(angle)]
  const pos = [], w = [], idx = []; for (const [x, y, z, R] of list) { const o = pos.length / 3, nu = 40, nv = 5; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * TAU, r = (typeof R === 'function' ? R(a) : R) * j / nv; pos.push(x + cos(a) * r, y, z + sin(a) * r); w.push((typeof R === 'function' ? R(a) : R) - r, cos(a) * r, sin(a) * r); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
  const g = B.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 3)); g.setIndex(idx);
  const u = { t: U.time, night: U.night, fn: U.fogNear, ff: U.fogFar, fc: U.fogCol, sun: { value: new THREE.Vector3(...(sun ?? [0, 0]), sun ? 1 : 0) }, dark: { value: dark }, rim: { value: rim } }, m = B.keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'attribute vec3 aW; varying vec3 w; varying vec3 p; varying float f; void main() { w = aW; p = position; vec4 m = viewMatrix * vec4(position, 1.0); f = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `uniform float t, night, fn, ff, dark, rim; uniform vec3 fc, sun; varying vec3 w, p; varying float f; float n(vec2 q, float s) { return sin(q.x * 5.1 + s) * cos(q.y * 4.3 - s * 0.8) + 0.6 * sin(q.x * 9.7 - q.y * 8.1 + s * 1.7); }
      void main() { vec2 q = p.xz * 1.4; float v = n(q, t * 0.8), e = w.x, foam = smoothstep(rim * 5.0 + 0.03 * v * step(0.03, rim), 0.0, e), web = 0.55 * smoothstep(0.62, 1.0, 1.0 - abs(n(q * 0.5 + 3.0, t * 0.4))), glint = smoothstep(1.2, 1.45, v), g = sun.z * smoothstep(1.9, 0.2, length(w.yz - sun.xy));
        vec3 c = mix(vec3(0.33, 0.68, 0.64), vec3(0.07, 0.38, 0.44), smoothstep(0.0, 0.9, e)); c *= mix(1.0, mix(0.62, 1.0, smoothstep(3.4, 1.4, length(w.yz - sun.xy))), sun.z); c += vec3(0.16, 0.24, 0.20) * web * (1.0 - dark); c = mix(c, vec3(1.0, 0.86, 0.50), g * (0.34 + 0.3 * web)); c = mix(c, mix(vec3(0.03, 0.04, 0.13), vec3(0.12, 0.14, 0.36), 0.5 + 0.3 * v), dark);
        c = mix(c, vec3(0.93, 0.98, 0.96), clamp(foam * 0.75 * (1.0 - dark * 0.7) + glint * mix(0.8, 0.25, dark), 0.0, 1.0)); c *= mix(1.0, mix(0.36, 0.8, dark), night); c = mix(c, fc, smoothstep(fn, ff, f)); gl_FragColor = vec4(c, mix(0.74, 0.92, smoothstep(0.0, 0.6, e)));
        #include <colorspace_fragment>
      }` })), o = new THREE.Mesh(g, m); o.renderOrder = 2; o.name = 'pond'; B.G.add(o); return { mesh: o, u };
}

// ---------------------------------------------------------------- shapes
// a log you can look into, its middle at the origin, lying along x. open: the slit on top that makes it sing
export function hollow(m, len, r, bark, inside, { at = [0, 0, 0], turn = [0, 0, 0], ring = hex('#e8c992') } = {}) {
  const wob = (u, v) => 1 + 0.05 * sin(u * TAU * 3 + v * 4) + 0.03 * sin(u * TAU * 7 - v * 9);
  m.add(out(sheet(16, 8, (u, v, V) => { const a = u * TAU, k = r * wob(u, v) * (1 + 0.05 * Math.pow(abs(v * 2 - 1), 4)); V.set((v - 0.5) * len, cos(a) * k, sin(a) * k); })), (x, y, z, q) => blend(bark, ring, 0.22 + 0.22 * sin(Math.atan2(q.z, q.y) * 9 + q.x * 2.4) + q.y * 0.3), { at, turn });
  m.add(sheet(16, 2, (u, v, V) => { const a = u * TAU, k = r * 0.76; V.set((v - 0.5) * len * 0.99, cos(a) * k, sin(a) * k); }), (x, y, z, q) => blend(inside, bark, abs(q.x) / len * 1.1), { at, turn });
  for (const s of [-1, 1]) m.add(sheet(16, 2, (u, v, V) => { const a = u * TAU, k = r * (0.76 + 0.25 * v) * (v > 0.9 ? wob(u, s < 0 ? 0 : 1) : 1); V.set(s * len * 0.5, cos(a) * k, sin(a) * k); }), (x, y, z, q) => blend(ring, bark, 0.25 + 0.3 * sin(hypot(q.y, q.z) / r * 40)), { at, turn });
  return m;
}
// a clump of reeds that stands at the origin, h high; cattails on some
export function reeds(m, n, h, seed = 1, wide = 0.3, c1 = hex('#4d8a4a'), c2 = hex('#b7cf6a')) {
  for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, r = wide * Math.sqrt((i + 0.5) / n), H = h * (0.66 + 0.34 * abs(sin(i * 3.1 + seed))), out = 0.10 + 0.16 * r / wide; m.add(sheet(2, 5, (u, v, V) => { const s = (u - 0.5) * 2, k = 0.034 * (1 - v * v) + 0.004; V.set(s * k * cos(a + 1.5) + cos(a) * out * v * v * H, v * H, s * k * sin(a + 1.5) + sin(a) * out * v * v * H); }), (x, y, z, q) => blend(c1, c2, q.y / h * 0.95), { at: [cos(a) * r, 0, sin(a) * r] });
    if (i % 4 === 1) m.add(new THREE.CapsuleGeometry(0.032, 0.13, 3, 6), '#7b4a2c', { at: [cos(a) * (r + out * H * 0.92), H * 1.04, sin(a) * (r + out * H * 0.92)] }); }
  return m;
}
// one petal of 1 long: its foot at the origin, its tip at +y, hollow to +z
export const petal = (w = 0.27, cup = 0.16) => sheet(4, 6, (u, v, V) => { const s = (u - 0.5) * 2, h = w * sin(PI * Math.pow(v, 0.72)) * (1 - 0.2 * v); V.set(s * h, v, cup * sin(v * 2.2) + 0.09 * s * s); });
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
export const put = (inst, i, x, y, z, rx, ry, rz, s, sy = s, sz = s, order = 'YXZ') => { E.set(rx, ry, rz, order); Q.setFromEuler(E); inst.setMatrixAt(i, M4.compose(P3.set(x, y, z), Q, S3.set(s, sy, sz))); };
// n petals of an instanced mesh as a flower that opens: k 0 a bud .. 1 wide open
export function flower(inst, from, n, x, y, z, size, k, T = 0, rings = 2) { for (let i = 0; i < n; i++) { const ring = Math.floor(i / n * rings) / max(1, rings - 1), a = i * 2.39996 + ring, tip = 0.04 + (0.42 + 0.95 * ring) * k + 0.015 * sin(T * 1.1 + i), s = size * (0.72 + 0.28 * k) * (0.86 + 0.14 * ring); put(inst, from + i, x + sin(a) * 0.05 * size, y, z + cos(a) * 0.05 * size, tip, a, 0, s); } inst.instanceMatrix.needsUpdate = true; }
// a small flower on the ground: five petals flat
export function bloom(m, x, y, z, s, c, yaw = 0, heart = '#f7d774') { for (let i = 0; i < 5; i++) m.add(leaf(0.3, 0.12), (a, b, d, q) => blend(blend(c, hex('#ffffff'), 0.35), c, q.z), { at: [x, y, z], size: [s, s, s], turn: [-0.35, yaw + i * TAU / 5, 0] }); return m.add(new THREE.SphereGeometry(0.16 * s, 6, 4), heart, { at: [x, y + 0.03 * s, z] }); }
