// CHEN'S GARDEN: the bodies of the guests and the servers. All of them together are one mesh with one long list of bones (one stroke for
// the graphics card, one more for the shadow). Somebody is put together from the parts of art/sky/crowd.py: a head, hair, clothes, hands,
// things to hold; every part gets its colour here. Nobody has clips: whoever leads them says where hands and head should be (goals), and
// they go there like on a spring, with elbows and knees that follow. So every movement flows into the next and hands really reach the plate.
//
//   const B = await createBodies(look, [recipe, ...])      B.group   B.all[i] = P
//   P.x y z yaw, P.g = goals (see G), P.hand(side, x, y, z, grip), P.walk(speed), P.show(thing, on), P.at(thing, x, y, z) = it stands there
//   B.update(dt, eye, seen, night)   eye: the lens in metres of the site; seen(x, y, z, r): is it in the picture
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { loadPack } from '../look.js';
import { picture, once, sheet } from '../fetch.js';

const { sin, cos, sqrt, min, max, abs, PI, exp, hypot, floor } = Math, TAU = PI * 2, here = p => new URL(p, import.meta.url).href, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const KINDS = ['skin', 'hair', 'top', 'trim', 'legs', 'shoes', 'own', 'apron'];
// goals: how far somebody sits, extra height of the hips, bent forward, turned, leaning sideways, head (turn, down, sideways), happy eyes, open mouth, eyes open, brows; then for both hands: place, fingers, palm; at the end how far the fingers are bent
export const G = { sit: 0, up: 1, lean: 2, twist: 3, roll: 4, hy: 5, hp: 6, hr: 7, joy: 8, talk: 9, eyes: 10, brow: 11, R: 12, L: 21, fR: 30, fL: 31 }, NG = 32;
const FIRM = [16, 26, 40, 34, 34, 46, 46, 34, 300, 420, 900, 60, ...Array(18).fill(70), 60, 60]; // how strong the spring of each is
// how a hand holds: where the fingers point, where the palm looks, how far they are bent (for the right hand; the left one mirrors it)
const GRIPS = {
  hang: [0.06, -0.98, 0.18, 0.98, 0.08, 0.1, 0.35], lap: [0.42, -0.12, 0.9, 0, -1, -0.1, 0.25], fold: [0.95, -0.24, 0.2, 0.02, -0.25, -0.97, 0.4], table: [0.5, -0.08, 0.86, 0.12, -0.99, 0, 0.28], sticks: [0.34, -0.1, 0.93, 0.42, -0.88, -0.2, 1.15], bite: [0.8, 0.3, -0.52, -0.36, -0.46, -0.81, 1.15], fork: [0.4, -0.05, 0.91, 0.3, -0.95, -0.1, 1.15],
  glass: [0.62, 0.02, 0.78, 0.78, 0, -0.62, 0.65], sip: [0.86, 0.3, -0.4, -0.35, -0.05, -0.93, 0.65], palm: [0.55, 0.05, 0.83, -0.08, 1, -0.1, 0.5], wave: [0.1, 0.99, 0.06, 0.05, -0.06, 1, 0.06], open: [0.3, 0.35, 0.88, 0.75, 0.55, -0.4, 0.3], tray: [-0.35, 0.05, 0.93, 0, 1, 0, 0.12], give: [0.2, -0.1, 0.97, 0.25, 0.96, 0.1, 0.35], chin: [0.5, 0.75, -0.42, -0.2, -0.4, -0.9, 1.1], hip: [0.75, -0.6, 0.25, 0.4, 0.2, -0.88, 0.6], bat: [0.55, 0.1, 0.82, 0.8, 0.05, -0.6, 1.35], pan: [-0.643, -0.766, 0.02, 0.766, -0.643, 0, 1.35], clap: [0.35, 0.6, 0.72, 0.92, -0.2, -0.3, 0.1],
};
// uRoom, vRoom: how light it is indoors, and how far somebody is indoors (that travels in the last number of every bone, which is 1 + room).
// one material for cloth, skin and hair: the fourth channel of the colour says which (as people.js does for Lan and Bo)
const SWAP = [
  ['float h = dot( N, L ) * 0.5 + 0.5 + br', 'sh *= 1.0 - 0.72 * vRoom; float skA = diffuseColor.a / max( opacity, 0.01 ), skK = smoothstep( 0.76, 0.66, skA ), skG = clamp( ( 1.0 - skA ) * 5.0, 0.0, 1.0 ) * ( 1.0 - skK );\n  float h = dot( N, L ) * 0.5 + 0.5 + br'],
  ['  vec3 sun = skSunCol', '  { vec3 k = skShade * vec3( 1.36, 1.02, 0.90 ) * mix( vec3( 1.0 ), amb * 1.55, 0.55 ) * mix( skQ.z, 1.0, half1 * 0.75 + 0.25 * sh ); k = mix( k, vec3( 1.16, 0.83, 0.82 ) * dot( k, vec3( 0.3, 0.5, 0.2 ) ), 0.60 ) * 1.34 + vec3( 0.05, 0.02, 0.02 ); shade = mix( shade, k, skK ); shade = mix( shade, uRoom * ( 0.66 + 0.36 * up ) * ( 0.84 + 0.16 * half1 ), 0.82 * vRoom ); }\n  vec3 sun = skSunCol'],
  ['skQ.w * sat )', 'skQ.w * sat * ( 1.0 - skK ) * ( 1.0 - 0.8 * vRoom ) )'], ['* skSunCol * p * lit * skP.x', '* skSunCol * p * lit * ( skP.x + skG * 0.5 )'], ['skP.y * ( pow( nh, 5.0 )', '( skP.y + skG * 0.35 ) * ( pow( nh, 5.0 )'],
];
function skinOf(look, map, room) {
  const m = look.toon({ kind: 'cloth', map, vertexColors: true }).clone(), base = Object.getPrototypeOf(m);
  m.onBeforeCompile = function (p) { base.onBeforeCompile.call(this, p); p.uniforms.uRoom = room; const add = 'varying float vRoom;\n'; p.vertexShader = add + p.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvRoom = clamp( skinned.w - 1.0, 0.0, 1.0 );'); p.fragmentShader = add + 'uniform vec3 uRoom;\n' + p.fragmentShader; if (SWAP.every(([x]) => p.fragmentShader.includes(x))) for (const [x, y] of SWAP) p.fragmentShader = p.fragmentShader.replace(x, y); p.vertexShader = p.vertexShader.replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += skSun * 0.12;\n#endif\n#include <shadowmap_vertex>'); };
  m.customProgramCacheKey = function () { return base.customProgramCacheKey.call(this) + 'crowd'; }; return m;
}

// ------------------------------------------------------------------ sums with turns: nine numbers, three columns after each other
const mat = () => new Float64Array(9);
const mul = (o, a, b) => { for (let c = 0; c < 9; c += 3) { const x = b[c], y = b[c + 1], z = b[c + 2]; o[c] = a[0] * x + a[3] * y + a[6] * z; o[c + 1] = a[1] * x + a[4] * y + a[7] * z; o[c + 2] = a[2] * x + a[5] * y + a[8] * z; } return o; };
const turn = (o, y, x, z) => { const a = cos(y), b = sin(y), c = cos(x), d = sin(x), e = cos(z), f = sin(z); o[0] = a * e + b * d * f; o[1] = c * f; o[2] = -b * e + a * d * f; o[3] = -a * f + b * d * e; o[4] = c * e; o[5] = b * f + a * d * e; o[6] = b * c; o[7] = -d; o[8] = a * c; return o; }; // round y, then x, then z
const frame = (o, ax, ay, az, nx, ny, nz) => { let l = hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; const k = ax * nx + ay * ny + az * nz; nx -= ax * k; ny -= ay * k; nz -= az * k; l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; o[0] = ax; o[1] = ay; o[2] = az; o[3] = nx; o[4] = ny; o[5] = nz; o[6] = ay * nz - az * ny; o[7] = az * nx - ax * nz; o[8] = ax * ny - ay * nx; return o; };
const back = (o, a) => { o[0] = a[0]; o[1] = a[3]; o[2] = a[6]; o[3] = a[1]; o[4] = a[4]; o[5] = a[7]; o[6] = a[2]; o[7] = a[5]; o[8] = a[8]; return o; };
const T1 = mat(), T2 = mat(), T3 = mat(), FLAT = mat(); turn(FLAT, 0, -PI / 2, 0);

export async function createBodies(look, recipes) {
  const pic = sheet(here('../assets/crowd.webp'), look.tier), [pack, img] = await Promise.all([loadPack(here('../assets/crowd.pack')), picture(pic.url)]);
  const parts = {}, BONES = pack.scene.userData.bones, NB = BONES.length, I = Object.fromEntries(BONES.map((b, i) => [b[0], i])), REST = BONES.map(b => b.slice(2));
  pack.scene.traverse(o => { if (o.isMesh) parts[o.name] = o.geometry; }); const part = n => parts[n] || parts[n.replace('~', '')];
  const map = new THREE.Texture(img); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; map.needsUpdate = true; once(map);

  // ---------------------------------------------------------------- putting together: one long list of points; of every person where the full one, the light one and the things are
  const N = recipes.length, all = [], list = []; let nv = 0, ni = 0;
  const take = (who, name, o = {}) => { const g = part(name); if (!g) throw new Error('crowd: no part ' + name); const q = { who, g, name, v: nv, i: ni, n: g.index.count, ...o }; list.push(q); nv += g.attributes.position.count; ni += q.n; return q; };
  recipes.forEach((r, w) => {
    const P = { r, i: w, full: null, light: null, things: {} };
    for (const e of ['', '~']) { const from = ni; for (const n of r.wear) take(w, n + e); P[e ? 'light' : 'full'] = [from, ni - from]; }
    for (const t of r.with || []) P.things[t] = [take(w, t), take(w, t + '~')].map(q => [q.i, q.n]); all.push(P);
  });
  const smooth = g => { if (g.even) return g.even; const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => p.getX(i) + ',' + p.getY(i) + ',' + p.getZ(i); for (let i = 0; i < p.count; i++) { const q = m.get(k(i)) || [0, 0, 0]; q[0] += n.getX(i); q[1] += n.getY(i); q[2] += n.getZ(i); m.set(k(i), q); } const o = new Int8Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = m.get(k(i)), l = hypot(...q) || 1; for (let j = 0; j < 3; j++) o[i * 3 + j] = q[j] / l * 127; } return (g.even = o); };
  const pos = new Float32Array(nv * 3), even = new Int8Array(nv * 4), nor = new Int8Array(nv * 4), uv = new Uint16Array(nv * 2), col = new Uint16Array(nv * 4), sk = new Uint16Array(nv * 4), wt = new Uint8Array(nv * 4), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), c = new THREE.Color();
  for (const q of list) {
    const r = recipes[q.who], g = q.g, a = g.attributes, n = a.position.count, P = a.position, tone = KINDS.map(k => { c.set(r.colors[k] || '#ffffff'); return [c.r, c.g, c.b]; }), belly = r.belly || 0, E = smooth(g), face = q.name.startsWith('head_'), eyes = q.name.startsWith('look_');
    for (let i = 0; i < n; i++) {
      const v = q.v + i, y = P.getY(i) / 8192; let x = P.getX(i) / 8192, z = P.getZ(i) / 8192; const k = Math.round(a.color.getY(i) * 255), ao = a.color.getX(i), m = a.color.getW(i), t = tone[k];
      if (belly && (k === 2 || k === 3 || k === 4 || k === 7) && y > 0.74 && y < 1.16) { const b = sin(clamp((y - 0.74) / 0.42, 0, 1) * PI); if (abs(x) < 0.16) { z += (z > 0 ? 1 : 0.35) * b * belly; x *= 1 + b * belly * 2.2; } }
      pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nor[v * 4] = a.normal.getX(i) * 127; nor[v * 4 + 1] = a.normal.getY(i) * 127; nor[v * 4 + 2] = a.normal.getZ(i) * 127; for (let j = 0; j < 3; j++) even[v * 4 + j] = E[i * 3 + j];
      let U = a.uv.getX(i), W = a.uv.getY(i); if (face && r.face) U += r.face * 0.25; if (eyes && k === 6 && U < 0.5) U += (r.eyes || 0) * 0.125;
      uv[v * 2] = U * 65535; uv[v * 2 + 1] = W * 65535; const d = ao * ao; // the shade is a little warm
      col[v * 4] = min(1, t[0] * (ao * 0.6 + d * 0.4)) * 65535; col[v * 4 + 1] = min(1, t[1] * d) * 65535; col[v * 4 + 2] = min(1, t[2] * d) * 65535; col[v * 4 + 3] = m * 65535;
      for (let j = 0; j < 4; j++) { sk[v * 4 + j] = q.who * NB + a.skinIndex.getComponent(i, j); wt[v * 4 + j] = Math.round(a.skinWeight.getComponent(i, j) * 255); }
    }
    const f = g.index; for (let i = 0; i < q.n; i++) idx[q.i + i] = f.getX(i) + q.v;
  }
  const make = most => { const g = new THREE.BufferGeometry(), A = (n, a, s, norm) => g.setAttribute(n, make.shared?.attributes[n] || new THREE.BufferAttribute(a, s, norm)); A('position', pos, 3); A('normal', nor, 4, true); A('uv', uv, 2, true); A('color', col, 4, true); A('skinIndex', sk, 4); A('skinWeight', wt, 4, true); A('skN', even, 4, true); const x = new THREE.BufferAttribute(new idx.constructor(most), 1); x.setUsage(THREE.DynamicDrawUsage); g.setIndex(x); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); g.setDrawRange(0, 0); make.shared ||= g; return g; };
  const most = all.reduce((a, P) => a + P.full[1] + Object.values(P.things).reduce((b, t) => b + t[0][1], 0), 0), geo = make(most), low = make(all.reduce((a, P) => a + P.light[1], 0));
  const skeleton = new THREE.Skeleton(Array.from({ length: N * NB }, () => new THREE.Bone())), M = skeleton.computeBoneTexture().boneMatrices; // (making the picture for the card gives it a new list)
  let moved = true; skeleton.update = () => { if (skeleton.boneTexture && moved) { skeleton.boneTexture.needsUpdate = true; moved = false; } };
  const room = { value: new THREE.Color(0.9, 0.88, 0.88) }, skin = skinOf(look, map, room), group = new THREE.Group(), one = new THREE.Matrix4(), put = (g, m) => { const o = new THREE.SkinnedMesh(g, m); o.bind(skeleton, one); o.bindMode = THREE.DetachedBindMode; o.frustumCulled = false; group.add(o); return o; };
  const mesh = put(geo, skin), dark = put(low, skin), edge = make(all.reduce((a, P) => max(a, P.full[1]), 0) * 2), pen = put(edge, skin), line = look.outline?.(pen, 0.8); pen.removeFromParent(); if (line) { group.add(line); line.frustumCulled = false; } mesh.receiveShadow = true; mesh.name = 'crowd'; dark.name = 'crowd shade'; dark.castShadow = true; dark.receiveShadow = true; dark.visible = false; dark.count = 0; look.shades?.add(dark); group.name = 'crowd'; group.userData.world = true;

  // ---------------------------------------------------------------- one person
  const L1 = 0.222, L2 = 0.204, K1 = hypot(...[0, 1, 2].map(i => REST[I.shl][i] - REST[I.thl][i])), K2 = hypot(...[0, 1, 2].map(i => REST[I.ftl][i] - REST[I.shl][i])), sub = (a, b) => [0, 1, 2].map(i => a[i] - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // at rest: along the arm or the leg, and the axis of the elbow or the knee
  const LIMB = Object.fromEntries([['l', 'ual', 'fal', 1], ['r', 'uar', 'far', -1]].map(([s, a, b, m]) => { const d = sub(REST[I[b]], REST[I[a]]); return [s, { back: back(mat(), frame(mat(), ...d, ...cross(d, [0, 0, 1]))), hand: back(mat(), frame(mat(), ...d, -0.766 * m, -0.643, 0)) }]; }));
  const LEG = Object.fromEntries(['l', 'r'].map(s => [s, ['th', 'sh', 'ft'].slice(0, 2).map((b, i) => { const d = sub(REST[I[['sh', 'ft'][i] + s]], REST[I[b + s]]); return back(mat(), frame(mat(), ...d, ...cross([0, 0, 1], d))); })]));
  const R = Array.from({ length: NB }, mat), X = Array.from({ length: NB }, () => new Float64Array(3)); // of the one who is worked out now: the turn and the place of every bone, in metres of that person
  const child = (b, p) => { const r = R[p], a = REST[b], q = REST[p], x = a[0] - q[0], y = a[1] - q[1], z = a[2] - q[2], o = X[b], s = X[p]; o[0] = s[0] + r[0] * x + r[3] * y + r[6] * z; o[1] = s[1] + r[1] * x + r[4] * y + r[7] * z; o[2] = s[2] + r[2] * x + r[5] * y + r[8] * z; return o; };
  // two bones that reach: from J to (x, y, z), bent towards (qx, qy, qz)
  function reach(a, b, e, back1, back2, l1, l2, x, y, z, qx, qy, qz) {
    const J = X[a]; let dx = x - J[0], dy = y - J[1], dz = z - J[2], l = hypot(dx, dy, dz) || 1e-4; dx /= l; dy /= l; dz /= l; l = clamp(l, abs(l1 - l2) + 0.03, l1 + l2 - 0.002);
    const k = qx * dx + qy * dy + qz * dz; qx -= dx * k; qy -= dy * k; qz -= dz * k; const m = hypot(qx, qy, qz) || 1; qx /= m; qy /= m; qz /= m; const u = (l1 * l1 + l * l - l2 * l2) / (2 * l), h = sqrt(max(0, l1 * l1 - u * u)), E = X[b], W = X[e];
    E[0] = J[0] + dx * u + qx * h; E[1] = J[1] + dy * u + qy * h; E[2] = J[2] + dz * u + qz * h; W[0] = J[0] + dx * l; W[1] = J[1] + dy * l; W[2] = J[2] + dz * l;
    const nx = qy * dz - qz * dy, ny = qz * dx - qx * dz, nz = qx * dy - qy * dx; mul(R[a], frame(T1, E[0] - J[0], E[1] - J[1], E[2] - J[2], nx, ny, nz), back1); mul(R[b], frame(T1, W[0] - E[0], W[1] - E[1], W[2] - E[2], nx, ny, nz), back2);
  }
  function write(P, b, r, x, sx = 1, sy = 1, sz = 1) { // the turn r about the resting place, then to x; then the person: size, turn, place
    const a = REST[b], s = P.size, c0 = P.co, s0 = P.si, o = (P.i * NB + b) * 16, k0 = r[0] * sx, k1 = r[1] * sx, k2 = r[2] * sx, k3 = r[3] * sy, k4 = r[4] * sy, k5 = r[5] * sy, k6 = r[6] * sz, k7 = r[7] * sz, k8 = r[8] * sz, tx = x[0] - (k0 * a[0] + k3 * a[1] + k6 * a[2]), ty = x[1] - (k1 * a[0] + k4 * a[1] + k7 * a[2]), tz = x[2] - (k2 * a[0] + k5 * a[1] + k8 * a[2]);
    M[o] = s * (c0 * k0 + s0 * k2); M[o + 1] = s * k1; M[o + 2] = s * (-s0 * k0 + c0 * k2); M[o + 4] = s * (c0 * k3 + s0 * k5); M[o + 5] = s * k4; M[o + 6] = s * (-s0 * k3 + c0 * k5); M[o + 8] = s * (c0 * k6 + s0 * k8); M[o + 9] = s * k7; M[o + 10] = s * (-s0 * k6 + c0 * k8);
    M[o + 12] = P.x + s * (c0 * tx + s0 * tz); M[o + 13] = P.y + s * ty; M[o + 14] = P.z + s * (-s0 * tx + c0 * tz); M[o + 15] = 1 + P.room;
  }
  const FIST = 0.078, O = new Float64Array(3), Y1 = mat(); turn(Y1, 0, 0, 0);
  function pose(P, dt) {
    const g = P.g, k = P.c, v = P.v, n = min(3, Math.ceil(dt / 0.022)), h = dt / n; for (let j = 0; j < n; j++) for (let i = 0; i < NG; i++) { const f = FIRM[i] * (i >= G.R ? P.quick : 1); v[i] += ((g[i] - k[i]) * f - v[i] * 1.86 * sqrt(f)) * h; k[i] += v[i] * h; }
    P.co = cos(P.yaw); P.si = sin(P.yaw); const sit = clamp(k[G.sit], 0, 1), s = P.size, w = P.pace, ph = P.phase, w1 = min(1, w * 1.4), st = 1 - sit;
    // hips: standing they bob, sitting they are on the chair
    const hip = X[I.hips], seat = P.seat / s + 0.088; hip[0] = sin(ph) * 0.012 * w1 + k[G.roll] * 0.03; hip[1] = 0.865 * st + seat * sit + k[G.up] + abs(cos(ph)) * 0.022 * w1 - 0.014 * w1 - 0.012 * sin(P.breath) * 0.12; hip[2] = 0; turn(R[I.hips], sin(ph) * -0.10 * w1, k[G.lean] * 0.25 + 0.04 * w1, k[G.roll] * 0.25 + cos(ph) * 0.03 * w1);
    turn(T1, k[G.twist] * 0.4 + sin(ph) * 0.09 * w1, k[G.lean] * 0.42, k[G.roll] * 0.35); mul(R[I.spine], R[I.hips], T1); child(I.spine, I.hips)[1] += 0.022 * sit; const br = sin(P.breath) * 0.012; turn(T1, k[G.twist] * 0.6 + sin(ph) * 0.09 * w1, k[G.lean] * 0.42 - br, k[G.roll] * 0.4); mul(R[I.chest], R[I.spine], T1); child(I.chest, I.spine)[1] += 0.034 * sit; // who sits is a little longer: so the arms lie on the table
    turn(R[I.head], clamp(k[G.hy], -1.25, 1.25), k[G.hp] + 0.02 * w1 * cos(ph * 2), k[G.hr]); child(I.head, I.chest); { const r = R[I.head], p = X[I.head], y = 0.037 * P.head, z = 0.112 * P.head, m = P.mouth; m[0] = p[0] + r[3] * y + r[6] * z; m[1] = p[1] + r[4] * y + r[7] * z; m[2] = p[2] + r[5] * y + r[8] * z; } // where the mouth is now: the food goes there
    // legs: standing a step, sitting the feet before the chair (or hanging, when the legs are short)
    for (let a = 0; a < 2; a++) {
      const q = a ? 'r' : 'l', m = a ? -1 : 1, f = ph + (a ? PI : 0), T = I['th' + q], S = I['sh' + q], F = I['ft' + q]; child(T, I.hips); const stride = P.stride * w1 * 0.5, lift = max(0, cos(f)) * 0.10 * w1 * (0.6 + w * 0.3);
      let x = m * (0.088 + 0.012 * sit), y = 0.086 + lift, z = -0.018 + sin(f) * stride; if (sit > 0) { const low = P.feet; x = x * st + m * (0.10 + P.knees) * sit; y = y * st + (max(0.086, hip[1] - 0.40) + low) * sit; z = z * st + (0.355 + P.tuck * m * 0.5 + (P.dangle ? sin(P.breath * 1.7 + a * 2.6) * 0.07 : 0)) * sit; }
      reach(T, S, F, LEG[q][0], LEG[q][1], K1, K2, x, y, z, m * (0.10 + 0.12 * sit), 0.25 * sit, 1); turn(R[F], m * 0.12, (-sin(f) * 0.38 + max(0, cos(f)) * 0.25) * w1 * st, 0);
    }
    for (let a = 0; a < 2; a++) { // arms
      const o = a ? G.L : G.R, q = a ? 'l' : 'r', m = a ? 1 : -1, U = I['ua' + q], E = I['fa' + q], H = I['ha' + q]; child(U, I.chest); const sw = P.swing[a] * sin(ph + (a ? PI : 0)) * w1;
      reach(U, E, H, LIMB[q].back, LIMB[q].back, L1, L2, k[o], k[o + 1] + abs(sw) * 0.05, k[o + 2] + sw * 0.17, m * (0.55 - 0.25 * w1), -0.75 + 0.3 * max(0, k[o + 1] - 1.15) * 4, -0.55); mul(R[H], frame(T1, k[o + 3], k[o + 4], k[o + 5], k[o + 6], k[o + 7], k[o + 8]), LIMB[q].hand); child(I['fi' + q], H); mul(R[I['fi' + q]], R[H], turn(T2, 0, 0, -m * k[a ? G.fL : G.fR]));
    }
    const HB = P.head; for (const n of ['hips', 'spine', 'chest', 'ual', 'fal', 'hal', 'uar', 'far', 'har', 'thl', 'shl', 'ftl', 'thr', 'shr', 'ftr', 'fil', 'fir']) write(P, I[n], R[I[n]], X[I[n]]);
    write(P, I.head, R[I.head], X[I.head], HB, HB, HB);
    // the face: eyes that close, happy eyes, a smile or an open mouth
    const joy = k[G.joy] > 0.5, open = k[G.talk], lid = joy ? 0 : clamp(k[G.eyes], 0.06, 1.1); const on = (n, sx, sy) => { const b = I[n], a = REST[b], p = REST[I.head], r = R[I.head], x = (a[0] - p[0]) * HB, y = (a[1] - p[1] + (n === 'brow' ? k[G.brow] * 0.01 : 0)) * HB, z = (a[2] - p[2]) * HB; O[0] = X[I.head][0] + r[0] * x + r[3] * y + r[6] * z; O[1] = X[I.head][1] + r[1] * x + r[4] * y + r[7] * z; O[2] = X[I.head][2] + r[2] * x + r[5] * y + r[8] * z; write(P, b, r, O, HB * sx, HB * sy, HB * (sy ? 1 : 0)); };
    on('eyes', joy ? 0 : 1, joy ? 0 : lid); on('joy', joy ? 1 : 0, joy ? 1 : 0); on('brow', 1, 1); const m = open > 0.12; on('talk', m ? 0.72 + open * 0.3 : 0, m ? 0.2 + open * 0.85 : 0); on('smile', m ? 0 : 1 + P.grin * 0.25, m ? 0 : 0.7 + P.grin * 0.9);
    { const b = I.tail, a = child(b, I.head), d = clamp((P.was - P.yaw) / max(dt, 0.004) * 0.12, -0.6, 0.6); P.was = P.yaw; P.sway += (d - P.sway) * min(1, dt * 5); turn(T2, 0, 0.05 * w1 + sin(ph * 2) * 0.10 * w1 - k[G.hp] * 0.7, P.sway + sin(ph) * 0.14 * w1); mul(T3, R[I.head], T2); write(P, b, T3, a); } // a tail of hair hangs behind
    // what is in the hands, or stands on the table
    for (const [b, h2, foot] of HOLD) { const at = P.stand[b]; if (at) { write1(P, I[b], at, foot); continue; } const H = I[h2]; write(P, I[b], R[H], child(I[b], H)); }
    if (P.stand.dish) { const at = P.stand.dish; flat(P, I.dish, Y1, at[0], at[1], at[2]); }
    moved = true;
  }
  const HOLD = [['pr', 'har', 0], ['gl', 'har', 1], ['pl', 'hal', 0]], PALM = [0.766, -0.643, 0];
  function flat(P, b, r, x, y, z) { const o = (P.i * NB + b) * 16; for (let i = 0; i < 3; i++) { M[o + i * 4] = r[i * 3]; M[o + i * 4 + 1] = r[i * 3 + 1]; M[o + i * 4 + 2] = r[i * 3 + 2]; } M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1 + P.room; } // in metres of the site
  // a thing on the table: a glass stands up, sticks lie down. at = [x, y, z, yaw] in metres of the site
  function write1(P, b, at, glass) {
    const a = REST[b], r = T1; if (glass) mul(r, turn(T2, at[3], 0, 0), FLAT); else mul(r, turn(T2, at[3], 0, 0), turn(T3, 0, PI / 2, 0)); const cx = a[0] + (glass ? PALM[0] * 0.042 : 0), cy = a[1] + (glass ? PALM[1] * 0.042 : 0), cz = a[2];
    flat(P, b, r, at[0] - (r[0] * cx + r[3] * cy + r[6] * cz), at[1] + (glass ? 0.05 : 0.006) - (r[1] * cx + r[4] * cy + r[7] * cz), at[2] - (r[2] * cx + r[5] * cy + r[8] * cz));
  }

  all.forEach((P, i) => {
    const r = P.r; Object.assign(P, { x: 0, y: 0, z: 0, yaw: 0, co: 1, si: 0, size: r.size || 1, head: r.head || 1, seat: 0.46, g: new Float64Array(NG), c: new Float64Array(NG), v: new Float64Array(NG), quick: 1, pace: 0, phase: i, stride: 0.62, swing: [1, 1], breath: i * 1.7, blink: 1 + i * 0.37 % 3, feet: 0, knees: 0, tuck: 0, dangle: false, grin: 0.5, room: 0, was: 0, sway: 0, on: true, far: 0, mouth: [0, 1.26, 0.1], stand: {}, has: new Set(), seen: false, age: i * 0.013 });
    P.g[G.eyes] = 1;
    P.hand = (side, x, y, z, grip) => { const o = side === 'R' ? G.R : G.L, m = side === 'R' ? 1 : -1, q = GRIPS[grip] || GRIPS.hang, g = P.g; g[o] = x * m; g[o + 1] = y; g[o + 2] = z; for (let j = 0; j < 6; j++) g[o + 3 + j] = q[j] * (j % 3 ? 1 : m); g[side === 'R' ? G.fR : G.fL] = q[6]; }; // x: to the middle is plus, for both
    // the hand comes there with the point of what it holds: 0.125 from the fist, down out of the hand
    P.tip = (x, y, z, grip) => { const q = GRIPS[grip], d = q.slice(0, 3), n = q.slice(3, 6), u = d.map((e, j) => e * 0.766 + n[j] * 0.643); P.hand('R', x - u[0] * 0.12 - d[0] * FIST, y - u[1] * 0.12 - d[1] * FIST, z - u[2] * 0.12 - d[2] * FIST, grip); };
    P.grasp = (x, y, z, grip) => { const q = GRIPS[grip]; P.hand('R', x - q[0] * FIST - q[3] * 0.042, y - q[1] * FIST - q[4] * 0.042, z - q[2] * FIST - q[5] * 0.042, grip); };
    P.show = (t, on = true) => { if (P.things[t] && P.has.has(t) !== on) { if (on) P.has.add(t); else P.has.delete(t); dirty = true; } };
    P.snap = () => { P.c.set(P.g); P.v.fill(0); };
    P.walk = (speed, dt) => { P.pace = speed > 0.02 ? P.pace + (min(1.6, speed) - P.pace) * min(1, dt * 8) : max(0, P.pace - dt * 4); P.stride = 0.36 + 0.24 * min(1.8, speed / P.size); P.phase += speed * dt / P.size / P.stride * PI; };
    P.hand('R', -0.2, 0.8, 0.03, 'hang'); P.hand('L', -0.2, 0.8, 0.03, 'hang'); P.snap();
  });

  // ---------------------------------------------------------------- once a picture: who is seen, who is near, and only then the sums
  let dirty = true, key = '';
  const NEAR = look.tier === 'high' ? 9 : look.tier === 'low' ? 3.5 : 6, MOST = look.tier === 'high' ? 6 : look.tier === 'low' ? 2 : 4, DARK = look.tier === 'low' ? 4 : 6, order = [...all]; // DARK: so many of the nearest throw a shadow
  function update(dt, eye, seen, cast = true) {
    for (const P of all) {
      const d = hypot(P.x - eye.x, P.y + 1 - eye.y, P.z - eye.z); P.d = d; P.seen = P.on && d > 0.6 && seen(P.x, P.y + 0.85, P.z, 1.25); P.breath += dt * 1.5; P.blink -= dt; P.g[G.eyes] = P.blink < 0.13 ? 0.05 : P.wide || 1; if (P.blink < 0) P.blink = 1.8 + ((P.i * 7 + floor(P.breath * 13)) % 17) * 0.22;
      if (!P.on) continue; P.age += dt; const every = !P.seen ? 0.25 : d > 24 ? 0.1 : d > 14 ? 0.05 : 0; if (P.age >= every) { pose(P, min(P.age, 0.12)); P.age = 0; } // who is not seen moves on slowly, so the shadow and the first picture are right
    }
    order.sort((a, b) => a.d - b.d); let n = 0, m = 0, k = ''; for (const P of order) { P.dark = cast && P.on && P.d < 13 + (P.dark ? 1 : 0) && m < DARK ? (m++, true) : false; P.close = P.seen && P.d < NEAR + (P.close ? 0.8 : 0) && n < MOST ? (n++, true) : false; } for (const P of order) if (P.close) k += P.i + ','; for (const P of all) k += (!P.seen ? '.' : P.close ? 'n' : 'f') + (P.dark ? 's' : ''); if (k !== key || dirty) { key = k; dirty = false; choose(); }
  }
  function choose() {
    const a = geo.index.array, b = low.index.array; let n = 0, m = 0, l = 0; const add = r => { a.set(idx.subarray(r[0], r[0] + r[1]), n); n += r[1]; };
    for (const P of all) { if (P.seen) { add(P.close ? P.full : P.light); for (const t of P.has) if (P.d < 16 || t === 'tray' || t === 'plate') add(P.things[t][P.close ? 0 : 1]); } if (P.dark) { b.set(idx.subarray(P.light[0], P.light[0] + P.light[1]), m); m += P.light[1]; } }
    if (line) { for (const P of order) if (P.close && P.d < 5 && l + P.full[1] <= edge.index.count) { edge.index.array.set(idx.subarray(P.full[0], P.full[0] + P.full[1]), l); l += P.full[1]; } edge.setDrawRange(0, l); edge.index.needsUpdate = l > 0; if (look.tier !== 'low') line.visible = l > 0; }
    geo.setDrawRange(0, n); geo.index.needsUpdate = true; mesh.visible = n > 0; low.setDrawRange(0, m); low.index.needsUpdate = true; dark.count = m; B.tris = (n + l) / 3; B.shade = m / 3;
  }
  function dispose() { look.shades?.delete(dark); group.removeFromParent(); geo.dispose(); low.dispose(); edge.dispose(); skin.dispose(); map.dispose(); skeleton.dispose(); }
  // where a point of somebody is: for the steam, for who looks at whom
  const eyes = P => ({ x: P.x, y: P.y + P.size * (P.c[G.sit] > 0.5 ? P.seat / P.size + 0.63 : 1.35), z: P.z });
  const DAY = new THREE.Color(0.92, 0.89, 0.88), EVE = new THREE.Color(1.06, 0.80, 0.58), light = night => room.value.copy(DAY).lerp(EVE, night);
  const B = { group, all, mesh, light, update, dispose, eyes, skin, tris: 0, shade: 0, points: nv }; return B;
}
