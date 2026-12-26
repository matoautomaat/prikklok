// WOK TOGETHER: what you see of the kitchen game. The real kitchen stays (floor, hearths, cupboards); on it come light counter tops, crates full of
// food, pans, steamers, plates, carts, the signs above them, and every puff, spark, flame and coin. It only shows a state of rules.js, it decides nothing.
//   const G = createStage(X)      X: { w, at, look?, tier, reduced }  (at: where the site is, { x, y, z, yaw })
//   G.build(shift)                may be called again for another shift; G.group hangs in the scene by itself
//   G.lens(W, H, inset, touch)    -> lensOf of plan.js; the stage remembers it: signs have a size in pixels
//   G.update(S, dt, t)            in every picture. Set before: G.me = the cook you steer, G.hint = a place to point at or -1; G.aim = he aims now, G.drawn[c] = { x, z, yaw },
//                                 where cook c stands in this picture (cooks.js sets it; without it the state counts)
//   G.event(ev, S)                one event of rules.js or the whole list
//   G.coinAt = () => [x, y]       where on the screen the coins fly to (hud.coinAt)
//   G.light(on)                   sun and sky also for our layer        G.clear()  empty       G.dispose()
//   HOLD                          where a cook holds something: cooks.js puts the hands there
// Everything together is 6 drawings: the furniture (a place lifts by itself), what lies about, what moves, flat marks, effects and signs.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { FLOOR, FOODS, FOOD_IDS, DISHES, SHIFTS, T, CUT, CART, COOKS, stationsOf, lensOf } from './plan.js';
import { make, foodOf, stateOf, THINGS } from './shapes.js';
import { draw, RINGS } from './pictures.js';
import { aimed } from './rules.js';

const { PI, sin, cos, atan2, hypot, max, min, abs, sqrt, floor, round, exp } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
const LAYER = 5, TILE = 0.04, PLACES = 48; // TILE: how much our tops stand above the counters of the kitchen
export const HOLD = { ahead: 0.42, up: 0.98 }; // metres before the middle of a cook, above the floor
const col = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }, COOKING = { steamer: 1, wok: 1, pot: 1 };
const FI = Object.fromEntries(FOOD_IDS.map((f, i) => [f, i])), TINT = Object.fromEntries(FOOD_IDS.map(f => [f, FOODS[f].color.map(col)]));
// which way the room lies, and which way is out of it (there the sign goes, so it never hides a cook)
const WAY = s => (s.cart >= 0 || s.id[0] === 't' ? [0, 0, 0] : s.id[0] === 'k' || s.id === 'bin' ? [PI, 0, 1] : s.id[0] === 'w' || s.id === 'hook' ? [PI / 2, -1, 0] : s.id === 'hatch' || s.id === 'back' ? [-PI / 2, 1, 0] : [0, 0, -1]);

// New Year's Eve: red lacquer tops, a runner to the hatch, paper on the cupboards and a lantern on a post at both corners of the back wall: [thing, x, y, z, yaw]
const FEAST_ID = 'newyear', FEAST = [['rug', -16.9, FLOOR + 0.004, -1.33, 0], ...[-23.2, -21.6, -20.0, -18.4, -16.8].map(x => ['paper', x, FLOOR + 0.5, -4.37, 0]), ['lantern', -25.2, FLOOR, -4.9, 0], ['lantern', -14.95, FLOOR, -4.75, 0]];

// ---------------------------------------------------------------- the paint: two soft tones, a clear light edge, wet and metal things shine
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const SOLID_V = `attribute vec4 aC; attribute float aS; varying vec3 vC, vN, vW; varying float vK, vG;
#ifdef STILL
uniform vec4 uMove[${PLACES}];
#endif
void main() { vec3 p = position;
#ifdef STILL
  vec4 m = uMove[int(aS + 0.5)]; p += m.xyz; vG = m.w;
#else
  vG = aS / 100.0;
#endif
  vC = pow(aC.rgb, vec3(2.2)); vK = floor(aC.a * 3.0 + 0.5); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SOLID_F = `uniform vec3 uKey, uLow, uHigh; varying vec3 vC, vN, vW; varying float vK, vG;
void main() { vec3 N = normalize(vN), E = normalize(cameraPosition - vW); float d = dot(N, uKey), nv = clamp(dot(N, E), 0.0, 1.0), h = dot(N, normalize(uKey + E)), lit = 0.35 * smoothstep(-0.5, 0.9, d) + 0.65 * smoothstep(0.02, 0.42, d);
  vec3 c = vC * mix(uLow, uHigh, lit);
  if (vK > 2.5) c = vC * 1.15;
  else if (vK > 1.5) { float b = smoothstep(0.15, 0.95, N.y * 0.6 + h * 0.5); c = vC * mix(uLow * 0.85, uHigh * 1.12, b) + vec3(0.9, 0.92, 0.95) * smoothstep(0.90, 0.99, h) * 0.45; }
  else if (vK > 0.5) c += vec3(1.0, 0.97, 0.9) * smoothstep(0.93, 0.975, h) * 0.34;
  c += vC * pow(1.0 - nv, 3.0) * 0.28;
  if (vG > 0.0) c = mix(c, c * 1.22 + vec3(0.20, 0.14, 0.03), min(vG, 1.0)); // the place you would touch
  if (vG < 0.0) c = mix(c, vec3(0.9, 0.16, 0.02) * (0.35 + c), min(-vG, 1.0) * 0.55); // it burns
  gl_FragColor = vec4(c, 1.0);${END}}`;
// flat on the ground. kind 0 blot, 1 ring of a cook, 2 the edge round the place you would touch, 3 where a throw lands
const FLAT_V = `attribute vec4 aA, aB, aD; varying vec2 vQ; varying vec4 vD; varying float vK, vA; varying vec2 vH;
void main() { vK = aA.w; vQ = position.xy; vD = aD; vH = aB.xy; vA = aB.w; vec2 q = position.xy * aB.xy; float c = cos(aB.z), s = sin(aB.z); vec4 w = modelMatrix * vec4(aA.x + q.x * c + q.y * s, aA.y, aA.z - q.x * s + q.y * c, 1.0); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FLAT_F = `uniform float uT; varying vec2 vQ; varying vec4 vD; varying float vK, vA; varying vec2 vH;
void main() { float r = length(vQ), a = 0.0; vec3 c = pow(vD.rgb, vec3(2.2));
  if (vK < 0.5) a = smoothstep(1.0, 0.35, r) * 0.42;
  else if (vK < 1.5) { float in_ = vD.a, w = fwidth(r) * 1.2; a = smoothstep(1.0, 1.0 - w, r) * smoothstep(in_ - w, in_, r); float dark = smoothstep(1.0 - w * 2.5, 1.0 - w, r) + smoothstep(in_ + w * 1.5, in_, r); c *= 1.15 - 0.5 * min(dark, 1.0); a = max(a, step(r, in_) * 0.16); }
  else if (vK < 2.5) { vec2 p = abs(vQ) * vH, b = vH - 0.075; float d = length(max(p - b, 0.0)) - 0.062, w = fwidth(d); a = smoothstep(w, -w, abs(d) - 0.036); }
  else { float w = fwidth(r); a = smoothstep(w, -w, abs(r - 0.82) - 0.10) + smoothstep(w, -w, r - 0.22); a *= 0.75 + 0.25 * sin(uT * 9.0); }
  a *= vA; if (a < 0.004) discard; gl_FragColor = vec4(c, a);${END}}`;
// cards that look at you. kind 0 puff, 1 flame, 2 star, 3 coin, 4 bubble, 5 crumb, 6 wave, 7 dot
const FX_V = `attribute vec4 aA, aB, aD; varying vec2 vQ; varying vec4 vD; varying float vK, vA, vP;
void main() { vK = aA.w; vP = aB.z; vA = aB.w; vD = aD; vec2 q = position.xy; vQ = q; if (vK > 0.5 && vK < 1.5) q.y += 0.8; else { float c = cos(vP), s = sin(vP); if (vK > 1.5 && vK < 2.5 || vK > 4.5 && vK < 5.5) q = mat2(c, s, -s, c) * q; if (vK > 2.5 && vK < 3.5) q.x *= 0.35 + 0.65 * abs(c); }
  vec4 v = viewMatrix * modelMatrix * vec4(aA.xyz, 1.0); v.xy += q * aB.xy; gl_Position = projectionMatrix * v; }`;
const FX_F = `uniform float uT; varying vec2 vQ; varying vec4 vD; varying float vK, vA, vP;
float hs(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() { vec3 c = pow(vD.rgb, vec3(2.2)); float a = 0.0, r = length(vQ);
  if (vK < 0.5) { float b = r + 0.13 * sin(atan(vQ.y, vQ.x) * 5.0 + vP * 7.0) * r; a = smoothstep(1.0, 0.72 - vD.a * 0.5, b); c *= 0.86 + 0.22 * smoothstep(-0.5, 0.6, vQ.y - vQ.x * 0.4); }
  else if (vK < 1.5) { float y = vQ.y * 0.5 + 0.5, x = vQ.x + (ns(vec2(vP * 9.0, y * 1.6 - uT * 2.4)) - 0.5) * 0.9 * y, w = 0.92 * sqrt(clamp(y / 0.22, 0.0, 1.0)) * sqrt(max(0.0, 1.0 - y)) + 0.001, h = 1.0 - abs(x) / w - 0.16 * ns(vec2(vQ.x * 2.0, y * 3.0 - uT * 3.6 + vP)) - 0.25 * y * y; a = smoothstep(0.0, 0.08, h); c = mix(vec3(0.80, 0.03, 0.0), vec3(1.0, 0.20, 0.01), smoothstep(0.08, 0.13, h)); c = mix(c, vec3(1.0, 0.50, 0.02), smoothstep(0.30, 0.36, h)); c = mix(c, vec3(1.0, 0.88, 0.22), smoothstep(0.52, 0.58, h)); }
  else if (vK < 2.5) { float t = atan(vQ.y, vQ.x), k = 0.42 + 0.58 * pow(abs(cos(t * 2.0)), 3.0); a = smoothstep(k, k - 0.18, r); c = mix(c, vec3(1.0), smoothstep(0.5, 0.0, r)); }
  else if (vK < 3.5) { a = smoothstep(1.0, 0.92, r); c = mix(vec3(0.62, 0.24, 0.01), r > 0.6 ? vec3(1.0, 0.62, 0.05) : vec3(1.0, 0.8, 0.2), smoothstep(0.98, 0.84, r)); c = mix(c, vec3(0.75, 0.32, 0.02), step(abs(vQ.x), 0.2) * step(abs(vQ.y), 0.2)); }
  else if (vK < 4.5) { a = smoothstep(1.0, 0.9, r) * (0.25 + 0.75 * smoothstep(0.62, 0.95, r)); a = max(a, smoothstep(0.28, 0.16, length(vQ - vec2(-0.35, 0.4)))); }
  else if (vK < 5.5) { vec2 p = abs(vQ); a = step(max(p.x, p.y), 0.8); c *= 0.8 + 0.4 * step(0.0, vQ.y); }
  else if (vK < 6.5) { a = smoothstep(1.0, 0.94, r) * smoothstep(0.70, 0.80, r); }
  else { a = smoothstep(1.0, 0.8, r); c *= mix(0.25, 1.0, smoothstep(0.86, 0.7, r)); }
  a *= vA; if (a < 0.004) discard; gl_FragColor = vec4(c, a);${END}}`;
// signs: a size in pixels, always on top. kind 0 only the picture, 1 a white button with it, 2 the same with a ring that fills, 3 red alarm, 4 gold edge (a whole dish)
const SIGN_V = `attribute vec4 aA, aB, aD; uniform vec4 uView; varying vec2 vQ; varying vec4 vD; varying float vK, vP, vI;
void main() { vK = floor(aB.w); vP = fract(aB.w) / 0.99; vI = aB.z; vD = aD; vQ = position.xy * 1.2; vec4 p = projectionMatrix * viewMatrix * modelMatrix * vec4(aA.xyz, 1.0); vec2 m = p.xy / p.w + aB.xy * 2.0 * uView.xy, e = 1.0 - (aA.w * 1.1 + 4.0) * uView.xy; if (abs(p.x) < p.w * 1.1 && abs(p.y) < p.w * 1.1) { float x = m.x; m = clamp(m, -e, e); m.y += min(abs(x - m.x) / uView.x * 0.5, aA.w * 0.9) * 2.0 * uView.y; } p.xy = (m + vQ * aA.w * uView.xy) * p.w; /* never half out of the screen */ p.z = -p.w * 0.98; gl_Position = p; }`;
const SIGN_F = `uniform sampler2D map; varying vec2 vQ; varying vec4 vD; varying float vK, vP, vI;
void main() { float r = length(vQ), w = fwidth(r), a, big = vK < 0.5 ? 1.0 : 0.76; vec4 c;
  vec2 u = vQ / big * vec2(0.5, -0.5) + 0.5, cell = vec2(mod(vI, 8.0), floor(vI / 8.0)); vec4 t = texture2D(map, (cell + clamp(u, 0.01, 0.99)) / 8.0); if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) t = vec4(0.0); t.rgb /= max(t.a, 0.01);
  vec3 dark = vec3(0.045, 0.02, 0.012), paper = vK > 2.5 && vK < 3.5 ? mix(vec3(1.0, 0.93, 0.80), vec3(1.0, 0.30, 0.16), vP) : vec3(1.0, 0.95, 0.85);
  if (vK < 0.5) c = t;
  else { vec3 b = paper; if (vK > 1.5) { float ring = smoothstep(0.80 - w, 0.80, r); vec3 e = pow(vD.rgb, vec3(2.2)); if (vK < 2.5) { float g = atan(vQ.x, vQ.y) / 6.2831853; g = g < 0.0 ? g + 1.0 : g; e = g < vP ? e : vec3(0.30, 0.24, 0.20); } b = mix(b, e, ring); }
    b = mix(b, t.rgb, t.a); float edge = vK < 1.5 ? 0.90 : 1.04; b = mix(b, dark, smoothstep(edge - w, edge, r)); c = vec4(b, smoothstep(edge + 0.13, edge + 0.13 - w * 1.5, r)); }
  c.a *= vD.a; if (c.a < 0.01) discard; gl_FragColor = c;${END}}`;

const ICONS = [...FOOD_IDS, 'cut', 'steam', 'wok', 'pot', 'bell', 'bin', 'dirty', 'spray', 'wash', 'tick', 'warn', 'burnt', 'fire', 'arrow', 'plate', 'star'], IC = Object.fromEntries(ICONS.map((n, i) => [n, i]));

export function createStage(X) {
  const { w, at = { x: 0, y: 0, z: 0, yaw: 0 }, reduced = false } = X, RING = (X.colors || RINGS).map(col), look = X.look || w.look, low = (X.tier || look?.tier) === 'low', group = new THREE.Group(), own = []; group.name = 'kitchen_game'; group.position.set(at.x, at.y, at.z); group.rotation.y = at.yaw || 0; w.scene.add(group);
  const U = { uT: { value: 0 }, uKey: { value: new THREE.Vector3(-0.35, 0.82, 0.45).normalize() }, uLow: { value: new THREE.Vector3() }, uHigh: { value: new THREE.Vector3() }, uMove: { value: Array.from({ length: PLACES }, () => new THREE.Vector4(0, 0, 0, 0)) }, uView: { value: new THREE.Vector4(1 / 844, 1 / 390, 0, 0) }, map: { value: null } };
  const mat = (name, vertexShader, fragmentShader, o = {}) => { const m = new THREE.ShaderMaterial({ name: 'cook:' + name, vertexShader, fragmentShader, uniforms: U, ...o }); m.userData.whole = true; own.push(m); return m; };
  const thin = { transparent: true, depthWrite: false }, solid = mat('solid', SOLID_V, SOLID_F), still = mat('still', SOLID_V, SOLID_F, { defines: { STILL: 1 } });
  const hang = (g, m, name, order = 0) => { const o = new THREE.Mesh(g, m); o.name = 'cook_' + name; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.renderOrder = order; o.layers.enable(LAYER); o.matrixAutoUpdate = false; group.add(o); own.push(g); return o; };
  // the pictures of the signs, drawn once
  { const n = low ? 512 : 1024, c = document.createElement('canvas'), k = n / 8; c.width = c.height = n; const x = c.getContext('2d'); ICONS.forEach((id, i) => draw(x, id, (i % 8 + 0.5) * k, (floor(i / 8) + 0.5) * k, k * 0.94)); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; U.map.value = t; own.push(t); }

  // ---------------------------------------------------------------- a mesh of which the points are written by us
  const attr = (g, n, a, k, norm) => { const b = new THREE.BufferAttribute(a, k, norm); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return a; };
  function pile(material, name, room) {
    let g, P, N, C, G, I, nv = 0, ni = 0, top = 0, topI = 0, mesh = null, lost = false;
    const grow = n => { top = n; topI = floor(n * 2.2); const o = g; g = new THREE.BufferGeometry(); P = attr(g, 'position', new Float32Array(top * 3), 3); N = attr(g, 'normal', new Int8Array(top * 4), 4, true); C = attr(g, 'aC', new Uint8Array(top * 4), 4, true); G = attr(g, 'aS', new Int16Array(top), 1); I = new Uint32Array(topI); const x = new THREE.BufferAttribute(I, 1); x.setUsage(THREE.DynamicDrawUsage); g.setIndex(x); if (mesh) { mesh.geometry = g; own[own.indexOf(o)] = g; o.dispose(); } };
    grow(room); mesh = hang(g, material, name);
    return {
      mesh, deaf: false, get full() { return lost; }, start() { if (lost) { lost = false; grow(top * 2); } nv = ni = 0; },
      // S: a shape; yaw, tip (forward), roll; sx, sy: how wide and high; glow: > 0 lit, < 0 burns; c, k: mixed with this colour
      put(S, x, y, z, yaw = 0, sx = 1, sy = sx, tip = 0, roll = 0, glow = 0, c = null, k = 0) {
        if (this.deaf) return; const n = S.P.length / 3, m = S.I.length; if (nv + n > top || ni + m > topI) { lost = true; return; } const a = cos(yaw), b = sin(yaw), d = cos(tip), e = sin(tip), f = cos(roll), h = sin(roll), A = a * f + b * e * h, B = -a * h + b * e * f, D = b * d, E = d * h, F = d * f, H = -e, K = -b * f + a * e * h, L = b * h + a * e * f, M = a * d, p = S.P, q = S.N, r = S.C, u = round(glow * 100), k1 = 1 - k, c0 = c ? c[0] * 255 * k : 0, c1 = c ? c[1] * 255 * k : 0, c2 = c ? c[2] * 255 * k : 0;
        for (let i = 0; i < n; i++) { const i3 = i * 3, i4 = i * 4, o3 = (nv + i) * 3, o4 = (nv + i) * 4, X = p[i3] * sx, Y = p[i3 + 1] * sy, Z = p[i3 + 2] * sx, s = q[i3], t = q[i3 + 1], v = q[i3 + 2]; P[o3] = A * X + B * Y + D * Z + x; P[o3 + 1] = E * X + F * Y + H * Z + y; P[o3 + 2] = K * X + L * Y + M * Z + z; N[o4] = (A * s + B * t + D * v) * 127; N[o4 + 1] = (E * s + F * t + H * v) * 127; N[o4 + 2] = (K * s + L * t + M * v) * 127; C[o4] = r[i4] * k1 + c0; C[o4 + 1] = r[i4 + 1] * k1 + c1; C[o4 + 2] = r[i4 + 2] * k1 + c2; C[o4 + 3] = r[i4 + 3]; G[nv + i] = u; }
        const o = S.I; for (let i = 0; i < m; i++) I[ni + i] = o[i] + nv; nv += n; ni += m;
      },
      end() { for (const n in g.attributes) { const b = g.attributes[n]; b.clearUpdateRanges(); b.addUpdateRange(0, nv * b.itemSize); b.needsUpdate = true; } g.index.clearUpdateRanges(); g.index.addUpdateRange(0, ni); g.index.needsUpdate = true; g.setDrawRange(0, ni); mesh.visible = ni > 0; }, get tris() { return ni / 3; },
    };
  }
  const lies = pile(solid, 'lies', 9000), moves = pile(solid, 'moves', 9000);
  // many small cards in one drawing
  function cards(material, name, most, order) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const l = ['aA', 'aB', 'aD'].map(n => { const b = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; }), [A, B, D] = l.map(b => b.array); let n = 0; const mesh = hang(g, material, name, order); g.instanceCount = 0;
    return { mesh, start() { n = 0; }, put(x, y, z, a3, b0, b1, b2, b3, r, gg, b, d) { if (n >= most) return; const i = n++ * 4; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = a3; B[i] = b0; B[i + 1] = b1; B[i + 2] = b2; B[i + 3] = b3; D[i] = r; D[i + 1] = gg; D[i + 2] = b; D[i + 3] = d; }, end() { for (const b of l) { b.clearUpdateRanges(); b.addUpdateRange(0, n * 4); b.needsUpdate = true; } g.instanceCount = n; mesh.visible = n > 0; } };
  }
  const flat = cards(mat('flat', FLAT_V, FLAT_F, { ...thin, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 'flat', 64, 4), air = cards(mat('air', FX_V, FX_F, thin), 'air', low ? 180 : 320, 5), signs = cards(mat('signs', SIGN_V, SIGN_F, { ...thin, depthTest: false }), 'signs', 72, 8);

  // ---------------------------------------------------------------- the furniture of one shift
  let shift = -1, L = [], room = null, home = [], W = [], idOf = {};
  const things = {}, thing = (n, ...a) => (things[n + a] ||= THINGS[n](...a)); // every shape is made once
  function build(k) {
    clear(); shift = k; L = stationsOf(k); idOf = Object.fromEntries(L.map((s, i) => [s.id, i])); W = L.map(WAY); home = L.map(s => [s.x, s.z]); const feast = SHIFTS[k].id === FEAST_ID, V = make(), ids = [], add = (S, x, y, z, yaw, id, s = 1) => { const n = V.P.length / 3; V.at(x, y, z, { yaw, s }, q => q.add(S)); for (let i = n; i < V.P.length / 3; i++) ids.push(id); };
    for (const [x0, z0, x1, z1, y] of CUT.tops.slice(0, 4)) add(make().box(x1 - x0 + 0.02, 0.075, z1 - z0 + 0.02, feast ? '#8e1d16' : '#94602f', 0, { b: 0.012, top: feast ? '#c0352a' : '#b27a42', omit: '' }), (x0 + x1) / 2, y - 0.055, (z0 + z1) / 2, 0, 0);
    if (feast) for (const [n, x, y, z, yaw] of FEAST) add(thing(n), x, y, z, yaw, 0);
    L.forEach((s, i) => { const id = i + 1, [yaw] = W[i], y = s.y + TILE, foot = s.y + TILE - 0.13;
      if (['counter', 'board', 'steamer', 'wok', 'pot', 'crate', 'rack'].includes(s.kind) && s.cart < 0) add(thing('tile', s.hx * 2 - 0.03, s.hz * 2 - 0.03), s.x, foot, s.z, 0, id);
      if (s.kind === 'board') add(thing('board'), s.x, y, s.z, yaw, id); else if (s.kind === 'rack') add(thing('rack'), s.x, y, s.z, yaw, id); else if (s.kind === 'steamer') add(thing('steamer'), s.x, y, s.z, yaw, id); else if (s.kind === 'wok' || s.kind === 'pot') add(thing('ring'), s.x, y, s.z, yaw, id);
      else if (s.kind === 'crate') { add(thing('crate'), s.x, y, s.z, yaw, id); if (s.food === 'rice' || s.food === 'egg') { add(thing('heap', s.food), s.x, y, s.z, yaw, id); return; } const f = foodOf(s.food, 'raw'), l = [[-0.13, 0.1, -0.1, 0.4], [0.14, 0.11, -0.08, -0.7], [-0.11, 0.08, 0.11, 1.9], [0.13, 0.08, 0.12, 2.8], [0.0, 0.2, 0.0, 0.2]]; const big = ['fish', 'cucumber', 'scallion', 'noodle', 'duck'].includes(s.food); for (const [x, h, z, a] of big ? [[0, 0.09, -0.12, 0.1], [0, 0.09, 0.09, -0.3], [0, 0.17, -0.01, 0.15]] : l) add(f, s.x + x * cos(yaw) + z * sin(yaw), y + h - z * 0.2, s.z - x * sin(yaw) + z * cos(yaw), yaw + (big ? a - 0.45 : a), id, big ? 0.86 : 0.62); }
      else if (s.kind === 'sink') { add(thing('sink'), s.x, foot, s.z, yaw, id); add(thing('tap'), s.x + sin(yaw) * -0.25, y, s.z + cos(yaw) * -0.25, yaw, id); }
      else if (s.kind === 'hatch') { add(thing('hatch'), s.x - 0.05, foot, s.z, PI / 2, id); add(thing('bell'), s.x - 0.12, y, s.z + 0.62, 0, id); }
      else if (s.kind === 'back' || s.kind === 'bin' || s.kind === 'hook') add(thing(s.kind), s.x, FLOOR, s.z, yaw, id);
      if (s.cart >= 0) { const j = s.id.at(-1) === 'a' ? 0 : 1; add(thing('tile', s.hx * 2 + 0.05, 0.93, 'cart'), s.x, foot, s.z, 0, id); if (!j) { const z = s.z - CART.slots[0]; add(thing('cart', CART.half[0] * 2, CART.half[1] * 2), s.x, FLOOR + 0.14, z, 0, id); for (const a of [-1, 1]) for (const b of [-1, 1]) add(thing('wheel'), s.x + a * 0.24, FLOOR + 0.105, z + b * 0.78, 0, id); } } });
    const g = new THREE.BufferGeometry(), nv = V.P.length / 3, N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { for (let j = 0; j < 3; j++) { N[i * 4 + j] = V.N[i * 3 + j] * 127; C[i * 4 + j] = V.C[i * 4 + j]; } C[i * 4 + 3] = V.C[i * 4 + 3]; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(V.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aS', new THREE.BufferAttribute(new Uint8Array(ids), 1)); g.setIndex(V.I);
    if (room) { const o = room.geometry; room.geometry = g; own[own.indexOf(o)] = g; o.dispose(); } else room = hang(g, still, 'room');
    room.visible = true; for (const q of [lies, moves]) { q.deaf = false; q.start(); q.put(foodOf('rice', 'raw'), 0, -9, 0); q.end(); q.mesh.visible = true; } for (const q of [flat, air, signs]) { q.start(); q.put(0, -90, 0, 0, 0.01, 0.01, 0, 0, 0, 0, 0, 0); q.end(); } // one far below: so the graphics card makes itself ready for all of them now
    return group;
  }

  // ---------------------------------------------------------------- what lives between two pictures
  const N = PLACES, lift = new Float32Array(N), glow = new Float32Array(N), pop = new Float32Array(N), lid = new Float32Array(N), jump = new Float32Array(N), due = new Float32Array(N), cookPop = new Float32Array(8), step = new Float32Array(8), hit = new Float32Array(N); let time = 0, ring = 0, bell = 0, tick = 0, seed = 7, over = NaN; const awake = new Uint8Array(N);
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, bits = Array.from({ length: low ? 150 : 280 }, () => ({ on: false })); let turn = 0;
  // one small thing in the air. s0, s1: size at the start and the end; g: falls (or rises, < 0); goal: a coin that flies to the screen
  function bit(k, x, y, z, vx, vy, vz, life, s0, s1, c, a = 1, g = 0, soft = 0) { const b = bits[turn = (turn + 1) % bits.length]; b.on = true; b.k = k; b.x = x; b.y = y; b.z = z; b.vx = vx; b.vy = vy; b.vz = vz; b.t = 0; b.life = life; b.s0 = s0; b.s1 = s1; b.c = c; b.a = a; b.g = g; b.soft = soft; b.r = rnd() * 6; b.spin = 0; b.goal = false; b.late = 0; return b; }
  const WHITE = [1, 1, 1], STEAM = [1, 0.98, 0.94], SMOKE = [0.30, 0.27, 0.28], GREY = [0.62, 0.58, 0.56], DUST = [0.95, 0.86, 0.72], GOLD = [1, 0.84, 0.3];
  const puff = (x, y, z, n, c, r = 0.25, s = 0.16, v = 0.9, a = 0.85) => { for (let i = 0; i < n; i++) { const q = i / n * 2 * PI + rnd(), u = v * (0.7 + 0.6 * rnd()); bit(0, x + cos(q) * r, y + 0.03, z + sin(q) * r, cos(q) * u, 0.35 * rnd(), sin(q) * u, 0.32 + 0.16 * rnd(), s * 0.6, s * 1.15, c, a); } };
  const stars = (x, y, z, n, c = GOLD, v = 1.6) => { for (let i = 0; i < n; i++) { const q = i / n * 2 * PI + 0.3, u = v * (0.7 + 0.5 * rnd()), b = bit(2, x, y, z, cos(q) * u, 1.3 + rnd(), sin(q) * u, 0.5 + 0.25 * rnd(), 0.13, 0.02, c, 1, 4); b.spin = 5; } };
  const crumbs = (x, y, z, n, c) => { for (let i = 0; i < n; i++) { const q = rnd() * 2 * PI, u = 0.5 + 0.7 * rnd(), b = bit(5, x, y, z, cos(q) * u, 1.1 + 0.8 * rnd(), sin(q) * u, 0.34 + 0.12 * rnd(), 0.036, 0.022, c, 1, 7); b.spin = 9; } };
  const wave = (x, y, z, s, c, life = 0.35) => bit(6, x, y, z, 0, 0, 0, life, s * 0.3, s, c, 0.9);
  const place = e => (typeof e.s === 'string' ? idOf[e.s] ?? -1 : Number.isInteger(e.s) && e.s < L.length ? e.s : -1), topOf = i => L[i].y + TILE + 0.12;
  const cookAt = (S, c) => G.drawn?.[c] || S.cooks?.[c] || { x: 0, z: 0, yaw: 0 };
  function event(ev, S) {
    if (Array.isArray(ev)) { for (const e of ev) event(e, S); return; } if (!ev || shift < 0) return; const i = place(ev), n = low ? 0.6 : 1, x = i >= 0 ? home[i][0] : ev.x, z = i >= 0 ? home[i][1] : ev.z, y = i >= 0 ? topOf(i) : FLOOR + 0.1, c = ev.c, q = c >= 0 ? cookAt(S, c) : null, few = k => max(1, round(k * n)), here = i >= 0 || Number.isFinite(x) && Number.isFinite(z);
    if (c >= 0 && c < 8 && ['take', 'crate', 'plated', 'caught', 'put'].includes(ev.e)) cookPop[c] = 1; if (i >= 0 && ['take', 'put', 'crate', 'plated', 'bin', 'no', 'washDone', 'back', 'cutDone'].includes(ev.e)) pop[i] = 1;
    switch (ev.e) {
      case 'put': case 'landed': if (here) puff(x, y - 0.08, z, few(6), WHITE, 0.22, 0.12); break;
      case 'plated': if (here) stars(x, y + 0.1, z, few(4), WHITE, 1); break;
      case 'bin': if (here) puff(x, y, z, few(6), GREY, 0.12, 0.13, 0.6); break;
      case 'cut': if (i >= 0) { hit[i] = 1; const it = S.st?.[i]?.it; crumbs(x, y, z, few(3), it?.f ? TINT[it.f][0] : WHITE); } break;
      case 'cutDone': if (here) stars(x, y + 0.05, z, few(5), WHITE, 1.2); break;
      case 'cook': if (i >= 0) { puff(x, y + 0.1, z, few(5), STEAM, 0.18, 0.16, 0.5, 0.7); } break;
      case 'ready': if (i >= 0) { jump[i] = 1; pop[i] = 1; stars(x, y + 0.2, z, few(7)); puff(x, y + 0.18, z, few(6), STEAM, 0.2, 0.22, 0.7); } break;
      case 'burnt': if (i >= 0) puff(x, y + 0.15, z, few(9), SMOKE, 0.2, 0.26, 0.7); break;
      case 'fire': case 'spread': if (i >= 0) { puff(x, y + 0.1, z, few(8), SMOKE, 0.25, 0.28, 1); wave(x, y + 0.2, z, 0.8, [1, 0.5, 0.1]); } break;
      case 'out': if (i >= 0) { puff(x, y + 0.1, z, few(10), WHITE, 0.25, 0.3, 0.9); } break;
      case 'washDone': if (i >= 0) { stars(x, y + 0.1, z, few(5), [0.7, 0.93, 1], 1.1); const r = idOf.k1; if (r !== undefined) { pop[r] = 1; stars(home[r][0], topOf(r) + 0.1, home[r][1], few(4), WHITE, 0.9); } } break;
      case 'throw': if (q) puff(q.x, FLOOR + 0.9, q.z, few(4), WHITE, 0.15, 0.1, 0.8); break;
      case 'caught': if (q) wave(q.x + sin(q.yaw) * 0.35, FLOOR + 1.05, q.z + cos(q.yaw) * 0.35, 0.42, WHITE, 0.25); break;
      case 'dash': if (q) for (let j = 0; j < few(7); j++) bit(0, q.x + (rnd() - 0.5) * 0.3, FLOOR + 0.08, q.z + (rnd() - 0.5) * 0.3, -sin(q.yaw) * (0.8 + rnd() * 1.4), 0.4 * rnd(), -cos(q.yaw) * (0.8 + rnd() * 1.4), 0.4 + 0.2 * rnd(), 0.09, 0.24, DUST, 0.85); break;
      case 'bump': if (q) stars(q.x + sin(q.yaw) * 0.25, FLOOR + 1.2, q.z + cos(q.yaw) * 0.25, few(3), WHITE, 0.8); break;
      case 'swap': if (q) wave(q.x, FLOOR + 0.8, q.z, 0.8, RING[(c || 0) % 4], 0.4); break;
      case 'serve': { const h = idOf.hatch, hx = home[h][0] - 0.1, hz = home[h][1], hy = topOf(h); pop[h] = 1; bell = 1; stars(hx, hy + 0.1, hz, few(12), GOLD, 2.2); wave(hx, hy + 0.15, hz, 1, [1, 0.92, 0.5], 0.4); if (!reduced) for (let j = 0, m = min(low ? 6 : 10, 3 + round((ev.pay || 20) / 10) + (ev.combo || 1)); j < m; j++) { const b = bit(3, hx, hy, hz + (rnd() - 0.5) * 0.6, 0, 0, 0, 0.75, 0.13, 0.16, GOLD); b.goal = true; b.late = j * 0.05; b.spin = 9; b.high = 0.5 + 0.5 * rnd(); } break; }
      case 'wrong': ring = 0.4; break;
    }
  }

  // ---------------------------------------------------------------- one thing somebody can hold, or that lies somewhere
  const PLACED = [[[0, 0, 0.82]], [[-0.11, -0.03, 0.6], [0.11, 0.03, 0.6]], [[-0.115, -0.07, 0.52], [0.115, -0.06, 0.52], [0, 0.115, 0.52]]];
  function item(Q, it, x, y, z, yaw = 0, s = 1, sy = s, tip = 0, g = 0) {
    if (!it) return;
    if (it.k === 'food') { const F = FOODS[it.f]; if (F) Q.put(foodOf(it.f, stateOf(it.f, it.n, F.steps)), x, y, z, yaw, s, sy, tip, 0, g); }
    else if (it.k === 'plate') { const l = it.in || [], bowl = l.includes('noodle'); Q.put(thing(bowl ? 'bowl' : 'plate'), x, y, z, yaw, s, sy, tip, 0, g); const at = PLACED[min(l.length, 3) - 1]; for (let i = 0; i < min(l.length, 3); i++) { const [a, b, k] = at[i], c = cos(yaw), d = sin(yaw), e = bowl ? 0.8 : 1, F = FOODS[l[i]]; if (F) Q.put(foodOf(l[i], stateOf(l[i], F.steps.length, F.steps)), x + (a * c + b * d) * s * e, y + (bowl ? (l[i] === 'noodle' ? 0.10 : 0.15) : 0.024) * sy, z + (-a * d + b * c) * s * e, yaw + i, k * s * (bowl && l[i] === 'noodle' ? 1.2 : 1), k * sy, tip, 0, g); } }
    else if (it.k === 'dirty') for (let i = 0; i < min(it.n || 1, 7); i++) Q.put(thing('dirty'), x + 0.018 * sin(i * 2.6), y + i * 0.042 * sy, z + 0.018 * cos(i * 3.1), yaw + i * 1.9, s, sy, tip, 0, g);
    else if (it.k === 'spray') Q.put(thing('spray'), x, y, z, yaw, s * 1.15, sy * 1.15, tip, 0, g);
  }
  const mark = it => { if (!it) return 1; let h = it.k === 'food' ? 100 + FI[it.f] * 40 + it.n * 4 + round((it.t || 0) * 3) : it.k === 'plate' ? 3000 : it.k === 'dirty' ? 5000 + (it.n | 0) : 6000; if (it.in) for (const f of it.in) h = h * 17 + FI[f] + 1; return h; };
  const whole = l => l?.length && SHIFTS[shift] && Object.keys(SHIFTS[shift].dishes).some(d => { const p = DISHES[d].parts; return p.length === l.length && p.every(f => l.includes(f)); });
  const phase = s => { const it = s.it; if (!it || it.k !== 'food') return ''; const F = FOODS[it.f]; if (it.n < 0) return 'burnt'; return it.n >= F.steps.length ? 'done' : 'cook'; };
  const lateBy = (s, k) => s.h - (FOODS[s.it.f]?.time || 0);

  // ---------------------------------------------------------------- one picture
  let lensNow = null, view = { W: 844, H: 390, ppm: 48, px: 26, right: [1, 0], up: [0, -1] };
  function lens(w0, h0, inset, touch) { const l = lensNow = lensOf(w0, h0, inset, touch), d = hypot(l.from[0] - l.to[0], l.from[1] - l.to[1], l.from[2] - l.to[2]), ppm = l.scale / d; view = { W: w0, H: h0, ppm, px: clamp(ppm * 0.56, 25, 54), right: l.right, up: l.up }; U.uView.value.set(1 / w0, 1 / h0, 0, 0); const k = [-l.right[0] * 0.42 - l.up[0] * 0.42, 0.80, -l.right[1] * 0.42 - l.up[1] * 0.42], q = U.uKey.value.set(...k).normalize(), c = cos(at.yaw || 0), s = sin(at.yaw || 0); q.set(q.x * c + q.z * s, q.y, -q.x * s + q.z * c); return l; }
  // a sign above (x, y, z): moved ox, oy pixels; kind and how far as in SIGN_F
  const sign = (n, x, y, z, ox, oy, size, kind, k = 0, c = WHITE, a = 1) => signs.put(x, y, z, size, ox, oy, IC[n] ?? 0, kind + clamp(k) * 0.99, c[0], c[1], c[2], a);
  const GREEN = [0.27, 0.80, 0.30], AMBER = [1, 0.70, 0.12], RED = [0.95, 0.16, 0.08], BLUE = [0.25, 0.66, 0.95], tmp = new THREE.Vector3();
  function update(S, dt) {
    if (!S) return; if (S.shift !== undefined && S.shift !== shift) build(S.shift); if (shift < 0) return; dt = min(dt, 0.1); time += dt; U.uT.value = time % 600; ring = max(0, ring - dt); bell = max(0, bell - dt * 1.6);
    const night = look?.U?.dark?.value || 0; U.uLow.value.set(0.60 - 0.02 * night, 0.485 - 0.03 * night, 0.45 - 0.02 * night); U.uHigh.value.set(1.10, 1.03 - 0.03 * night, 0.94 - 0.10 * night);
    const { ppm, px, right, up } = view, st = S.st || [], ck = S.cooks || [], M = U.uMove.value, wall = SHIFTS[shift].burns;
    // where every place is now, which one is lit
    const steer = G.me | 0, lit = S.ph === 'over' ? -1 : ck[steer]?.s ?? -1;
    let mix_ = 17; const flames = []; moves.start(); signs.start(); flat.start(); air.start();
    // first look whether what lies still is still the same
    L.forEach((s, i) => { const p = S.pl?.[i]; let x = p ? p.x : s.x, z = p ? p.z : s.z; if (s.cart >= 0 && S.carts?.[s.cart]) { const c = S.carts[s.cart]; x = c[0]; z = c[1] + CART.slots[s.id.at(-1) === 'a' ? 0 : 1]; } home[i][0] = x; home[i][1] = z; const on = lit === i; lift[i] = on ? 0.035 : max(0, lift[i] - dt * 0.35); glow[i] = on ? 0.85 + 0.15 * sin(time * 7) : max(0, glow[i] - dt * 7); pop[i] = max(0, pop[i] - dt * 4.5); jump[i] = max(0, jump[i] - dt * 2); hit[i] = max(0, hit[i] - dt * 9); const f = st[i]?.f || 0; 
      const q = st[i], it = q?.it, fire = it && (COOKING[s.kind]), ph = fire ? phase(q) : ''; if (s.kind === 'steamer') lid[i] += ((ph === 'cook' ? 1 : 0) - lid[i]) * (1 - exp(-dt * 14)); if (lid[i] < 0.01) lid[i] = 0; else if (lid[i] > 0.99) lid[i] = 1;
      awake[i] = +(pop[i] > 0 || lift[i] > 0 || jump[i] > 0 || hit[i] > 0 || f > 0 || ph === 'cook' || ph === 'done' && wall && s.kind !== 'steamer' && lateBy(q) >= T.warn || lid[i] > 0 && lid[i] < 1 || s.cart >= 0 && S.roll > 0 && S.roll < 1 || ck.some(c => c.busy && c.s === i)); if (!awake[i]) mix_ = (mix_ * 31 + mark(it) * (i + 3) + (q?.n | 0) * 7 + (x * 64 | 0) + i * 977) % 9007199254; else mix_ = (mix_ * 31 + i) % 9007199254;
      M[i + 1].set(x - s.x + (s.kind === 'hatch' && ring > 0 ? sin(ring * 60) * 0.02 : 0), lift[i], z - s.z, f > 0.02 ? -0.6 - 0.4 * sin(time * 12 + i) : glow[i]); });
    for (const f of S.floor || []) mix_ = (mix_ * 31 + mark(f.it) + (f.x * 97 | 0) + (f.z * 89 | 0)) % 9007199254; const anew = mix_ !== over || lies.full; if (anew) { over = mix_; lies.start(); } lies.deaf = !anew;
    const wob = (i, k = 0.22) => { if (reduced) return [1, 1]; const p = pop[i], q = sin(p * PI * 2) * p * k; return [1 + q, 1 - q]; };
    L.forEach((s, i) => {
      const q = st[i] || { it: null, h: 0, f: 0, n: 0 }, it = q.it, [x, z] = home[i], [yaw, ox, oz] = W[i], y = s.y + TILE + lift[i], ph = phase(q), fire = COOKING[s.kind], cooking = fire && ph === 'cook', late = fire && ph === 'done' ? lateBy(q) : -1, burns = fire && s.kind !== 'steamer' && wall, warn = burns && late >= T.warn, g = q.f > 0.02 ? -0.8 : glow[i] * 0.6;
      // where the sign goes: out of the room; on the table and the carts up
      let sx = ox * right[0] + oz * right[1], sy = ox * up[0] + oz * up[1]; if (!ox && !oz) { if (s.cart >= 0 && view.W >= view.H) { sx = 1; sy = 0; } else sy = 1; } const sg = (n, far, size, kind, k, c, a) => sign(n, x, y + 0.12, z, sx * far, sy * far, size, kind, k, c, a);
      const busy = !!awake[i], Q = busy ? moves : lies, [wx, wy] = wob(i);
      const out = far => [x + ox * far, z + oz * far];
      if (s.kind === 'counter') { item(Q, it, x, y, z, yaw + 0.15, 0.98 * wx, 0.98 * wy, 0, g); }
      else if (s.kind === 'board') {
        const hand = ck.some(c => c.s === i && c.busy); let f = it; if (it?.k === 'food' && it.n === 0 && it.t > 0.5) f = { ...it, n: 1 }; const c = cos(yaw), d = sin(yaw);
        item(Q, f, x, y + 0.056, z, yaw + 0.1, (hand ? 0.92 + 0.05 * hit[i] : 0.92) * wx, (hand ? 0.92 - 0.10 * hit[i] : 0.92) * wy, 0, g);
        if (hand) { const a = time * 6 * PI, h = abs(cos(a)) ** 0.8, along = (((it?.t || 0) * 1.6) % 1 - 0.5) * 0.24; moves.put(thing('knife'), x + along * c, y + 0.07 + h * 0.2, z - along * d, yaw, 1.15, 1.15, h * 0.35, 0, 0);  }
        else Q.put(thing('knife'), x + 0.2 * c, y + 0.075, z - 0.2 * d, yaw, 1, 1, 0, PI / 2 - 0.05, g);
        if (it?.k === 'food' && it.t > 0 && it.n === 0) sg('cut', px * 0.95, px * 0.95, 2, it.t, GREEN);
      }
      else if (s.kind === 'steamer') {
        const o = 1 - ease(lid[i]), j = jump[i] > 0 ? sin(jump[i] * PI) * 0.25 : 0, rattle = cooking && !reduced ? abs(sin(time * 11 + i)) * 0.012 : 0, [lx, lz] = out(0.24 * o);
        if (it) item(Q, it, x, y + 0.14, z, yaw, 0.84 * wx, 0.84 * wy, 0, g); Q.put(thing('lid'), lx, y + 0.205 + 0.07 * o + j + rattle, lz, yaw, 1, 1, -1.0 * o, 0, g);
      }
      else if (s.kind === 'wok' || s.kind === 'pot') {
        const sh = warn && !reduced ? sin(time * 42) * 0.014 : cooking && !reduced ? sin(time * 13 + i) * 0.005 : 0, pan = s.kind, px_ = x + sh, base = y + 0.035; Q.put(thing(pan), px_, base, z + sh * 0.6, pan === 'wok' ? yaw - PI / 2 - 0.5 : yaw, wx, wy, 0, 0, g);
        if (pan === 'pot') Q.put(thing('water'), px_, base + 0.165, z, yaw + (cooking ? time * 0.4 : 0), 1, 1, 0, 0, g, it?.n < 0 ? SMOKE : null, it?.n < 0 ? 0.75 : 0);
        if (it) { const k = cooking ? clamp(q.h / (FOODS[it.f]?.time || 1)) : 0, toss = cooking && !reduced && pan === 'wok' ? abs(sin(time * 5 + i)) ** 3 * 0.05 : cooking && !reduced ? sin(time * 6 + i) * 0.012 : 0, F = FOODS[it.f], from = foodOf(it.f, stateOf(it.f, it.n, F.steps)); Q.put(k > 0.6 ? foodOf(it.f, stateOf(it.f, it.n + 1, F.steps)) : from, px_, base + (pan === 'pot' ? 0.15 : 0.06) + toss, z, yaw + (cooking ? sin(time * 2.4 + i) * 0.25 : 0), 0.92 * wx, 0.92 * wy, 0, 0, g, warn ? SMOKE : null, warn ? clamp((late - T.warn) / (T.burn - T.warn)) * 0.6 : 0); }
      }
      else if (s.kind === 'rack') { for (let j = 0; j < min(q.n | 0, 7); j++) Q.put(thing('plate'), x, y + 0.055 + j * 0.043, z, yaw, wx, wy, 0, 0, g); if (it) item(Q, it, x, y + 0.055, z, yaw, wx, wy, 0, g); }
      else if (s.kind === 'sink') { const n = q.n | 0, hand = ck.some(c => c.s === i && c.busy); if (n) { item(Q, { k: 'dirty', n }, x + (hand ? sin(time * 9) * 0.03 : 0), y + 0.015, z, yaw + (hand ? time * 1.5 : 0), 0.8, 0.8, 0, g); Q.put(thing('foam'), x, y + 0.01, z, yaw, 1, 1, 0, 0, g); } if (hand && (due[i] -= dt) < 0) { due[i] = low ? 0.16 : 0.09; bit(4, x + (rnd() - 0.5) * 0.5, y + 0.1, z + (rnd() - 0.5) * 0.35, (rnd() - 0.5) * 0.3, 0.45 + 0.4 * rnd(), 0, 0.7 + 0.5 * rnd(), 0.035, 0.075, [0.86, 0.97, 1], 0.95, -0.1); } if (n) sg('wash', px, px, q.h > 0 ? 2 : 1, q.h / T.wash, BLUE); }
      else if (s.kind === 'back') { if (q.n) { item(Q, { k: 'dirty', n: q.n }, x, FLOOR + 0.83 + lift[i], z, yaw, 0.96 * wx, 0.96 * wy, 0, g); sg('dirty', px * 0.9, px, 1); } }
      else if (s.kind === 'hook') { if (it) item(Q, it, x, FLOOR + 0.8 + lift[i], z, yaw - 0.6, wx, wy, 0, g); if (st.some(v => v?.f > 0) && it) sg('spray', px * 0.95, px * (1.15 + 0.1 * sin(time * 9)), 3, 0.5 + 0.5 * sin(time * 9), RED); }
      else if (s.kind === 'crate') { const on = lit === i; sg(s.food, px * (on ? 1.14 : 0.98), px * (on ? 1.32 : 1), on ? 4 : 1, 0, GOLD); } // the one you would take from: bigger, in gold
      if (s.kind === 'bin' && lit === i) sg('bin', px, px, 1);
      if (s.kind === 'hatch') { const a = ck.some(c => c.hold?.k === 'plate' && whole(c.hold.in)); sg('bell', px * 0.8, px * (a ? 1.12 + 0.1 * sin(time * 7) : 0.95) * (1 + bell * 0.3), a ? 4 : 1, 0, [1, 0.72, 0.1]); }
      // what a plate already has on it: small pictures beside each other
      if (it?.k === 'plate' && it.in?.length && !fire) plateSign(it.in, x, y + 0.15, z, sx, sy, px * 0.92, s.cart >= 0 || s.id[0] === 't' ? px * 0.95 : px * 0.95);
      if (fire) {
        const far = px * 1.02; if (q.f > 0.02) sg('fire', far, px * (1.15 + 0.08 * sin(time * 14)), 3, 0.5 + 0.5 * sin(time * 14), RED);
        else if (cooking) sg(it.f, far, px * 1.06, 2, q.h / (FOODS[it.f]?.time || 1), GREEN);
        else if (ph === 'burnt') sg('burnt', far, px * 1.1, 4, 0, [0.35, 0.3, 0.3]);
        else if (warn) { const u = 0.5 + 0.5 * sin(time * (9 + (late - T.warn) * 2.4)); sg('warn', far, px * (1.12 + 0.16 * u), 3, u, RED); }
        else if (ph === 'done') { const k = jump[i]; sg(it.f, far, px * (1.06 + 0.3 * k), 4, 0, GREEN); sign('tick', x, y + 0.12, z, sx * far + px * 0.42, sy * far - px * 0.36, px * 0.62, 0); }
        // steam and smoke; more when it is done, dark when it goes wrong
        if (it && (due[i] -= dt) < 0) { const dark = ph === 'burnt' || q.f > 0, c = dark ? SMOKE : warn ? GREY : STEAM; due[i] = (low ? 2 : 1) * (dark ? 0.16 : ph === 'done' ? 0.15 : 0.24); const b = bit(0, x + (rnd() - 0.5) * 0.24, y + (q.f > 0 ? 0.6 : 0.26), z + (rnd() - 0.5) * 0.2, (rnd() - 0.5) * 0.12, 0.55 + 0.3 * rnd(), 0, 0.9 + 0.4 * rnd(), 0.07, dark ? 0.27 : 0.2, c, dark ? 0.75 : ph === 'done' ? 0.6 : 0.42, -0.1, 0.6); b.spin = 0.4; }
      }
      if (q.f > 0.02) { const k = 0.55 + 0.45 * q.f; for (let j = 0; j < 4; j++) { const a = j * 1.7 + i, r = j ? 0.17 : 0; flames.push([x + cos(a) * r, y + 0.03 + (fire ? 0.1 : 0), z + sin(a) * r + 0.02 * j, 1, 0.27 * k * (j ? 0.8 : 1.2), (0.36 + 0.06 * sin(time * 9 + j * 2 + i)) * k * (j ? 0.85 : 1.25), j * 1.3 + i, 1, 1, 1, 1, 0]); } if (!fire) sg('fire', px, px * 1.1, 3, 0.5 + 0.5 * sin(time * 14), RED); if (!fire && (due[i] -= dt) < 0) { due[i] = low ? 0.35 : 0.2; bit(0, x, y + 0.6, z, 0.1 * (rnd() - 0.5), 0.7, 0, 1.1, 0.09, 0.28, SMOKE, 0.7, -0.1, 0.6); } }
      if (glow[i] > 0.01) { const big = s.kind === 'hatch' ? [0.36, 0.86] : s.kind === 'bin' ? [0.32, 0.32] : [s.hx + 0.03, s.hz + 0.03], yy = s.kind === 'crate' ? y + 0.27 : s.kind === 'bin' ? FLOOR + 0.6 : s.kind === 'hook' || s.kind === 'back' ? FLOOR + 0.815 : y + 0.004; flat.put(x - (s.kind === 'hatch' ? 0.05 : 0), yy, z, 2, big[0], big[1], 0, min(1, glow[i] * 1.2), 1, 0.93, 0.42, 0); }
      if (i === G.hint) { const h = reduced ? 0 : abs(sin(time * 4.2)) * 7; sign('arrow', x, y + 0.15, z, 0, px * 1.35 + h + (sy > 0.5 ? px * 0.7 : 0), px * 1.15, 0); }
    });
    // what lies on the floor, what flies
    if (lit < -1) { const f = (S.floor || []).find(f => -2 - f.id === lit); if (f) flat.put(f.x, FLOOR + 0.013, f.z, 1, 0.36, 0.36, 0, 1, 1, 0.9, 0.35, 0.8); }
    for (const f of S.floor || []) { item(lies, f.it, f.x, FLOOR + 0.01, f.z, (f.id || 0) * 1.3, 0.9); flat.put(f.x, FLOOR + 0.008, f.z, 0, 0.32, 0.32, 0, 0.9, 0.12, 0.05, 0.02, 0); }
    for (const f of S.fly || []) { const k = clamp(f.k), d = hypot(f.x1 - f.x0, f.z1 - f.z0), h = 0.35 + d * 0.17, x = mix(f.x0, f.x1, k), z = mix(f.z0, f.z1, k), y = FLOOR + 1.0 + 4 * h * k * (1 - k) + (f.s < 0 && !(f.c >= 0) ? -0.95 * k * k : 0); item(moves, f.it, x, y, z, k * 7, 0.95, 0.95, reduced ? 0 : sin(k * PI) * 0.6); flat.put(x, FLOOR + 0.009, z, 0, 0.26, 0.26, 0, 0.9, 0.12, 0.05, 0.02, 0); if (!reduced && (tick += dt) > 0.03) { tick = 0; bit(0, x, y + 0.08, z, 0, 0, 0, 0.25, 0.09, 0.03, WHITE, 0.6); } }
    // the people: a blot, a ring in their colour, an arrow over yours, and what they hold
    ck.forEach((c, i) => { const q = cookAt(S, i), x = q.x, z = q.z, yaw = q.yaw || 0, me = i === steer, alone = (S.people || 1) < 2, r = RING[(alone ? i : c.by ?? i) % 4]; cookPop[i] = max(0, cookPop[i] - dt * 4.5);
      flat.put(x, FLOOR + 0.007, z, 0, 0.42, 0.42, 0, 1, 0.10, 0.04, 0.02, 0); flat.put(x, FLOOR + 0.012, z, 1, me ? 0.47 : 0.4, me ? 0.47 : 0.4, 0, me ? 1 : 0.85, r[0], r[1], r[2], me ? 0.70 : 0.82);
      if (me && ck.some((v, j) => j !== i && v.by === c.by)) sign('arrow', x, FLOOR + 1.85, z, 0, px * 0.35 + (reduced ? 0 : 3 * sin(time * 5)), px * 0.72, 0);
      if (c.busy && c.hold?.k === 'spray') { if ((step[i] -= dt) < 0) { step[i] = low ? 0.05 : 0.03; const a = yaw + (rnd() - 0.5) * 0.5, v = 3.2 + rnd(); bit(0, x + sin(yaw) * 0.65, FLOOR + 1.1, z + cos(yaw) * 0.65, sin(a) * v, 0.1 + 0.3 * rnd(), cos(a) * v, 0.45, 0.06, 0.3, WHITE, 0.8, 0.5); } }
      else if (hypot(c.vx || 0, c.vz || 0) > 2.6 && !reduced) { if ((step[i] -= dt) < 0) { step[i] = low ? 0.26 : 0.16; bit(0, x - sin(yaw) * 0.2, FLOOR + 0.05, z - cos(yaw) * 0.2, 0, 0.25, 0, 0.4, 0.05, 0.13, DUST, 0.6); } }
      if (c.hold) { const p = reduced ? 0 : sin(cookPop[i] * PI * 2) * cookPop[i] * 0.22, s = me && lit >= 0 ? 0.05 : 0, hx = x + sin(yaw) * (HOLD.ahead + s), hz = z + cos(yaw) * (HOLD.ahead + s), hy = FLOOR + HOLD.up + (hypot(c.vx || 0, c.vz || 0) > 0.5 && !reduced ? abs(sin(time * 11 + i)) * 0.03 : 0); item(moves, c.hold, hx, hy, hz, yaw + (c.hold.k === 'spray' ? 0 : 0.15), 0.9 * (1 + p), 0.9 * (1 - p)); if (c.hold.k === 'plate' && c.hold.in?.length) plateSign(c.hold.in, x, FLOOR + 1.7, z, 0, 1, px * 0.86, px * 0.6); }
      const aim = me && G.aim && c.hold ? aimed(S, i) : null; if (aim) { const n = low ? 8 : 11, d = hypot(aim.x - x, aim.z - z), h = 0.35 + d * 0.17, land = aim.s >= 0 ? L[aim.s].y + TILE : aim.c >= 0 ? FLOOR + 1 : FLOOR + 0.02; for (let j = 1; j < n; j++) { const k = (j + (reduced ? 0 : time * 2.2 % 1) - 0.5) / n; air.put(mix(x, aim.x, k), FLOOR + 1.05 + 4 * h * k * (1 - k) + (land - FLOOR - 1.05) * k * k, mix(z, aim.z, k), 7, 0.075, 0.075, 0, 1, 1, 0.93, 0.5, 0); } flat.put(aim.x, land + 0.02, aim.z, 3, 0.36, 0.36, 0, 1, aim.s >= 0 || aim.c >= 0 ? 0.35 : 1, 1, aim.s >= 0 || aim.c >= 0 ? 0.4 : 0.85, 0); }
    });
    // everything in the air
    let goal = null; for (const b of bits) { if (!b.on) continue; if (b.late > 0) { b.late -= dt; continue; } b.t += dt; const k = b.t / b.life; if (k >= 1) { b.on = false; continue; } let x, y, z; if (b.goal) { if (!goal) goal = coinPlace(); const e = k * k * (3 - 2 * k), q = goal || [b.x, b.y + 3, b.z]; x = mix(b.x, q[0], e); y = mix(b.y, q[1], e) + sin(min(1, k * 1.6) * PI) * b.high; z = mix(b.z, q[2], e); } else { const dr = exp(-dt * (b.k === 0 ? 3 : 0.8)); b.vy -= b.g * dt; b.vx *= dr; b.vz *= dr; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; x = b.x; y = b.y; z = b.z; } b.r += b.spin * dt;
      const s = mix(b.s0, b.s1, b.k === 0 || b.k === 6 ? 1 - (1 - k) ** 2 : k), a = b.a * (b.k === 0 ? min(1, k * 8) * (1 - k * k) : b.k === 3 ? 1 : 1 - k ** 3); air.put(x, y, z, b.k, s, s, b.r, a, b.c[0], b.c[1], b.c[2], b.soft); }
    for (const f of flames) air.put(...f); // over the smoke
    if (anew) lies.end(); moves.end(); signs.end(); flat.end(); air.end();
  }
  function plateSign(l, x, y, z, sx, sy, size, far) { const n = l.length, gold = whole(l), d = size * 0.92; const side = abs(sx) > 0.5, down = side && view.H > view.W, ox = sx * far + (side && !down ? sx * (n - 1) * d / 2 : 0); l.forEach((f, i) => { const k = (i - (n - 1) / 2) * d; sign(f, x, y, z, ox + (down ? 0 : k), sy * far - (down ? k : 0), size * 0.94, gold ? 4 : 1, 0, [1, 0.70, 0.08]); }); }
  // the place on the screen where the coins go, as a place in the kitchen
  function coinPlace() { const p = G.coinAt?.(); if (!p || !w.camera) return null; const h = idOf.hatch; if (h === undefined) return null; tmp.set(home[h][0], 1.5, home[h][1]); group.localToWorld(tmp).project(w.camera); tmp.set(p[0] / view.W * 2 - 1, 1 - p[1] / view.H * 2, tmp.z).unproject(w.camera); group.worldToLocal(tmp); return [tmp.x, tmp.y, tmp.z]; }
  function clear() { shift = -1; for (const a of [lift, glow, pop, lid, jump, due, cookPop, step, hit]) a.fill(0); for (const b of bits) b.on = false; over = NaN; ring = bell = 0; for (const q of [lies, moves, flat, air, signs]) { q.start(); q.end(); } if (room) room.visible = false; }
  const lamps = () => [look?.sun, look?.hemi].filter(Boolean);
  const G = {
    group, layer: LAYER, build, update, event, lens, clear, me: 0, hint: -1, aim: false, drawn: null, coinAt: () => [view.W - 62, 28],
    light(on) { for (const o of lamps()) if (on) o.layers.enable(LAYER); else o.layers.disable(LAYER); },
    get time() { return time; }, // the clock of our knives: cooks.js moves the hands with it
    mesh(S) { const g = new THREE.BufferGeometry(), n = S.P.length / 3, N = new Int8Array(n * 4), C = new Uint8Array(S.C); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) N[i * 4 + j] = S.N[i * 3 + j] * 127; g.setAttribute('position', new THREE.Float32BufferAttribute(S.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aS', new THREE.BufferAttribute(new Int16Array(n), 1)); g.setIndex(S.I); const o = new THREE.Mesh(g, solid); o.layers.enable(LAYER); return o; }, // a shape in our paint, for on somebody's head. Who asks for it throws its geometry away
    get tris() { return { room: (room?.geometry.index.count || 0) / 3, lies: lies.tris, moves: moves.tris }; },
    dispose() { G.light(false); group.removeFromParent(); for (const o of own) o.dispose(); own.length = 0; room = null; },
  };
  return G;
}
