// ECHO ISLES: the shapes of what you find once (finds.js): a lucky cat that waves, the ribs and rims that make a small chest a
// treasure chest, the awning you can jump on. Made here, out of round forms with painted points: nothing to load.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
const { cos, sin, PI, min, max } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), clamp = x => max(0, min(1, x));

// puts forms together in one. add(form, colour or f(x, y, z) -> colour, { at, turn, size, arm })
export function maker() {
  const pos = [], nor = [], col = [], arm = [], idx = []; let n = 0; const M = new THREE.Matrix4(), N = new THREE.Matrix3(), p = V(), q = V();
  return {
    add(g, paint, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], swing = 0 } = {}) {
      M.compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), V(...size)); N.getNormalMatrix(M); const P = g.attributes.position, O = g.attributes.normal, one = typeof paint === 'function' ? null : C(paint);
      for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const raw = p.clone(); p.applyMatrix4(M); q.fromBufferAttribute(O, i).applyMatrix3(N).normalize(); const c = one || paint(p.x, p.y, p.z, raw); pos.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); col.push(c.r, c.g, c.b); arm.push(swing); }
      const I = g.index; for (let i = 0; i < (I ? I.count : P.count); i++) idx.push(n + (I ? I.getX(i) : i)); n += P.count; g.dispose(); return this;
    },
    done() { const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k); g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('color', f(col, 3)); g.setAttribute('arm', f(arm, 1)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(idx); g.computeBoundingSphere(); return g; },
  };
}
const ball = (a = 9, b = 6) => new THREE.SphereGeometry(1, a, b), lathe = (l, k = 18) => new THREE.LatheGeometry(l.map(([r, y]) => new THREE.Vector2(r, y)), k), hoop = (r, t, a = 6, b = 22, arc = PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);

// 0.62 high, it sits on y = 0 and looks to +z; the right paw (its own) goes up and down: SHOULDER is its hinge
export const SHOULDER = [-0.155, 0.31, 0.03];
export function catShape() {
  const m = maker(), white = C('#fffaf0'), warm = C('#ecdcc6'), fur = C('#f0a04a'), dark = '#3a2a2c', red = '#d8432f', gold = '#f2b63c', pink = '#f3a59b', mix = (a, b, k) => a.clone().lerp(b, clamp(k));
  const coat = (x, y, z) => { const c = mix(warm, white, (y - 0.02) * 4 + z * 1.2 + 0.2), s = max(1 - Math.hypot(x - 0.13, y - 0.56, z + 0.03) / 0.115, 1 - Math.hypot(x + 0.15, y - 0.17, z + 0.12) / 0.13); return mix(c, fur, s * 7); }; // two warm spots, like brush strokes
  m.add(lathe([[0, 0], [0.17, 0], [0.205, 0.03], [0.215, 0.1], [0.195, 0.19], [0.155, 0.28], [0.115, 0.34], [0, 0.36]], 14), coat, { size: [1, 1, 0.92] });
  m.add(ball(15, 10), coat, { at: [0, 0.445, 0.02], size: [0.185, 0.155, 0.155] });
  for (const s of [-1, 1]) {
    m.add(new THREE.ConeGeometry(0.068, 0.125, 7, 2), coat, { at: [s * 0.115, 0.588, 0.0], turn: [0, 0, -s * 0.3], size: [1, 1, 0.62] });
    m.add(new THREE.ConeGeometry(0.038, 0.08, 5, 1), pink, { at: [s * 0.113, 0.582, 0.024], turn: [0.1, 0, -s * 0.3], size: [1, 1, 0.5] });
    m.add(hoop(0.036, 0.0085, 4, 7, PI), dark, { at: [s * 0.075, 0.462, 0.163], turn: [-0.05, s * 0.42, 0] }); // eyes that smile
    m.add(ball(6, 4), pink, { at: [s * 0.122, 0.418, 0.128], size: [0.026, 0.017, 0.012], turn: [0, s * 0.7, 0] });
    m.add(ball(7, 5), coat, { at: [s * 0.024, 0.405, 0.168], size: [0.034, 0.026, 0.02] }); // its muzzle
    for (const k of [0, 1]) m.add(new THREE.CylinderGeometry(0.003, 0.0045, 0.085, 3, 1, true), '#a98f7c', { at: [s * 0.148, 0.424 - k * 0.026, 0.148], turn: [0, s * 0.5, PI / 2 + s * (0.16 - k * 0.32)] });
    m.add(ball(8, 5), white, { at: [s * 0.1, 0.028, 0.15], size: [0.062, 0.036, 0.075] }); // feet
  }
  m.add(ball(7, 5), '#c9574f', { at: [0, 0.424, 0.187], size: [0.014, 0.010, 0.010] });
  m.add(hoop(0.127, 0.021, 5, 16), red, { at: [0, 0.327, 0.006], turn: [PI / 2 + 0.06, 0, 0], size: [1, 0.95, 1] }).add(ball(10, 8), gold, { at: [0, 0.296, 0.135], size: [0.034, 0.034, 0.03] }).add(ball(6, 4), dark, { at: [0, 0.284, 0.162], size: [0.009, 0.012, 0.006] });
  // its own left paw holds a long gold coin
  m.add(ball(14, 6), (x, y, z, r) => C(Math.hypot(r.x, r.y) > 0.82 ? '#d3902a' : gold), { at: [0.05, 0.165, 0.195], size: [0.072, 0.108, 0.02], turn: [-0.12, 0.2, -0.12] }).add(new THREE.BoxGeometry(0.014, 0.1, 0.008), '#b06a1c', { at: [0.054, 0.167, 0.214], turn: [-0.12, 0.2, -0.12] });
  for (const y of [0.028, -0.02]) m.add(new THREE.BoxGeometry(0.05, 0.012, 0.008), '#b06a1c', { at: [0.054, 0.167 + y, 0.214 - y * 0.12], turn: [-0.12, 0.2, -0.12] });
  m.add(ball(10, 8), coat, { at: [0.142, 0.215, 0.115], size: [0.052, 0.095, 0.058], turn: [0.55, 0, 0.5] }).add(ball(9, 7), white, { at: [0.108, 0.152, 0.185], size: [0.044, 0.038, 0.034] });
  // the paw that waves
  m.add(ball(10, 9), coat, { at: [-0.185, 0.4, 0.045], size: [0.05, 0.13, 0.052], turn: [0.08, 0, 0.16], swing: 1 }).add(ball(11, 8), white, { at: [-0.202, 0.522, 0.066], size: [0.06, 0.056, 0.05], swing: 1 });
  for (const x of [-0.03, 0, 0.03]) m.add(ball(6, 4), pink, { at: [-0.202 + x, 0.54 - Math.abs(x) * 0.3, 0.112], size: [0.011, 0.012, 0.006], swing: 1 }); m.add(ball(7, 5), pink, { at: [-0.202, 0.507, 0.114], size: [0.02, 0.014, 0.006], swing: 1 });
  const tail = new THREE.CatmullRomCurve3([V(0.05, 0.05, -0.17), V(0.17, 0.05, -0.23), V(0.25, 0.1, -0.16), V(0.235, 0.19, -0.13)]); m.add(new THREE.TubeGeometry(tail, 6, 0.034, 6), coat).add(ball(8, 6), fur.getStyle(), { at: [0.235, 0.195, -0.13], size: [0.04, 0.045, 0.04] });
  return m.done();
}
// The same cat in fewer triangles, for further away and for weak phones: same outline, colours and waving paw, without whiskers, toes and the marks on the coin.
// far: from where nobody sees its face any more than as a few dots
export const CAT_NEAR = 6; // metres: closer than this the better of the two forms
export function catLight(far = false) {
  const m = maker(), white = C('#fffaf0'), warm = C('#ecdcc6'), fur = C('#f0a04a'), dark = '#3a2a2c', red = '#d8432f', gold = '#f2b63c', pink = '#f3a59b', b = (n, k) => (far ? ball(max(5, n - 3), max(3, k - 2)) : ball(n, k));
  const coat = (x, y, z) => { const c = warm.clone().lerp(white, clamp((y - 0.02) * 4 + z * 1.2 + 0.2)), s = max(1 - Math.sqrt((x - 0.13) ** 2 + (y - 0.56) ** 2 + (z + 0.03) ** 2) / 0.115, 1 - Math.sqrt((x + 0.15) ** 2 + (y - 0.17) ** 2 + (z + 0.12) ** 2) / 0.13); return c.lerp(fur, clamp(s * 7)); };
  m.add(lathe(far ? [[0.18, 0], [0.215, 0.1], [0.155, 0.28], [0.1, 0.35]] : [[0.17, 0], [0.215, 0.09], [0.195, 0.19], [0.155, 0.28], [0.11, 0.35]], far ? 7 : 10), coat, { size: [1, 1, 0.92] });
  m.add(b(11, 7), coat, { at: [0, 0.445, 0.02], size: [0.185, 0.155, 0.155] });
  for (const s of [-1, 1]) {
    m.add(new THREE.ConeGeometry(0.068, 0.125, far ? 4 : 5, 1, true), coat, { at: [s * 0.115, 0.588, 0.0], turn: [0, 0, -s * 0.3], size: [1, 1, 0.62] });
    m.add(hoop(0.036, far ? 0.012 : 0.0095, 3, far ? 3 : 5, PI), dark, { at: [s * 0.075, 0.462, 0.163], turn: [-0.05, s * 0.42, 0] });
    if (far) continue; m.add(new THREE.ConeGeometry(0.038, 0.08, 3, 1, true), pink, { at: [s * 0.113, 0.582, 0.024], turn: [0.1, 0, -s * 0.3], size: [1, 1, 0.5] });
    m.add(ball(5, 3), pink, { at: [s * 0.122, 0.418, 0.128], size: [0.026, 0.017, 0.012], turn: [0, s * 0.7, 0] }).add(ball(6, 4), white, { at: [s * 0.1, 0.028, 0.15], size: [0.062, 0.036, 0.075] });
  }
  if (!far) m.add(ball(6, 4), white, { at: [0, 0.405, 0.166], size: [0.056, 0.027, 0.02] }).add(ball(4, 3), '#c9574f', { at: [0, 0.424, 0.187], size: [0.014, 0.010, 0.010] });
  m.add(hoop(0.127, 0.021, far ? 3 : 4, far ? 7 : 10), red, { at: [0, 0.327, 0.006], turn: [PI / 2 + 0.06, 0, 0], size: [1, 0.95, 1] }).add(b(6, 5), gold, { at: [0, 0.296, 0.135], size: [0.034, 0.034, 0.03] });
  m.add(b(9, 5), gold, { at: [0.05, 0.165, 0.195], size: [0.072, 0.108, 0.02], turn: [-0.12, 0.2, -0.12] }); if (!far) m.add(new THREE.PlaneGeometry(0.014, 0.1), '#b06a1c', { at: [0.054, 0.167, 0.219], turn: [-0.12, 0.2, -0.12] }).add(ball(6, 5), coat, { at: [0.142, 0.215, 0.115], size: [0.052, 0.095, 0.058], turn: [0.55, 0, 0.5] });
  m.add(b(7, 5), coat, { at: [-0.185, 0.4, 0.045], size: [0.05, 0.13, 0.052], turn: [0.08, 0, 0.16], swing: 1 }).add(b(8, 5), white, { at: [-0.202, 0.522, 0.066], size: [0.06, 0.056, 0.05], swing: 1 }); if (!far) m.add(ball(5, 3), pink, { at: [-0.202, 0.507, 0.114], size: [0.02, 0.014, 0.006], swing: 1 });
  const tail = new THREE.CatmullRomCurve3([V(0.05, 0.05, -0.17), V(0.17, 0.05, -0.23), V(0.25, 0.1, -0.16), V(0.235, 0.19, -0.13)]); m.add(new THREE.TubeGeometry(tail, far ? 3 : 4, 0.036, far ? 3 : 4), coat);
  return m.done();
}
// turns the waving paw in the shader, each cat at its own moment. paint: a material of look.toon
export function waving(paint) {
  const m = paint.clone(), first = paint.onBeforeCompile, key = paint.customProgramCacheKey, [x, y, z] = SHOULDER; m.name = 'cats'; m.userData.reach = .6; /* the paw goes no further (around.js) */
  m.onBeforeCompile = function (s, r) { first.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float arm;').replace('#include <begin_vertex>', `#include <begin_vertex>
  if (arm > 0.5) { float w = 0.0;
    #ifdef USE_INSTANCING
      w = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z;
    #endif
    float a = -0.12 + 0.42 * sin(skTime * 3.0 + w), c = cos(a), s = sin(a); vec3 q = transformed - vec3(${x}, ${y}, ${z}); transformed = vec3(${x}, ${y}, ${z}) + vec3(q.x, q.y * c - q.z * s, q.y * s + q.z * c); }`); };
  m.customProgramCacheKey = () => key.call(m) + '|cats'; return m;
}

// a cloth on four posts; y = 0 is the cloth, 1.5 wide to each side, it hangs a little through
export function awningShape(h = 0.75) {
  const m = maker(), n = 12, wood = '#8a5a34', a = C('#d9503a'), b = C('#fff3dc');
  const wedge = (k, r) => new THREE.RingGeometry(0.16, r, 6, 6, k / n * PI * 2, PI * 2 / n); for (let k = 0; k < n; k++) { const e = wedge(k, 1.5), P = e.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, -0.1 * (1 - Math.hypot(P.getX(i), P.getY(i)) / 1.5)); e.computeVertexNormals(); m.add(e, (k % 2 ? a : b).getStyle(), { turn: [-PI / 2, 0, 0] }); }
  m.add(ball(14, 6), '#f2b63c', { at: [0, -0.09, 0], size: [0.2, 0.045, 0.2] }); m.add(hoop(1.5, 0.055, 6, 40), '#a5381f', { turn: [PI / 2, 0, 0] });
  for (let k = 0; k < n; k++) { const t = (k + 0.5) / n * PI * 2; m.add(ball(8, 5), (k % 2 ? a : b).getStyle(), { at: [cos(t) * 1.52, -0.12, -sin(t) * 1.52], size: [0.33, 0.17, 0.035], turn: [0, t + PI / 2, 0] }); } // the edge hangs in tongues
  for (let k = 0; k < 4; k++) { const t = k * PI / 2 + PI / 4, x = cos(t) * 1.4, z = sin(t) * 1.4; m.add(new THREE.CylinderGeometry(0.055, 0.07, h, 8), wood, { at: [x, -h / 2, z] }); m.add(ball(8, 6), '#f2b63c', { at: [x, 0.05, z], size: [0.085, 0.085, 0.085] }); }
  return m.done();
}
// what makes it a treasure: gold corners, a rim, a lock like a cloud, small feet. In the measure of the small chest (1 x 0.7 x 0.7); lid: apart, its origin at the hinge
export function trimShape() {
  const m = maker(), gold = '#f2b63c', deep = '#c98322', box = (x, y, z, a, b, c, p = gold) => m.add(new THREE.BoxGeometry(a, b, c), p, { at: [x, y, z] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) { m.add(new THREE.CylinderGeometry(0.052, 0.062, 0.46, 8), gold, { at: [x * 0.49, 0.23, z * 0.34] }); m.add(ball(9, 7), deep, { at: [x * 0.5, 0.03, z * 0.35], size: [0.095, 0.05, 0.095] }); }
  for (const z of [-1, 1]) { box(0, 0.42, z * 0.355, 0.98, 0.05, 0.03); box(0, 0.05, z * 0.355, 0.98, 0.05, 0.03, deep); }
  for (const [x, y, r] of [[0, 0.3, 0.095], [-0.085, 0.27, 0.06], [0.085, 0.27, 0.06], [0, 0.215, 0.055]]) m.add(ball(12, 7), gold, { at: [x, y, 0.368], size: [r, r, 0.03] });
  return m.done();
}
