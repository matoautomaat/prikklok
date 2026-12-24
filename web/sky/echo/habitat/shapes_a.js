// WOLKENTUIN: what nine homes of visitors share (homes_a.js): a bench to build on, bent wood, bamboo, water that arrives, little lights that
// float, cloth in the wind. Everything out of numbers: nothing to load.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker } from '../finds_shapes.js';
import { hex, blend, sheet, stone } from './shells.js';
const { sin, cos, PI, min, max, hypot } = Math;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, pop = k => { k = clamp(k) - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; }, part = (k, a, b) => clamp((k - a) / (b - a));
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z), curve = l => new THREE.CatmullRomCurve3(l.map(p => V3(...p)));
const GREY = hex('#a9a797'), DARK = hex('#6f7268'), MOSS = hex('#86a957');

// ---------------------------------------------------------------- you always see yourself
// The same paint once more, that goes away in fine dots right before the lens and where it stands between the lens and you, as the plants and the
// trees of the world do (nature.js nClear). What lies lower than your knees stays whole. One for each look, so all homes share it.
const seen = new WeakMap();
export function clearing(look, was) {
  let l = seen.get(look); if (!l) seen.set(look, l = new Map()); if (l.has(was)) return l.get(was); const m = was.clone(), make = was.onBeforeCompile, key = was.customProgramCacheKey, me = look.U?.me ?? { value: V3(0, -99, 0) }; l.set(was, m);
  m.onBeforeCompile = function (s, r) { make?.call(this, s, r); s.uniforms.hbMe = me;
    s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec3 hbMe; varying vec4 hbV; varying vec3 hbM;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nhbV = vec4(mvPosition.xyz, (modelMatrix * q).y - hbMe.y); hbM = (viewMatrix * vec4(hbMe + vec3(0.0, 1.0, 0.0), 1.0)).xyz; }');
    // at night a home keeps a little of its own colour: you must be able to tell the red one from the blue one
    s.fragmentShader = s.fragmentShader.replace('vec3 outgoingLight = skFog( col, skW );', 'col += alb * skNight * 0.22;\nvec3 outgoingLight = skFog( col, skW );');
    // thin leaves and cloth would draw a net of shadow on themselves: look for the shadow a little nearer to the sun
    s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\nworldPosition.xyz += skSun * 0.12;\n#endif\n#include <shadowmap_vertex>');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec4 hbV; varying vec3 hbM;\nvoid main() { { vec2 a = hbV.xy / -hbV.z - hbM.xy / -hbM.z; float r = length(a * vec2(0.8, a.y > 0.0 ? 0.42 : 0.85)) * -hbM.z, k = max(smoothstep(0.8, 1.8, hbV.z - hbM.z) * (1.0 - smoothstep(1.1, 2.1, r)) * 0.92 * smoothstep(0.3, 0.7, hbV.w), 1.0 - smoothstep(0.9, 2.6, -hbV.z)); if (k > 0.0 && k > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard; }`); };
  m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|home'; }; return m;
}

// ---------------------------------------------------------------- the bench
export function bench({ row, look, ground }) {
  const G = new THREE.Group(), own = []; G.name = 'habitat ' + row.id; const keep = o => { own.push(o); return o; };
  const paint = clearing(look, look.toon({ vertexColors: true, kind: 'plain', side: THREE.DoubleSide, glow: 0.08, gloss: 2 }));
  return { G, own, keep, paint, ground,
    // m: a maker() or a form with colours; at: [x, z] on the ground, up: above it
    mesh(m, { at = null, up = 0, yaw = 0, shadow = true, mat = paint, name = '', later = false } = {}) { const o = new THREE.Mesh(keep(m.done ? m.done() : m), mat); if (at) o.position.set(at[0], ground(...at) + up, at[1]); o.rotation.y = yaw; o.castShadow = shadow; o.receiveShadow = true; if (name) o.name = name; if (later) o.visible = false; else G.add(o); return o; },
    still(o) { o.updateMatrix(); o.matrixAutoUpdate = false; return o; },
    many(m, n, { shadow = true, mat = paint, name = '', later = false } = {}) { const o = new THREE.InstancedMesh(keep(m.done ? m.done() : m), mat, n); o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; o.name = name; if (later) o.visible = false; else G.add(o); return o; },
    // what only comes later hangs in the scene when it is there and not before: look.js shows a home when ALL that hangs in it is ready for the graphics card
    wake(o, on) { o.visible = on; if (on && !o.parent) G.add(o); return o; },
    bulb(c) { return keep(new THREE.MeshBasicMaterial({ color: c, vertexColors: true, side: THREE.DoubleSide })); },
    dispose() { for (const o of own) o.dispose(); },
  };
}
// a pebble or a boulder on the ground, moss on some
export const rock = (m, ground, x, z, s, seed, { up = 0, flat = 0.62, light = GREY, dark = DARK, moss = seed % 3 === 0 ? 1 : 0.25, green = MOSS } = {}) => m.add(stone(seed, flat, s < 0.36 ? 1 : 2), (a, b, c, raw) => blend(blend(dark, light, 0.5 + raw.y * 0.8 + 0.2 * sin(seed * 5)), green, (raw.y - 0.3) * 1.5 * moss), { at: [x, ground(x, z) + up, z], size: [s, s, s * (0.8 + 0.3 * sin(seed))], turn: [0, seed * 1.9, 0] });
// bent wood along a line of points: r at the foot, thinner to the top
export function branch(m, pts, r, dark, light, { thin = 0.5, sides = 7, seg = 9, rough = 0.12, at = [0, 0, 0], yaw = 0 } = {}) {
  const q = curve(pts), up = V3(0, 1, 0), g = sheet(sides, seg, (u, v, V) => { const c = q.getPoint(v), d = q.getTangent(v), s = V3().crossVectors(d, Math.abs(d.y) > 0.93 ? V3(1, 0, 0) : up).normalize(), t = V3().crossVectors(s, d), a = u * PI * 2, k = r * (1 - (1 - thin) * v) * (1 + rough * sin(a * 3 + v * 9)); V.copy(c).addScaledVector(s, cos(a) * k).addScaledVector(t, sin(a) * k); });
  m.add(g, (a, b, c, raw) => blend(dark, light, 0.45 + 0.35 * sin(raw.x * 41 + raw.y * 17 + raw.z * 37) + raw.y * 0.12), { at, turn: [0, yaw, 0] });
  const e = q.getPoint(1); return m.add(new THREE.SphereGeometry(r * thin * 1.05, 7, 5), blend(light, hex('#f3dfb4'), 0.5).getStyle(), { at: [at[0] + e.x * cos(yaw) + e.z * sin(yaw), at[1] + e.y, at[2] - e.x * sin(yaw) + e.z * cos(yaw)] });
}
// a stalk of bamboo from the origin up, h high, with rings; open: you look into it
export function bamboo(m, { h = 1, r = 0.06, at = [0, 0, 0], turn = [0, 0, 0], light = hex('#b9cf6a'), dark = hex('#6f9440'), open = false, joints = Math.max(1, Math.round(h / 0.34)) } = {}) {
  m.add(sheet(7, joints * 2 + (joints < 4 ? 1 : 0), (u, v, V) => { const a = u * PI * 2, f = (v * joints) % 1, k = r * (1 + 0.13 * max(0, 1 - min(f, 1 - f) * 9)); V.set(cos(a) * k, v * h, sin(a) * k); }), (a, b, c, raw) => { const f = (raw.y / h * joints) % 1, e = min(f, 1 - f); return blend(blend(dark, light, 0.35 + raw.x / r * 0.35 + 0.25), hex('#eef0b8'), e < 0.05 ? 0.7 : 0); }, { at, turn });
  if (!open) m.add(new THREE.CircleGeometry(r, 9), '#eee3a8', { at: [at[0], at[1], at[2]], turn: [turn[0] - PI / 2, turn[1], turn[2]], size: [1, 1, 1] }); return m;
}
const blade = (w, bow) => sheet(2, 4, (u, v, V) => { const q = (u - 0.5) * 2, half = w * sin(PI * Math.pow(v, 0.8)); V.set(q * half, bow * sin(v * PI) - 0.05 * q * q, v); }); // a leaf for where there are many
export const sprig = (m, x, y, z, yaw, s, c1 = hex('#5c9440'), c2 = hex('#b5d96b'), n = 4) => { for (let i = 0; i < n; i++) m.add(blade(0.16, 0.14), (a, b, c, raw) => blend(c1, c2, raw.z * 0.8 + 0.1), { at: [x, y, z], size: [s, s, s * (0.8 + 0.3 * (i % 2))], turn: [0.35 + 0.25 * sin(i * 2.1), yaw + (i - (n - 1) / 2) * 0.62, 0] }); return m; };
// a crystal from the origin up, 1 high
export const gem = (r = 0.2, n = 6) => { const g = new THREE.CylinderGeometry(r * 0.86, r, 0.72, n, 1, true).toNonIndexed(), c = new THREE.ConeGeometry(r * 0.86, 0.28, n, 1, true).toNonIndexed(); g.translate(0, 0.36, 0); c.translate(0, 0.86, 0); const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = [...g.attributes[k].array, ...c.attributes[k].array]; o.setAttribute(k, new THREE.Float32BufferAttribute(a, k === 'uv' ? 2 : 3)); } g.dispose(); c.dispose(); o.computeVertexNormals(); return o; };
// a mushroom cap of radius 1 that opens downward, its rim at y = 0; spots painted by the caller through ink(a, r)
export const cap = (tall = 0.72, nu = 22, nv = 8) => sheet(nu, nv, (u, v, V) => { const a = u * PI * 2, b = v * PI * 0.56, r = sin(b) / sin(PI * 0.5), y = cos(b) * tall; V.set(sin(a) * r * (1 + 0.03 * sin(a * 5) * v), max(y, -0.09) + 0.02 * sin(a * 3) * v, cos(a) * r * (1 + 0.03 * sin(a * 5) * v)); });

// ---------------------------------------------------------------- water that arrives
// add points through pool() and run(); arrive: when it gets there (0..1). u.k: how far it has come
export function waters(B, U) {
  const pos = [], aW = [], idx = [], u = { k: { value: 0 }, t: U.time, night: U.night, fn: U.fogNear, ff: U.fogFar, fc: U.fogCol };
  const W = { u,
    pool(cx, cz, y, radius, from = 0, to = 1, nu = 30, nv = 5) { const o = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * PI * 2, v = j / nv, r = (typeof radius === 'function' ? radius(a) : radius) * v; pos.push(cx + cos(a) * r, y, cz + sin(a) * r); aW.push(1 - v, from + (to - from) * v, 0, 0); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } return W; },
    run(pts, w, from = 0, to = 1, seg = 14) { const q = curve(pts), o = pos.length / 3, L = q.getLength(); for (let i = 0; i <= seg; i++) { const v = i / seg, c = q.getPoint(v), d = q.getTangent(v), l = hypot(d.x, d.z), sx = l > 0.05 ? -d.z / l : 1, sz = l > 0.05 ? d.x / l : 0; for (let s = -1; s <= 1; s++) { pos.push(c.x + sx * s * w / 2, c.y, c.z + sz * s * w / 2); aW.push(s ? 0.12 : 0.55, from + (to - from) * v, v * L, 1); } } for (let i = 0; i < seg; i++) for (let s = 0; s < 2; s++) { const a = o + i * 3 + s; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } return W; },
    done() {
      const g = B.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(aW, 4)); g.setIndex(idx); g.computeBoundingSphere();
      const m = B.keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
        vertexShader: 'attribute vec4 aW; varying vec4 w; varying vec3 p; varying float f; void main() { w = aW; p = position; vec4 m = viewMatrix * vec4(position, 1.0); f = -m.z; gl_Position = projectionMatrix * m; }',
        fragmentShader: `uniform float k, t, night, fn, ff; uniform vec3 fc; varying vec4 w; varying vec3 p; varying float f;
          float n(vec2 q, float s) { return sin(q.x * 5.1 + s) * cos(q.y * 4.3 - s * 0.8) + 0.6 * sin(q.x * 9.7 - q.y * 8.1 + s * 1.7); }
          void main() { if (w.y > k + 0.001) discard; vec2 q = w.w > 0.5 ? vec2(p.x * 1.6 + p.z * 1.6, w.z * 3.0 - t * 3.4) : p.xz * 1.5; float v = n(q, t * (w.w > 0.5 ? 0.3 : 0.9)), e = w.x, tip = smoothstep(0.10, 0.0, k - w.y) * step(k, 0.999);
            float foam = smoothstep(0.13 + 0.04 * v, 0.0, e) * (w.w > 0.5 ? 0.45 : 0.8), web = smoothstep(0.85, 1.0, 1.0 - abs(n(q * 0.6 + 3.0, t * 0.5))), glint = smoothstep(1.15, 1.42, v);
            vec3 c = mix(vec3(0.34, 0.72, 0.70), vec3(0.09, 0.42, 0.50), smoothstep(0.0, 0.7, e)); c += vec3(0.18, 0.27, 0.23) * web; c = mix(c, vec3(0.91, 0.98, 0.97), clamp(foam + glint * 0.8 + tip * 0.8, 0.0, 1.0)); c *= mix(1.0, 0.36, night);
            c = mix(c, fc, smoothstep(fn, ff, f)); gl_FragColor = vec4(c, mix(0.62, 0.86, smoothstep(0.0, 0.6, e)));
            #include <colorspace_fragment>
          }` })), o = new THREE.Mesh(g, m); o.renderOrder = 2; o.name = 'home water'; o.visible = false; W.mesh = o; W.set = k => { u.k.value = k; B.wake(o, k > 0); }; return W;
    } };
  return W;
}
// ---------------------------------------------------------------- little lights that float: list of { x, y, z, r: how far it drifts, c: colour, s: size }
export function motes(B, U, list) {
  const g = B.keep(new THREE.BufferGeometry()), n = list.length, P = [], C = [], D = []; list.forEach((q, i) => { const c = hex(q.c ?? '#ffd27a'); P.push(q.x, q.y, q.z); C.push(c.r, c.g, c.b); D.push(q.r ?? 0.3, (i * 0.618) % 1, q.s ?? 1); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 3)); void n;
  const u = { k: { value: 0 }, t: U.time, night: U.night, ff: U.fogFar }, m = B.keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: `attribute vec3 color, aD; uniform float k, t, night; varying vec3 c; varying float a; void main() { float s = aD.y * 6.283, on = clamp(k * 1.6 - aD.y * 0.6, 0.0, 1.0); vec3 p = position + vec3(sin(t * 0.5 + s) * aD.x, sin(t * 0.83 + s * 3.0) * aD.x * 0.5, cos(t * 0.43 + s * 2.0) * aD.x);
      vec4 m = viewMatrix * vec4(p, 1.0); c = color; a = on * (0.62 + 0.38 * sin(t * 2.3 + s * 5.0)) * mix(0.75, 1.0, night) * smoothstep(60.0, 30.0, -m.z); gl_Position = projectionMatrix * m; gl_PointSize = clamp(aD.z * projectionMatrix[1][1] * 62.0 / max(0.6, -m.z), 2.0, 46.0); }`,
    fragmentShader: `varying vec3 c; varying float a; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, d = pow(max(0.0, 1.0 - r), 2.4) * 0.7 + smoothstep(0.30, 0.14, r); if (d * a < 0.01) discard; gl_FragColor = vec4(mix(c, vec3(1.0), smoothstep(0.3, 0.0, r) * 0.7) * d * a, 1.0);
        #include <colorspace_fragment>
      }` })), o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; o.name = 'home lights'; o.visible = false; return { mesh: o, set(k) { u.k.value = k; B.wake(o, k > 0); } };
}
// ---------------------------------------------------------------- silk or a flag: 1 long to +z, 1 high, hanging from y = 0. wave(o, T, wind 0..1, seed) moves it
export function cloth(tint, { nu = 12, nv = 3, long = 1, high = 0.4 } = {}) { const g = maker().add(sheet(nu, nv, (u, v, V) => V.set(0, -v, u)), (x, y, z, raw) => tint(raw.z, -raw.y)).done(); g.userData = { p0: g.attributes.position.array.slice(), long, high }; g.boundingSphere = new THREE.Sphere(V3(0, 0, 0), long * 1.3); return g; }
export function wave(g, T, wind, seed = 0, taper = 0) { // wind 0: it hangs down; 1: it streams out
  const P = g.attributes.position, { p0: A, long: L, high: H } = g.userData; for (let i = 0; i < P.count; i++) { const v = -A[i * 3 + 1], u = A[i * 3 + 2], sway = sin(u * 7 - T * (2.4 + 2 * wind) + seed) * 0.13 * L * u * (0.35 + 0.65 * wind), h = H * (1 - taper * u); P.setXYZ(i, sway + v * h * 0.12 * sin(T + seed), -v * h * (0.3 + 0.7 * wind) - u * L * (1 - wind) * 0.9 + sin(u * 5 - T * 2.1 + seed * 2) * 0.06 * L * u * wind, u * L * (0.14 + 0.86 * wind) + v * h * 0.7 * (1 - wind)); } P.needsUpdate = true;
}
export { maker, hex, blend };
