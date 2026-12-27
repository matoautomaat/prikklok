// WOLKENTUIN: THE AWAKE GARDEN. The haunted land for one day as it was before the hundred year night: a summer morning. The same ground, the same walls; only the
// looks change, with one dial.
//   createAwake({ w, look, C, H }) -> { set(k, from), k, update(dt, me), dispose }
//     set(k): 0 = haunted, 1 = awake, all over the land at once. set(k, { x, z }): the same dial, but the garden wakes up in a ring that runs out from that place
//     (film 2: the pond), and set(k, from) with k going down lets the dusk come back in the same way
// What was there gets other colours: ground, grass and water in nature.js (nWake), the light in look.js (wake), house and trees in haunt_house.js (uWake).
// What is added stands here, in few draws: crowns on the bare trees (1), flowers, roses, ferns and butterflies (1), lilies (1), fish (1).
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { GROVE, FENCE, POND, GATE, STONES, PORCH, WINDOWS, ROOMS } from '../../places/haunt.js';
import { flowerSheet, CELLS, at } from './paint.js';
const { min, max, abs, hypot, sin, cos, PI, sqrt, floor } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const FAR = 78, EDGE = 5; // as far as the ring has to run, and how wide its edge is (nAwake in nature.js)

// how much of every flower grows at a place: long drifts that lie beside each other
const wave = (x, z, a, b, c) => sin(x * a + z * b + c) + .6 * sin(x * b * 1.7 - z * a * 1.9 + c * 2.3) + .35 * sin(x * .31 + z * .27 + c * 5);
export function fieldAt(x, z) { const l = [['blue', wave(x, z, .11, .17, 1.2)], ['yellow', wave(x, z, .15, -.09, 3.9)], ['white', wave(x, z, -.08, .19, 5.6)], ['lupin', wave(x, z, .19, .12, 2.6) - .75], ['mixed', wave(x, z, .07, -.21, .4) - .1]].sort((a, b) => b[1] - a[1]); return { kind: l[0][0], much: clamp(l[0][1] * .8 + .1), second: l[1][0] }; }
const TINT = { blue: [70, 116, 236], yellow: [255, 212, 52], white: [246, 247, 252], lupin: [128, 116, 228], mixed: [240, 200, 170] };
const toLine = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], u = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)); return hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dz * u); };

const VERT = `attribute vec4 aA, aB, aC; uniform float nT, uFar; uniform vec4 nWake; uniform vec3 nWind, nMe; varying vec2 vU; varying vec3 vW; varying float vH, vS;
void main() { // aA: place and size. aB: [picture u, v, own number 0..1, way it stands: 9 turns to you, 8 lies flat, 7 a butterfly's wing, 6 a fish; less: looks that way (yaw)]. aC: [width, light, sways, side]
  vec3 q = position, at = aA.xyz, p; float t = nT, id = aB.z, k = max(nWake.w, nWake.z > 0.0 ? 1.0 - smoothstep(nWake.z - ${EDGE.toFixed(1)}, nWake.z, distance(at.xz, nWake.xy)) : 0.0);
  float grow = smoothstep(id * 0.6, id * 0.6 + 0.4, k), away = distance(cameraPosition, at); grow *= 1.0 + 0.3 * sin(grow * 3.14159); float s = aA.w * grow;
  vH = q.y; vS = aC.y; vU = aB.xy + (uv * 0.984 + 0.008) * 0.25; vec2 W = normalize(nWind.xy + 0.0001); float g = sin(t * 1.3 + at.x * 0.35 + at.z * 0.22) * 0.5 + 0.5, blow = (0.03 + 0.15 * g) * aC.z;
  if (aB.w > 8.5) { s *= (1.0 - smoothstep(uFar * 0.8, uFar, away + id * uFar * 0.12)) * smoothstep(0.6, 1.9, away); vec2 r = normalize(vec2(viewMatrix[0][0], viewMatrix[2][0])), m = at.xz - nMe.xz; float n = length(m), push = (1.0 - smoothstep(0.2, 0.95, n)) * step(abs(nMe.y - at.y), 1.2);
    p = at + vec3(r.x * q.x * aC.x, q.y * (1.0 - 0.4 * push), r.y * q.x * aC.x) * s; p.xz += (W * blow + vec2(sin(t * 2.3 + id * 40.0), cos(t * 1.9 + id * 31.0)) * 0.025) * q.y * q.y * s + m / (n + 0.05) * push * 0.35 * q.y; }
  else if (aB.w > 7.5) { float c = cos(id * 6.28), e = sin(id * 6.28); vec2 f = vec2(q.x * aC.x, q.y - 0.5) * s; p = at + vec3(f.x * c - f.y * e, 0.0, f.x * e + f.y * c); vH = 0.9; }
  else if (aB.w > 6.5) { // on a wandering way; the wings clap in bursts
    float n = id * 90.0, u = t * (0.20 + 0.12 * id) + n; vec3 d = vec3(sin(u) * 1.9 + sin(u * 2.3) * 0.6, 0.35 * sin(u * 3.1) + 0.10 * sin(t * 6.0 + n), cos(u * 0.9) * 1.9 + sin(u * 1.7) * 0.5); vec2 v = normalize(vec2(cos(u) * 1.9 + cos(u * 2.3) * 1.38, -sin(u * 0.9) * 1.71 + cos(u * 1.7) * 0.85) + 0.0001);
    float a = 0.15 + 1.15 * abs(sin(t * (9.0 + 3.0 * id) + n)), out_ = q.x + 0.5; vec2 r = vec2(-v.y, v.x) * aC.w; p = at + d + (vec3(r.x * cos(a), sin(a), r.y * cos(a)) * out_ + vec3(v.x, 0.0, v.y) * (q.y - 0.5)) * s; vH = 0.95; }
  else if (aB.w > 5.5) { float u = t * (0.10 + 0.10 * id) * aC.w + id * 60.0, r = aC.z * (0.75 + 0.25 * sin(u * 1.7)); vec2 c = vec2(cos(u), sin(u)), v = vec2(-c.y, c.x) * aC.w, f = vec2(-v.y, v.x); float side = (q.y - 0.5) * 0.9 + sin(q.x * 4.0 - t * 5.0 - id * 9.0) * 0.07 * (0.6 - q.x);
    p = at + vec3(c.x * r + (v.x * q.x + f.x * side) * s, 0.0, c.y * r + (v.y * q.x + f.y * side) * s); vH = 0.9; }
  else { vec2 r = vec2(cos(aB.w), -sin(aB.w)), f = vec2(sin(aB.w), cos(aB.w)); float lift = (sin(id * 77.0) * 0.5 + 0.5) * 0.16 + abs(q.x) * -0.10 + 0.05 * blow * sin(t * 2.0 + id * 30.0); vec2 h = vec2(q.x * aC.x, q.y - 0.5); float a = (id - 0.5) * 2.4; h = vec2(h.x * cos(a) - h.y * sin(a), h.x * sin(a) + h.y * cos(a)) * s; p = at + vec3(r.x * h.x + f.x * lift, h.y, r.y * h.x + f.y * lift); vH = 0.62 + 0.38 * q.y; }
  vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FRAG = pars => `${pars}
uniform sampler2D map; varying vec2 vU; varying vec3 vW; varying float vH, vS;
void main() { vec4 c = texture2D(map, vU); if (c.a < 0.5) discard; vec3 l = skSunCol * 0.56 + skUp * 0.42; c.rgb *= l * mix(0.42, 1.10, smoothstep(0.0, 0.7, vH)) * vS; c.rgb += c.rgb * skSunCol * 0.14 * vH;
  gl_FragColor = vec4(skFog(c.rgb, vW), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createAwake({ w, look, C, H }) {
  const low = look.tier === 'low', high = look.tier === 'high', N = w.nature?.know, W = w.nature?.wake || new THREE.Vector4(), land = C.solids.find(s => s.kind === 'land' && s.area === 'haunt'), top = (x, z) => land.top(x, z), own = [], group = new THREE.Group(); group.name = 'awake'; group.visible = false; w.scene.add(group);
  let seed = 20261227; const R = () => (seed = (seed * 48271) % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a); let made = false, k = 0, uni, flowers, crowns, lilies;
  const road = (x, z) => { let d = 1e9; for (const p of C.paths) for (let i = 1; i < p.pts.length; i++) d = min(d, toLine([x, z], p.pts[i - 1], p.pts[i]) - p.w / 2); return d; }, wet = (x, z) => min(hypot(x - POND.x, z - POND.z) - POND.r, hypot(x - POND.x + 3.2, z - POND.z - 2.2) - 3.6, hypot(x - POND.x - 3, z - POND.z + 2.4) - 3.4);
  const inHouse = (x, z, e = .35) => (abs(x) < 15.3 + e && z > -26.3 - e && z < -7.7 + e) || (x > PORCH.x0 - e && x < PORCH.x1 + e && z > -9 && z < PORCH.z1 + 1.6);
  const free = (x, z) => land.sd(x, z) < -.7 && !inHouse(x, z) && road(x, z) > .25 && wet(x, z) > .3;

  // ------------------------------------------------------------ all flat pictures: one draw
  const CELL = 9, cells = new Map();
  function put(name, x, y, z, size, way, { wide = 1, light = 1, sway = 1, side = 1, id = R() } = {}) { const key = floor(x / CELL) + ',' + floor(z / CELL); let c = cells.get(key); if (!c) cells.set(key, c = { x: (floor(x / CELL) + .5) * CELL, z: (floor(z / CELL) + .5) * CELL, l: [], up: 1 }); const [u, v] = at(CELLS[name]); c.up = max(c.up, y + size); c.l.push([x, y, z, size, u, v, id, way, wide, light, sway, side]); }
  function sow() {
    const thick = low ? 3.4 : high ? 7 : 5, box = [-70, 70, -58, 54], step = 1 / sqrt(thick);
    for (let z = box[2]; z < box[3]; z += step) for (let x = box[0]; x < box[1]; x += step) { // the fields
      const px = x + R() * step, pz = z + R() * step; if (!free(px, pz)) continue; const f = fieldAt(px, pz), edge = smooth(.2, 1.6, road(px, pz)), n = R(); let kind = R() < .16 ? f.second : f.kind;
      if (n > (f.much * .95 + .06) * (.45 + .55 * edge)) { if (n > .86) put('tall', px, top(px, pz) - .04, pz, rr(.4, .72), 9, { light: rr(1.05, 1.25) }); continue; }
      if (edge < .7 && kind === 'lupin') kind = 'white'; const t = kind === 'lupin' ? rr(.6, 1.05) : rr(.34, .62); put(kind, px, top(px, pz) - .04, pz, t, 9, { wide: R() < .5 ? -1.05 : 1.05, light: rr(.92, 1.1) }); }
    const ring = (x, z, r0, r1, n, name, s0, s1, o) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, r = rr(r0, r1), u = x + cos(a) * r, v = z + sin(a) * r; if (free(u, v)) put(name, u, top(u, v) - .06, v, rr(s0, s1), 9, o); } };
    for (const [, x, z, , s] of GROVE) { ring(x, z, .5 * s, 1.5 * s, 5, 'fern', .6, 1.0, { wide: 1.25 }); ring(x, z, .6, 2.4, 3, 'blush', .5, .75); for (let i = 0; i < 4; i++) { const a = R() * 6.3, r = rr(.4, 1.6); put('moss', x + cos(a) * r, top(x + cos(a) * r, z + sin(a) * r) + .03 + i * .008, z + sin(a) * r, rr(1.1, 2), 8); } }
    for (const [x, z] of STONES) { ring(x, z, .45, .95, 7, 'rose', .5, .8); ring(x, z, .8, 1.5, 6, 'white', .4, .55); }
    { const n = low ? 60 : 100; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rr(-.03, .03); let r = 3; const x = u => POND.x + cos(a) * u, z = u => POND.z + sin(a) * u; while (r < 12 && wet(x(r), z(r)) < .45) r += .12; const kind = ['tall', 'blue', 'white', 'tall', 'yellow', 'fern', 'lupin'][i % 7]; if (road(x(r), z(r)) > .5) put(kind, x(r), top(x(r), z(r)) - .05, z(r), kind === 'tall' ? rr(.8, 1.25) : rr(.5, .8), 9); } }
    // roses: bushes along the house, over the fence, and climbing up the walls between the windows
    for (let x = -15; x <= 15; x += .55) if (abs(x) > 4.3 && !(x > -10.8 && x < -7.2)) put('rose', x, top(x, -7) - .1, -7.15 + rr(-.1, .25), rr(.8, 1.25), 9, { wide: 1.1, sway: .4 }); for (const s of [-1, 1]) for (let z = -25.6; z < -8; z += .6) put('rose', s * 15.75, top(s * 16, z) - .1, z, rr(.8, 1.25), 9, { wide: 1.1, sway: .4 });
    for (const f of FENCE) for (let i = 0; i < (low ? 6 : 9); i++) for (const s of [-1, 1]) put(i % 4 ? 'spray' : 'ivy', f.x + rr(-1.2, 1.2), rr(.5, 1.75) , f.z + s * .1, rr(.55, .85), s > 0 ? 0 : PI, { sway: .3 });
    for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const y = rr(.2, 3.9), a = i % 2 ? 0 : PI; put(i % 3 ? 'spray' : 'ivy', GATE.x + s * (2.35 + rr(-.5, .5)), y, GATE.z + (a ? -.52 : .52), rr(.6, 1), a, { sway: .3 }); }
    const hole = (x, y, side = 's') => WINDOWS.some(([room, s, m, wd, lo, hi]) => s === side && abs(x - m) < wd / 2 + .35 && y > ROOMS[room].y0 + lo - .35 && y < ROOMS[room].y0 + hi + .35);
    const vine = (x, z, yaw, h, n, spread) => { for (let i = 0; i < n; i++) { const u = (i + R()) / n, y = .3 + u * h, d = spread * (.35 + .65 * u) * rr(-1, 1), X = x + cos(yaw) * d, Z = z - sin(yaw) * d; if (hole(abs(yaw) < .1 ? X : Z, y, abs(yaw) < .1 ? 's' : yaw > 0 ? 'e' : 'w')) continue; put(R() < .42 ? 'ivy' : 'spray', X + sin(yaw) * .06, y, Z + cos(yaw) * .06, rr(.75, 1.25), yaw, { light: rr(.92, 1.08), sway: .35 }); } };
    const m = low ? 1 : 1.5; for (const [x, h, n, s] of [[-14.4, 8.6, 58, .9], [-11.4, 4.6, 24, .7], [-5.2, 7.6, 44, .9], [5.2, 8.4, 50, .9], [9.6, 5.6, 34, .9], [14.4, 7.4, 48, .9]]) vine(x, -7.84, 0, h, n * m, s); for (const [z, h, n] of [[-9, 8, 46], [-14.5, 5, 28], [-20, 7.5, 40], [-25.4, 6, 32]]) { vine(15.32, z, PI / 2, h, n * m, .9); vine(-15.32, z, -PI / 2, h, n * m, .9); }
    for (let x = -14.6; x < 14.7; x += low ? .5 : .36) { const y = 4.75 + .22 * sin(x * 1.3) + rr(-.2, .2); if (abs(x) > 4.2 && !hole(x, y)) put(R() < .5 ? 'ivy' : 'spray', x, y, -7.78, rr(.7, 1.05), 0, { sway: .35 }); } // a garland over the ground floor
    for (const s of [-1, 1]) for (const z of [-7.2, -5.2]) for (let i = 0; i < 9; i++) put(i % 3 ? 'spray' : 'ivy', s * 3.0 + rr(-.12, .12), .8 + i * .38, z + .24, rr(.5, .72), 0, { sway: .3 }); for (let x = -3.6; x <= 3.6; x += .42) put('spray', x, 4.32 + .12 * sin(x * 2), -4.22, rr(.6, .85), 0, { sway: .3 }); // the porch
    // butterflies over the flowers, fish in the pond
    for (let i = 0; i < (low ? 14 : 24); i++) { const near = i % 2, a = R() * 6.283, r = near ? rr(6, 11) : rr(12, 34), x = (near ? POND.x : 0) + cos(a) * r, z = (near ? POND.z : 6) + sin(a) * r, id = R(); if (inHouse(x, z, 3)) continue; for (const side of [-1, 1]) put(i % 3 ? 'wing' : 'wing2', x, max(0, top(x, z)) + rr(.8, 1) * 1.1, z, .3, 7, { side, id, light: 1.1 }); }
    for (let i = 0; i < 9; i++) put('koi', POND.x + [0, -2.4, 2.2][i % 3], POND.y - .05 - .008 * i, POND.z + [0, 1.6, -1.8][i % 3], rr(.8, 1.2), 6, { sway: i % 3 ? rr(.9, 1.8) : rr(2.2, 3.9), side: i % 2 ? 1 : -1 });
    let n = 0; for (const c of cells.values()) { n += c.l.length; c.data = c.l.map(q => q); } return n;
  }
  let A, B, D, list = [], sum = -1; const ball = new THREE.Sphere(), LENS = new THREE.Frustum(), M = new THREE.Matrix4();
  function cull(cam) {
    LENS.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const e = cam.position, far = uni.uFar.value; let h = 7, n = 0;
    for (let i = 0; i < list.length; i++) { const c = list[i], d = hypot(c.x - e.x, c.z - e.z); ball.center.set(c.x, c.up / 2, c.z); ball.radius = 7.2 + c.up / 2 + d * .1; let on = d < (c.up > 3.2 ? 200 : far + 7) ? 1 : 0; for (let j = 0; j < 5 && on; j++) if (LENS.planes[j].distanceToPoint(ball.center) < -ball.radius) on = 0; if (on !== c.on) { c.on = on; h = -1; } }
    if (h > 0) return; for (const c of list) if (c.on) for (const q of c.l) { A.array.set(q.slice(0, 4), n * 4); B.array.set(q.slice(4, 8), n * 4); D.array.set(q.slice(8, 12), n * 4); n++; } flowers.geometry.instanceCount = n; A.needsUpdate = B.needsUpdate = D.needsUpdate = true;
  }

  // ------------------------------------------------------------ crowns on the bare trees: one form, one draw; every cluster of leaves is a card that looks at you (LEAF in nature.js)
  function crown() {
    const n = low ? 46 : high ? 120 : 84, pos = [], nor = [], uv = [], col = [], card = [], sway = [], idx = [];
    for (let i = 0; i < n; i++) { const u = (i + .5) / n, y = 1 - 2 * u, a = i * 2.39996, q = sqrt(1 - y * y), r = .72 + .28 * R(), lump = 1 + .16 * sin(a * 3 + y * 4), x = cos(a) * q * r * lump, z = sin(a) * q * r * lump, h = max(-.62, y) * r, sz = rr(.40, .56), pic = [[0, .75], [.25, .75], [.75, .5]][i % 3], lit = .62 + .38 * smooth(-.7, .8, y) , warm = .06 * smooth(0, 1, y);
      for (const [cx, cy, s, t] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { pos.push(x * 3.1, h * 2.35, z * 3.1); nor.push(x, h * .9 + .25, z); uv.push(pic[0] + .005 + s * .24, pic[1] + .005 + t * .24); col.push(lit + warm, lit + warm * .6, lit * .92); card.push(cx * sz * 2.5, cy * sz * 2.5); sway.push(.8); } const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); for (const [name, l, m] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['_card', card, 2], ['_sway', sway, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(l, m)); g.setIndex(idx); own.push(g);
    const mat = w.nature.kin('tree_round')[0].material, o = new THREE.InstancedMesh(g, mat, GROVE.length), c = new THREE.Color(); o.name = 'crowns'; o.frustumCulled = false; own.push(o); GROVE.forEach(([, x, z, , s], i) => { c.setRGB(...[[1.05, 1.08, .72], [.86, 1.04, .74], [1.16, 1.10, .62], [.95, 1.02, .85]][i % 4]); o.setColorAt(i, c); }); return o;
  }
  const own_ = (x, z) => max(W.w, W.z > 0 ? 1 - smooth(W.z - EDGE, W.z, hypot(x - W.x, z - W.y)) : 0), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function grow() { GROVE.forEach(([n, x, z, yaw, s], i) => { const q = own_(x, z), g = q * (1 + .12 * sin(q * PI)) * s * .98; crowns.setMatrixAt(i, M.compose(P.set(x, top(x, z) + (n === 'tree_a' ? 5.5 : 5.0) * s, z), Q.setFromAxisAngle(UP, yaw), S.setScalar(max(.001, g)))); }); crowns.instanceMatrix.needsUpdate = true; if (lilies) { LILY.forEach(([x, z, s, a], i) => lilies.setMatrixAt(i, M.compose(P.set(POND.x + x, POND.y + .02, POND.z + z), Q.setFromAxisAngle(UP, a), S.setScalar(max(.001, own_(POND.x + x, POND.z + z) * s))))); lilies.instanceMatrix.needsUpdate = true; } }
  const LILY = [[-4.2, 2.9, 1.05, 0], [-2.7, 3.7, .8, 1.2], [-5.0, 1.0, .7, 2.2], [3.4, -3.9, 1, .7], [4.6, -2.2, .8, 3], [2.4, 3.2, .85, 4.1], [-1.4, -3.9, .95, 5], [3.6, 1.6, .7, 2.6]];

  function make() {
    made = true; const map = flowerSheet(low); own.push(map); uni = { ...look.glsl.uniforms, map: { value: map }, nT: N.nT, nWake: N.nWake, nWind: N.nWind, nMe: N.nMe, uFar: { value: low ? 27 : high ? 60 : 42 } }; const n = sow(); list = [...cells.values()];
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); [A, B, D] = [0, 1, 2].map(() => new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aA', A); g.setAttribute('aB', B); g.setAttribute('aC', D); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ name: 'awake:flowers', uniforms: uni, vertexShader: VERT, fragmentShader: FRAG(look.glsl.pars), side: THREE.DoubleSide }); flowers = new THREE.Mesh(g, m); flowers.name = 'flowers'; flowers.frustumCulled = false; own.push(g, m); crowns = crown(); group.add(flowers, crowns);
    const l = w.nature.kin('lotus_small', low)[0]; if (l) { lilies = new THREE.InstancedMesh(l.geometry, l.material, LILY.length); lilies.name = 'lilies'; lilies.frustumCulled = false; own.push(lilies); group.add(lilies); }
    const q = 64, px = new Uint8Array(q * q * 4); for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const x = (i + .5) * 2 - 64, z = (j + .5) * 2 - 64, f = fieldAt(x, z), c = TINT[f.kind]; px.set([...c, free(x, z) ? 255 * clamp(f.much * 1.1) : 0], (j * q + i) * 4); } const t = new THREE.DataTexture(px, q, q); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; own.push(t); w.nature.bloom = t;
  }
  function set(v, from = null) {
    v = clamp(v); if (!N) return; if (v > 0 && !made) make(); k = v; if (from && v > 0 && v < 1) W.set(from.x, from.z, v * (FAR + EDGE), 0); else W.set(0, 0, 0, v); look.wake(v); H.awake = v; group.visible = v > 0; if (made) grow();
  }
  return { set, get k() { return k; }, at: own_, update() { if (group.visible) { group.visible = H.sees.has('out'); if (group.visible) cull(w.camera); } else if (k > 0 && H.sees.has('out')) group.visible = true; }, dispose() { W.set(0, 0, 0, 0); if (made) { look.wake(0); w.nature.bloom = null; } group.removeFromParent(); for (const o of own) o.dispose?.(); } };
}
