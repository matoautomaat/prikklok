// The great hand of 47 Sky Hand, as a body: one smooth skin round a few rods (worked out here, nothing to load), with bones, so that it opens and closes.
//   const h = createHand()     h.mesh: put it in a scene       h.curl(k, thumb, spread) 0: flat and open · .5: a grip · 1: a fist       h.wrist(q) how far the arm bends back
//   h.place(at, palm, tips, size)   at: the middle of the palm · palm: where it looks · tips: where the fingers point (all in the world)       h.dispose()
//   h.look: { melt 0..1 how far it has gone to light, glow 0..1 the sign in its palm, hue: the colour of its veins, dim: how bright its skin is, sun: where the light comes from }
// In its own numbers the wrist is 0,0,0, the fingers go up (y), the palm looks along z and the thumb is on the side of x; the longest finger ends at 2.45.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
const { max, min, exp, sqrt, hypot, cos, sin, abs } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
// where a finger begins, how it leans, its three lengths, its thickness
const FINGERS = [[.4, 1.12, .1, [.5, .34, .25], .15], [.13, 1.2, .02, [.56, .38, .27], .155], [-.14, 1.14, -.07, [.52, .35, .25], .148], [-.385, .99, -.18, [.39, .27, .21], .125]];
const THUMB = [V(.27, .26, .1), V(.61, .6, .2), V(.8, .9, .25), V(.9, 1.17, .27)], MID = V(0, .68, .16);
export const RODS = []; // [ax, ay, az, bx, by, bz, ra, rb, bone]
const JOINTS = [[V(), -1], [V(), 0]]; // place, parent
{ const rod = (a, b, ra, rb, bone) => RODS.push([a.x, a.y, a.z, b.x, b.y, b.z, ra, rb, bone]);
  for (const x of [-.12, .12]) rod(V(x, .12, 0), V(x * 1.35, -2.1, -.02), .235, .36, 1);
  FINGERS.forEach(([x, y, lean, l, r]) => { const d = V(sin(lean), cos(lean), 0), p = V(x, y, 0); rod(V(x * .55, .1, 0), p, .22, r + .03, 0); let from = 0; l.forEach((n, i) => { const q = p.clone().addScaledVector(d, n); JOINTS.push([p.clone(), from]); from = JOINTS.length - 1; rod(p, q, r * (1 - i * .1), r * (.9 - i * .1), from); p.copy(q); }); });
  let from = 0; for (let i = 0; i < 3; i++) { JOINTS.push([THUMB[i].clone(), from]); from = JOINTS.length - 1; rod(THUMB[i], THUMB[i + 1], [.21, .165, .145][i], [.165, .145, .12][i], from); }
  rod(V(.26, .3, .1), V(.36, .52, .14), .2, .17, 0); rod(V(-.3, .28, .07), V(-.36, .62, .06), .19, .16, 0); } // the two balls of the palm
const far = (m, x, y, z) => { const ax = m[0], ay = m[1], az = m[2], bx = m[3] - ax, by = m[4] - ay, bz = m[5] - az, px = x - ax, py = y - ay, pz = z - az, u = max(0, min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return hypot(px - bx * u, py - by * u, pz - bz * u) - (m[6] + (m[7] - m[6]) * u); };
// How far a point is from the skin (below 0: inside). Rods of one finger flow into each other; two fingers hardly do, so they stay apart.
export function skin(x, y, z) {
  let palm = 9, all = 9; const k = .09; for (const m of RODS) if (m[8] < 2) { const d = far(m, x, y, z), h = max(0, .16 - abs(palm - d)) / .16; palm = min(palm, d) - h * h * .04; } all = palm;
  for (let f = 0; f < 5; f++) { let d = 9; for (const m of RODS) if (m[8] >= 2 + f * 3 && m[8] < 5 + f * 3) { const q = far(m, x, y, z), h = max(0, .05 - abs(d - q)) / .05; d = min(d, q) - h * h * .0125; } const near = y < 1.32 || f === 4 ? k : k * max(.12, 1 - (y - 1.32) * 6), h = max(0, near - abs(all - d)) / near; all = min(all, d) - h * h * near * .25; }
  const hollow = hypot(x - .02, (y - .7) * .85, z - .56) - .4, h = max(0, .12 - abs(all + hollow)) / .12; return max(all, -hollow) + h * h * .03;
}
const STEP = .062, BOX = [-.72, -2.05, -.48, 1.12, 2.62, .6];
// The skin as triangles: one point in every box of the grid that the skin goes through, pulled onto it.
export function* build() {
  const nx = Math.ceil((BOX[3] - BOX[0]) / STEP) + 1, ny = Math.ceil((BOX[4] - BOX[1]) / STEP) + 1, nz = Math.ceil((BOX[5] - BOX[2]) / STEP) + 1, f = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), at = new Int32Array(f.length).fill(-1), P = [], N = [], I = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) f[id(i, j, k)] = skin(BOX[0] + i * STEP, BOX[1] + j * STEP, BOX[2] + k * STEP); if (j % 8 === 7) yield; }
  const C = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], g = [0, 0, 0];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { if (!i && j % 4 === 3) yield;
    const o = id(i, j, k); let n = 0, x = 0, y = 0, z = 0; for (const [a, b] of E) { const u = f[o + C[a]], v = f[o + C[b]]; if (u < 0 === v < 0) continue; const s = u / (u - v), q = b - a; x += (a & 1) + (q === 1 ? s : 0); y += (a >> 1 & 1) + (q === 2 ? s : 0); z += (a >> 2) + (q === 4 ? s : 0); n++; } if (!n) continue;
    x = BOX[0] + (i + x / n) * STEP; y = BOX[1] + (j + y / n) * STEP; z = BOX[2] + (k + z / n) * STEP; const e = .012; for (let r = 0; r < 2; r++) { const d = skin(x, y, z); g[0] = skin(x + e, y, z) - skin(x - e, y, z); g[1] = skin(x, y + e, z) - skin(x, y - e, z); g[2] = skin(x, y, z + e) - skin(x, y, z - e); const l = sqrt(g[0] ** 2 + g[1] ** 2 + g[2] ** 2) || 1; for (let q = 0; q < 3; q++) g[q] /= l; if (!r) { x -= g[0] * d * .8; y -= g[1] * d * .8; z -= g[2] * d * .8; } }
    at[o] = P.length / 3; P.push(x, y, z); N.push(...g); }
  const side = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = id(i, j, k), s = f[o] < 0; if (s !== f[o + 1] < 0) side(at[o - nx - nx * ny], at[o - nx * ny], at[o - nx], at[o], !s); if (s !== f[o + nx] < 0) side(at[o - 1 - nx * ny], at[o - nx * ny], at[o - 1], at[o], s); if (s !== f[o + nx * ny] < 0) side(at[o - 1 - nx], at[o - nx], at[o - 1], at[o], !s); }
  const n = P.length / 3, bone = new Uint8Array(n * 4), full = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) { if (v % 300 === 299) yield; const d = new Array(JOINTS.length).fill(9); for (const m of RODS) d[m[8]] = min(d[m[8]], far(m, P[v * 3], P[v * 3 + 1], P[v * 3 + 2])); const l = d.map((q, i) => [i, q]).sort((a, b) => a[1] - b[1]).slice(0, 4), w = l.map(q => exp((l[0][1] - q[1]) * 26)), sum = w.reduce((a, b) => a + b); l.forEach((q, i) => { bone[v * 4 + i] = q[0]; full[v * 4 + i] = w[i] / sum; }); }
  for (let v = 0; v < n; v++) { const y = P[v * 3 + 1] + .7; if (y < 0) { P[v * 3 + 1] = -.7 + y * 6; P[v * 3] *= 1 - y * .16; P[v * 3 + 2] *= 1 - y * .16; } } // the arm is long: it comes out of the clouds
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); G.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); G.setAttribute('skinIndex', new T.BufferAttribute(bone, 4)); G.setAttribute('skinWeight', new T.BufferAttribute(full, 4)); G.setIndex(I); return G;
}
let made = null, work = null; // once, kept: the film can come more than once in an evening
const shape = () => { if (!made) { work ||= build(); let q; do q = work.next(); while (!q.done); made = q.value; } return made; };
// Made in bites of a few thousandths of a second while you still fight, so that nothing stands still.
export function ready() { if (made) return; work ||= build(); const end = performance.now() + 3; let q; do q = work.next(); while (!q.done && performance.now() < end); if (q.done) made = q.value; else setTimeout(ready, 24); }
const vertexShader = `
#include <common>
#include <skinning_pars_vertex>
varying vec3 vN, vP, vB, vM;
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vB = position; vM = normal; vec4 w = modelMatrix * vec4(transformed, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const fragmentShader = `
uniform vec3 sun, hue; uniform float t, melt, glow, dim; varying vec3 vN, vP, vB, vM;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.5453); }
float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float ring(float r, float at, float w){ return smoothstep(w, w * .35, abs(r - at)); }
void main(){
  vec3 N = normalize(vN), E = normalize(cameraPosition - vP), L = normalize(sun); float q = n(vB * 3.2 + vec3(0., -t * .35, 0.)), z = n(vB * 9. + vec3(q * 2., -t * .6, 0.));
  float gone = max(melt * 1.25 - .12, smoothstep(-5.2, -8.4, vB.y) * 1.1); float rest = q * .65 + z * .35 - gone; if (rest < 0.) discard;
  N = normalize(N + (vec3(n(vB * 6.), n(vB * 6. + 7.), n(vB * 6. + 13.)) - .5) * .28);
  float d = dot(N, L), lit = smoothstep(-.25, .95, d), rim = pow(1. - max(dot(N, E), 0.), 2.6);
  vec3 c = mix(vec3(.055, .045, .10), vec3(.74, .47, .20), lit); c = mix(c, vec3(1., .86, .60), smoothstep(.5, 1., d) * .8); c *= .72 + .45 * q;
  float vein = smoothstep(.035, .0, abs(n(vB * vec3(3.4, 1.7, 3.4) + 5.) - .5)); c *= dim; c += hue * vein * (.22 + .5 * glow);
  c += mix(hue, vec3(1., .85, .6), .35) * rim * (.5 + .45 * lit) * (.4 + .6 * dim);
  float r = length((vB.xy - vec2(.01, .68)) * vec2(1., .95)), a = atan(vB.y - .68, vB.x - .01), front = smoothstep(.25, .6, vM.z) * step(0., vB.z);
  float sign = ring(r, .3, .022) + ring(r, .235, .012) + ring(r, .1, .02) + step(.1, r) * step(r, .235) * smoothstep(.16, .05, abs(fract(a / 6.28318 * 8. + t * .05) - .5)) + smoothstep(.07, .0, r);
  c += mix(hue, vec3(1.), .25) * front * (sign * 1.7 + exp(-r * r * 9.) * .7) * glow;
  c += mix(hue, vec3(1.), .2) * smoothstep(.09, 0., rest) * step(.001, gone) * 1.6;
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;
const skinOf = look => new T.ShaderMaterial({ uniforms: { sun: { value: look.sun }, hue: { value: look.hue }, dim: { value: 1 }, t: { value: 0 }, melt: { value: 0 }, glow: { value: 0 } }, vertexShader, fragmentShader, toneMapped: false });
export function handPaint() { const g = new T.BufferGeometry(), A = { position: 3, normal: 3, skinIndex: 4, skinWeight: 4 }; for (const k in A) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A[k] * 3), A[k])); return new T.SkinnedMesh(g, skinOf({ sun: V(), hue: new T.Color() })); } // its paint only, for the film that makes it ready (finale_47.js)
export function createHand() {
  const G = shape(), bones = JOINTS.map(() => new T.Bone()), look = { melt: 0, glow: 0, dim: 1, hue: new T.Color(0xffb84a), sun: V(.4, .7, .3) }; JOINTS.forEach(([p, from], i) => { bones[i].position.copy(p); if (from >= 0) { bones[i].position.sub(JOINTS[from][0]); bones[from].add(bones[i]); } });
  const mat = skinOf(look), mesh = new T.SkinnedMesh(G, mat); mesh.name = 'sky-hand'; mesh.frustumCulled = false; mesh.boundingSphere = new T.Sphere(V(), 99); mesh.userData.first = true; mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new T.Skeleton(bones));
  const X = V(), Y = V(), Z = V(), M = new T.Matrix4(), shut = V(.5, .8, .1).normalize().cross(V(-1, .25, .55)).normalize(), q = V();
  return { mesh, look, bones,
    curl(k, thumb = k, spread = 0) { for (let f = 0; f < 4; f++) for (let i = 0; i < 3; i++) bones[2 + f * 3 + i].rotation.set([1.5, 1.6, 1.05][i] * k * (1 + .06 * (f - 1.5) * (1 - k)) - (i ? 0 : .1 * spread), 0, i ? 0 : [-.16, -.04, .08, .2][f] * spread * (1 - k)); for (let i = 0; i < 3; i++) bones[14 + i].quaternion.setFromAxisAngle(shut, [.75, .6, .75][i] * thumb - (i ? 0 : .22 * spread)); },
    wrist(k) { bones[1].rotation.set(k, 0, 0); },
    place(at, palm, tips, size) { Z.copy(palm).normalize(); Y.copy(tips).addScaledVector(Z, -Z.dot(tips)).normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); mesh.quaternion.setFromRotationMatrix(M); mesh.scale.setScalar(size); mesh.position.copy(at).sub(q.copy(MID).multiplyScalar(size).applyQuaternion(mesh.quaternion)); mesh.updateMatrixWorld(true); },
    step(t) { const u = mat.uniforms; u.t.value = t; u.melt.value = look.melt; u.glow.value = look.glow; u.dim.value = look.dim; mesh.visible = look.melt < 1; },
    dispose() { mesh.removeFromParent(); mesh.skeleton.dispose(); mat.dispose(); } }; // its shape is kept for the next time
}
