// CHEN'S GARDEN: the bodies of the guests and of who works there. All of them together are one mesh with one long list of bones (one stroke
// for the graphics card, one more for the shadow, one for the ink line). The shapes come from art/sky/crowd.py, what they hold from crowd_things.js.
// Nobody has clips. Whoever leads them says where hands, head and hips should be (goals); every goal goes through two soft filters after each
// other, so whatever happens starts softly, is fast in the middle and comes to rest softly, as a real arm does. Elbows, knees and shoulders
// follow by themselves, hair and hems a little later. Feet stand still on the floor: they are lifted only to take a step.
//
//   const B = await createBodies(look, ['g04', ...])      B.group   B.all[i] = P
//   P.x y z yaw       where somebody is (metres of the site); moving P makes the legs walk by themselves, as fast as it goes
//   P.g               goals, see G      P.hand('R', x, y, z, grip), P.hang('R')      in metres of the body: x to the middle, y up, z before you
//   P.grasp('R', 'glass', x, y, z, grip)      the hand comes so that the thing stands there      P.tip(x, y, z, grip)      the point of the sticks comes there
//   P.put('glass', 'R' | 'L' | [x, y, z, yaw] | ['on', 'tray', height] | null)      in the hand, on the table (site), on something else, away
//   B.update(dt, eye, seen)      eye: the lens in metres of the site; seen(x, y, z, r): is it in the picture
import { twin } from '../people.js'; // who you are is not there a second time
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { breather, loadCrowd, ease, loll } from './crowd_pack.js';
import { picture, once, sheet } from '../fetch.js';
import { borne, hung, lifted } from './carry_body.js';
import { things, HOLD, TINY } from './crowd_things.js';
import { GRIP as PONG } from './ball/pong_body.js';

const { sin, cos, sqrt, min, max, abs, PI, hypot, floor, atan2, acos } = Math, TAU = PI * 2, here = p => new URL(p, import.meta.url).href, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = a => a - TAU * Math.round(a / TAU), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// goals. hips: x y z, forward, turned, over; body: forward, turned, to the side; head: turned, down, over (seen from the feet, so it stays level when the body bends);
// a hand: place, where the fingers point, where the palm looks, how far bent, 1 = the arm just hangs, elbow out; face: eyes open, happy arches, smile (width, height), laugh (width, height), brows; sit
export const G = { hx: 0, hy: 1, hz: 2, hf: 3, ht: 4, ho: 5, lean: 6, twist: 7, side: 8, yaw: 9, down: 10, over: 11, R: 12, L: 25, eyes: 38, joy: 39, sx: 40, sy: 41, tx: 42, ty: 43, brow: 44, sit: 45 }, NG = 46;
const PLACE = 0, ALONG = 3, PALM = 6, CURL = 9, HANG = 10, ELBOW = 11, SHRUG = 12;
const FREE = [false, false], filled = (P, side) => { for (const n in P.things) if (P.things[n].at === side) return true; return false; };
// how fast each follows (first filter, second filter), and how much the second one swings through (1 = not at all)
const F1 = new Float64Array(NG), F2 = new Float64Array(NG), D2 = new Float64Array(NG).fill(0.9);
{ const set = (a, n, p, q, d = 0.9) => { for (let i = a; i < a + n; i++) { F1[i] = p; F2[i] = q; D2[i] = d; } }; set(0, 3, 8, 12); set(3, 3, 8, 11, 0.8); set(6, 3, 7.5, 10, 0.78); set(9, 3, 8.5, 11, 0.82); for (const h of [G.R, G.L]) { set(h, 3, 11, 19, 0.92); set(h + 3, 6, 9, 15, 0.8); set(h + 9, 1, 14, 22, 0.9); set(h + 10, 1, 8, 13, 1); set(h + 11, 2, 7, 11, 0.9); } set(38, 1, 40, 60, 1); set(39, 6, 16, 26, 0.9); set(45, 1, 8, 12, 1); }
// how a hand holds (right hand; the left one mirrors it): where the fingers point, where the palm looks, how far they are bent, elbow out
const UP = (d, u, c, e = 0.1) => [...d, u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0], c, e]; // with the thumb towards u: for what stands upright in the hand
export const GRIPS = {
  pong: PONG, // the hand with the bat follows the stroke (ball/pong_body.js)
  table: [0.42, -0.10, 0.90, 0.10, -0.99, -0.06, 0.32, 0.12], edge: [0.30, 0.10, 0.95, 0.14, -0.98, 0.12, 0.55, 0.1], lap: [0.52, -0.20, 0.83, 0, -0.98, -0.18, 0.30, 0.18], fold: [0.93, -0.30, 0.20, 0.06, -0.30, -0.95, 0.45, 0.2], under: [0.95, -0.22, 0.24, -0.02, 0.62, -0.78, 0.35, 0.2],
  sticks: [0.36, -0.14, 0.92, 0.46, -0.86, -0.22, 0.95, 0.18], bite: [0.80, 0.34, -0.50, -0.30, -0.50, -0.81, 0.95, 0.10], glass: UP([0.62, -0.06, 0.78], [0, 1, 0.02], 0.72), lift: UP([0.80, 0.02, 0.58], [0, 1, -0.08], 0.75, 0.10), sip: UP([0.86, 0.26, 0.10], [-0.05, 0.84, -0.54], 0.75, 0.14), toast: UP([0.70, 0.12, 0.70], [0, 0.96, 0.28], 0.72, 0.15),
  palm: [0.62, 0.04, 0.78, -0.05, 1, 0.04, 0.42, 0.1], tray: [0.28, 0.02, 0.96, 0, 1, 0, -0.45, -0.05], give: [0.22, -0.06, 0.97, 0.10, 0.99, 0.05, -0.38, 0.05], rim: [0.96, -0.03, 0.26, 0.02, 1, 0.02, -0.38, 0.30] /* flat under it: bent fingers came through the plate */, wave: [0.05, 0.99, 0.10, 0.06, -0.10, 0.99, 0.08, 0.5], open: [0.36, 0.42, 0.83, 0.55, 0.72, -0.42, 0.22, 0.12], tell: [0.55, 0.28, 0.78, 0.40, 0.84, -0.36, 0.30, 0.15], chin: [0.42, 0.78, -0.46, -0.16, -0.42, -0.89, 0.95, 0.25], mouth: [0.72, 0.60, -0.34, -0.25, -0.20, -0.95, 0.25, 0.14], heart: [0.86, 0.30, -0.10, -0.05, -0.15, -0.98, 0.2, 0.3],
  fist: [0.22, -0.95, 0.20, 0.95, 0.22, -0.06, 1.15, 0.2], pan: [0.20, -0.93, 0.22, 0.96, 0.22, 0.02, 1.2, 0.25], stir: UP([0.75, 0.05, 0.65], [-0.10, 0.85, -0.45], 1.1, 0.3), cut: [0.30, -0.90, 0.30, 0.94, 0.32, 0.02, 1.1, 0.3], pinch: [0.45, -0.62, 0.64, 0.55, -0.50, -0.66, 0.75, 0.2], pot: UP([0.80, 0.02, 0.60], [0, 1, 0], 1.0, 0.35), pour: UP([0.72, -0.52, 0.46], [0.42, 0.85, 0.30], 1.0, 0.75), tilt: UP([0.10, 0.12, 0.98], [0.94, -0.26, 0.06], 0.8, 0.6), shake: UP([0.80, 0.15, 0.40], [0.25, 0.95, 0.05], 0.8, 0.5), rub: UP([0.90, 0.10, 0.30], [0.05, 0.92, 0.30], 0.8, 0.3), bat: [0.55, 0.10, 0.82, 0.80, 0.05, -0.60, 1.2, 0.2],
  chair: [0.30, -0.22, 0.93, 0.05, -0.97, -0.22, 0.95, 0.35], seat: [-0.10, -0.42, 0.90, 0.30, -0.88, -0.36, 0.85, 0.42], spoon: [0.42, 0.10, 0.90, 0.40, -0.88, -0.10, 0.95, 0.20], // table.js: on the back of a chair, on the edge of the seat, a spoon that stays level
};
// uRoom, vRoom: how light it is indoors, and how far somebody is indoors (that travels in the last number of every bone, which is 1 + room).
// one material for cloth, skin and hair: the fourth channel of the colour says which (as people.js does for Lan and Bo)
const SWAP = [
  ['float h = dot( N, L ) * 0.5 + 0.5 + br', 'sh *= 1.0 - 0.72 * vRoom; float skA = diffuseColor.a / max( opacity, 0.01 ), skK = smoothstep( 0.76, 0.66, skA ), skG = clamp( ( 1.0 - skA ) * 5.0, 0.0, 1.0 ) * ( 1.0 - skK );\n  float h = dot( N, L ) * 0.5 + 0.5 + br'],
  ['  vec3 sun = skSunCol', '  { vec3 k = skShade * vec3( 1.36, 1.02, 0.90 ) * mix( vec3( 1.0 ), amb * 1.55, 0.55 ) * mix( skQ.z, 1.0, half1 * 0.75 + 0.25 * sh ); k = mix( k, vec3( 1.07, 0.91, 0.88 ) * dot( k, vec3( 0.3, 0.5, 0.2 ) ), 0.60 ) * 1.34 + vec3( 0.05, 0.02, 0.02 ); shade = mix( shade, k, skK ); shade = mix( shade, vec3( 1.06, 1.0, 0.96 ) * dot( shade, vec3( 0.3, 0.5, 0.2 ) ), 0.55 * skG ); shade = mix( shade, uRoom * ( 0.66 + 0.36 * up ) * ( 0.84 + 0.16 * half1 ), 0.82 * vRoom ); }\n  vec3 sun = skSunCol'],
  ['skQ.w * sat )', 'skQ.w * sat * ( 1.0 - skK ) * ( 1.0 - 0.8 * vRoom ) )'], ['* skSunCol * p * lit * skP.x', '* skSunCol * p * lit * ( skP.x + skG * 0.5 )'], ['skP.y * ( pow( nh, 5.0 )', '( skP.y + skG * 0.35 ) * ( pow( nh, 5.0 )'],
];
function skinOf(look, map, room) {
  const m = look.toon({ kind: 'cloth', map, vertexColors: true }).clone(), base = Object.getPrototypeOf(m);
  m.onBeforeCompile = function (p) { base.onBeforeCompile.call(this, p); p.uniforms.uRoom = room; const add = 'varying float vRoom;\n'; p.vertexShader = add + p.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvRoom = clamp( skinned.w - 1.0, 0.0, 1.0 );'); p.fragmentShader = add + 'uniform vec3 uRoom;\n' + p.fragmentShader; if (SWAP.every(([x]) => p.fragmentShader.includes(x))) for (const [x, y] of SWAP) p.fragmentShader = p.fragmentShader.replace(x, y); { const f = p.fragmentShader, i = f.lastIndexOf('}'); p.fragmentShader = f.slice(0, i) + 'gl_FragColor.a = 1.0;\n}' + f.slice(i + 1); } /* that channel is what it is made of, not how much you see of it (fade.js looks at it) */ p.vertexShader = p.vertexShader.replace('#include <shadowmap_vertex>', '#ifdef USE_SHADOWMAP\n worldPosition.xyz += skSun * 0.12;\n#endif\n#include <shadowmap_vertex>'); };
  m.customProgramCacheKey = function () { return base.customProgramCacheKey.call(this) + 'crowd'; }; return m;
}

// ------------------------------------------------------------------ sums with turns: nine numbers, three columns after each other
const mat = () => new Float64Array(9);
const mul = (o, a, b) => { for (let c = 0; c < 9; c += 3) { const x = b[c], y = b[c + 1], z = b[c + 2]; o[c] = a[0] * x + a[3] * y + a[6] * z; o[c + 1] = a[1] * x + a[4] * y + a[7] * z; o[c + 2] = a[2] * x + a[5] * y + a[8] * z; } return o; };
const turn = (o, y, x, z) => { const a = cos(y), b = sin(y), c = cos(x), d = sin(x), e = cos(z), f = sin(z); o[0] = a * e + b * d * f; o[1] = c * f; o[2] = -b * e + a * d * f; o[3] = -a * f + b * d * e; o[4] = c * e; o[5] = b * f + a * d * e; o[6] = b * c; o[7] = -d; o[8] = a * c; return o; }; // round y, then x, then z
const frame = (o, ax, ay, az, nx, ny, nz) => { let l = hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; const k = ax * nx + ay * ny + az * nz; nx -= ax * k; ny -= ay * k; nz -= az * k; l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; o[0] = ax; o[1] = ay; o[2] = az; o[3] = nx; o[4] = ny; o[5] = nz; o[6] = ay * nz - az * ny; o[7] = az * nx - ax * nz; o[8] = ax * ny - ay * nx; return o; };
const back = (o, a) => { o[0] = a[0]; o[1] = a[3]; o[2] = a[6]; o[3] = a[1]; o[4] = a[4]; o[5] = a[7]; o[6] = a[2]; o[7] = a[5]; o[8] = a[8]; return o; };
const T1 = mat(), T2 = mat(), T3 = mat(), HF = [mat(), mat()];
const SLOTS = 13; // so many things somebody can have

export async function createBodies(look, recipes) {
  const breath = breather();
  const pic = sheet(here('../assets/crowd.webp'), look.tier), [pack, img] = await Promise.all([loadCrowd(here('../assets/crowd.pack'), breath), picture(pic.url)]);
  const parts = pack.parts, extra = pack.extras, BONES = extra.bones, FIRST = BONES.length, NB = FIRST + SLOTS, I = Object.fromEntries(BONES.map((b, i) => [b[0], i])), WHO = extra.people, WHITE = extra.white || [0.9625, 0.9625], has = n => I[n] !== undefined;
  const part = n => parts[n] || parts[n.replace('~', '')];
  const map = new THREE.Texture(img); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; map.needsUpdate = true; once(map);

  // ---------------------------------------------------------------- putting together: one long list of points; of every person where the full one, the light one and the things are
  const N = recipes.length, all = [], list = []; let nv = 0, ni = 0;
  const take = (who, name) => { const g = part(name); if (!g) throw new Error('crowd: no part ' + name); const q = { who, g, name, v: nv, i: ni, n: g.index.count }; list.push(q); nv += g.attributes.position.count; ni += q.n; return q; };
  const thing = (who, name, slot, lo) => { const g = things(name, lo), q = { who, g, name, thing: true, slot, v: nv, i: ni, n: g.I.length }; list.push(q); nv += g.P.length / 3; ni += q.n; return [q.i, q.n]; };
  recipes.forEach((r, w) => {
    const P = { r, i: w, full: null, light: null, things: {} }, id = WHO[r.id] ? r.id : Object.keys(WHO)[w % Object.keys(WHO).length]; P.who = WHO[id];
    for (const e of ['', '~']) { const from = ni; take(w, id + e); P[e ? 'light' : 'full'] = [from, ni - from]; }
    (r.with || []).forEach((t, k) => { if (k < SLOTS) { const light = thing(w, t, FIRST + k, true); P.things[t] = { slot: FIRST + k, full: TINY.has(t) ? light : thing(w, t, FIRST + k, false), light, at: null, name: t }; } }); all.push(P);
  });
  const smooth = g => { if (g.even) return g.even; const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => p.getX(i) + ',' + p.getY(i) + ',' + p.getZ(i); for (let i = 0; i < p.count; i++) { const q = m.get(k(i)) || [0, 0, 0]; q[0] += n.getX(i); q[1] += n.getY(i); q[2] += n.getZ(i); m.set(k(i), q); } const o = new Int8Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = m.get(k(i)), l = hypot(...q) || 1; for (let j = 0; j < 3; j++) o[i * 3 + j] = q[j] / l * 127; } return (g.even = o); };
  const pos = new Float32Array(nv * 3), even = new Int8Array(nv * 4), nor = new Int8Array(nv * 4), uv = new Uint16Array(nv * 2), col = new Uint16Array(nv * 4), sk = new Uint16Array(nv * 4), wt = new Uint8Array(nv * 4), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  for (const q of list) { await breath();
    if (q.thing) { const g = q.g, n = g.P.length / 3; for (let i = 0; i < n; i++) { const v = q.v + i; for (let j = 0; j < 3; j++) { pos[v * 3 + j] = g.P[i * 3 + j]; nor[v * 4 + j] = even[v * 4 + j] = g.N[i * 3 + j] * 127; col[v * 4 + j] = min(1, g.C[i * 4 + j]) * 65535; } col[v * 4 + 3] = g.C[i * 4 + 3] * 65535; uv[v * 2] = WHITE[0] * 65535; uv[v * 2 + 1] = WHITE[1] * 65535; sk[v * 4] = q.who * NB + q.slot; wt[v * 4] = 255; } for (let i = 0; i < q.n; i++) idx[q.i + i] = g.I[i] + q.v; continue; }
    const g = q.g, a = g.attributes, n = a.position.count, P = a.position, E = smooth(g);
    for (let i = 0; i < n; i++) {
      const v = q.v + i;
      nor[v * 4] = a.normal.getX(i) * 127; nor[v * 4 + 1] = a.normal.getY(i) * 127; nor[v * 4 + 2] = a.normal.getZ(i) * 127; for (let j = 0; j < 3; j++) even[v * 4 + j] = E[i * 3 + j];
      col[v * 4] = a.color.getX(i) * 65535; col[v * 4 + 1] = a.color.getY(i) * 65535; col[v * 4 + 2] = a.color.getZ(i) * 65535; col[v * 4 + 3] = a.color.getW(i) * 65535;
      pos[v * 3] = P.getX(i) / 8192; pos[v * 3 + 1] = P.getY(i) / 8192; pos[v * 3 + 2] = P.getZ(i) / 8192; uv[v * 2] = a.uv.getX(i) * 65535; uv[v * 2 + 1] = a.uv.getY(i) * 65535;
      for (let j = 0; j < 4; j++) { sk[v * 4 + j] = q.who * NB + a.skinIndex.getComponent(i, j); wt[v * 4 + j] = Math.round(a.skinWeight.getComponent(i, j) * 255); }
    }
    const f = g.index; for (let i = 0; i < q.n; i++) idx[q.i + i] = f.getX(i) + q.v;
  }
  const make = most => { const g = new THREE.BufferGeometry(), A = (n, a, s, norm) => g.setAttribute(n, make.shared?.attributes[n] || new THREE.BufferAttribute(a, s, norm)); A('position', pos, 3); A('normal', nor, 4, true); A('uv', uv, 2, true); A('color', col, 4, true); A('skinIndex', sk, 4); A('skinWeight', wt, 4, true); A('skN', even, 4, true); const x = new THREE.BufferAttribute(new idx.constructor(most), 1); x.setUsage(THREE.DynamicDrawUsage); g.setIndex(x); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); g.setDrawRange(0, 0); make.shared ||= g; return g; };
  const most = all.reduce((a, P) => a + P.full[1] + Object.values(P.things).reduce((b, t) => b + t.full[1], 0), 0), geo = make(most), low = make(all.reduce((a, P) => a + P.light[1], 0));
  const skeleton = new THREE.Skeleton(Array.from({ length: N * NB }, () => new THREE.Bone())), M = skeleton.computeBoneTexture().boneMatrices; // (making the picture for the card gives it a new list)
  let moved = true; skeleton.update = () => { if (skeleton.boneTexture && moved) { skeleton.boneTexture.needsUpdate = true; moved = false; } };
  const room = { value: new THREE.Color(0.9, 0.88, 0.88) }, skin = skinOf(look, map, room), group = new THREE.Group(), one = new THREE.Matrix4(), put = (g, m) => { const o = new THREE.SkinnedMesh(g, m); o.bind(skeleton, one); o.bindMode = THREE.DetachedBindMode; o.frustumCulled = false; group.add(o); return o; };
  const mesh = put(geo, skin), dark = put(low, skin), edge = make(all.reduce((a, P) => max(a, P.full[1]), 0) * 3), pen = put(edge, skin), line = look.outline?.(pen, 0.8); pen.removeFromParent(); if (line) { group.add(line); line.frustumCulled = false; } mesh.receiveShadow = true; mesh.name = 'crowd'; dark.name = 'crowd shade'; dark.castShadow = true; dark.receiveShadow = true; dark.visible = false; dark.count = 0; look.shades?.add(dark); group.name = 'crowd'; group.userData.world = true;

  // ---------------------------------------------------------------- the soft dark spot under everybody: feet that touch the floor
  const spots = (() => { const g = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { ...look.glsl.uniforms }, vertexShader: 'attribute float dark; varying vec2 q; varying float k; varying vec3 at; void main() { q = uv * 2.0 - 1.0; k = dark; vec4 w = modelMatrix * instanceMatrix * vec4( position, 1.0 ); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `${look.glsl.pars}\nvarying vec2 q; varying float k; varying vec3 at; void main() { float r = dot( q, q ); if ( r > 1.0 ) discard; gl_FragColor = vec4( vec3( 0.13, 0.06, 0.07 ), ( 1.0 - r ) * ( 1.0 - r ) * k * ( 1.0 - smoothstep( 14.0, 22.0, distance( cameraPosition, at ) ) ) ); ${look.glsl.end} }` }), o = new THREE.InstancedMesh(g, m, N * 3), d = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 1); g.setAttribute('dark', d); o.frustumCulled = false; o.renderOrder = 1; o.name = 'crowd spots'; o.count = 0; group.add(o); return { o, g, m, d }; })();
  const SM = new THREE.Matrix4();

  // ---------------------------------------------------------------- one person
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [0, 1, 2].map(i => a[i] - b[i]), len = a => hypot(...a);
  // of everybody: where the bones are at rest, how long arms and legs are, and the axes of elbow and knee at rest
  function build(P) {
    const R = P.rest = BONES.map((b, i) => P.who?.rest?.[i] || b.slice(2)), at = n => R[I[n]]; P.limb = ['r', 'l'].map((s, a) => { const m = a ? 1 : -1, d = sub(at('fa' + s), at('ua' + s)), e = sub(at('ha' + s), at('fa' + s)); return { l1: len(d), l2: len(e), up: back(mat(), frame(mat(), ...d, ...cross(d, [0, 0, 1]))), low: back(mat(), frame(mat(), ...e, ...cross(e, [0, 0, 1]))), hand: back(mat(), frame(mat(), ...e, -0.766 * m, -0.643, 0)), U: I['ua' + s], E: I['fa' + s], H: I['ha' + s], F: I['fi' + s], S: I['so' + s], m, o: a ? G.L : G.R, joint: sub(at('ua' + s), at('chest')) }; });
    P.leg = ['l', 'r'].map((s, a) => { const d = sub(at('sh' + s), at('th' + s)), e = sub(at('ft' + s), at('sh' + s)); return { l1: len(d), l2: len(e), up: back(mat(), frame(mat(), ...d, ...cross([0, 0, 1], d))), low: back(mat(), frame(mat(), ...e, ...cross([0, 0, 1], e))), T: I['th' + s], S: I['sh' + s], F: I['ft' + s], B: I['to' + s], m: a ? -1 : 1, ank: at('ft' + s)[1], wide: abs(at('ft' + s)[0]) }; });
    P.hip0 = at('hips')[1]; P.top = at('chest'); P.sitH = P.who?.sit ?? 0.10;
  }
  const R = Array.from({ length: NB }, mat), X = Array.from({ length: NB }, () => new Float64Array(3)); let RS = null; // of the one who is worked out now: the turn and the place of every bone, in metres of that person
  const child = (b, p) => { const r = R[p], a = RS[b], q = RS[p], x = a[0] - q[0], y = a[1] - q[1], z = a[2] - q[2], o = X[b], s = X[p]; o[0] = s[0] + r[0] * x + r[3] * y + r[6] * z; o[1] = s[1] + r[1] * x + r[4] * y + r[7] * z; o[2] = s[2] + r[2] * x + r[5] * y + r[8] * z; return o; };
  // two bones that reach: from J to (x, y, z), bent towards (qx, qy, qz)
  function reach(a, b, W, back1, back2, l1, l2, x, y, z, qx, qy, qz) {
    const J = X[a]; let dx = x - J[0], dy = y - J[1], dz = z - J[2], l = hypot(dx, dy, dz) || 1e-4; dx /= l; dy /= l; dz /= l; l = clamp(l, abs(l1 - l2) + 0.03, (l1 + l2) * 0.9985);
    const k = qx * dx + qy * dy + qz * dz; qx -= dx * k; qy -= dy * k; qz -= dz * k; const m = hypot(qx, qy, qz) || 1; qx /= m; qy /= m; qz /= m; const u = (l1 * l1 + l * l - l2 * l2) / (2 * l), h = sqrt(max(0, l1 * l1 - u * u)), E = X[b];
    E[0] = J[0] + dx * u + qx * h; E[1] = J[1] + dy * u + qy * h; E[2] = J[2] + dz * u + qz * h; W[0] = J[0] + dx * l; W[1] = J[1] + dy * l; W[2] = J[2] + dz * l;
    const nx = qy * dz - qz * dy, ny = qz * dx - qx * dz, nz = qx * dy - qy * dx; mul(R[a], frame(T1, E[0] - J[0], E[1] - J[1], E[2] - J[2], nx, ny, nz), back1); mul(R[b], frame(T1, W[0] - E[0], W[1] - E[1], W[2] - E[2], nx, ny, nz), back2);
  }
  function write(P, b, r, x, sx = 1, sy = 1, sz = 1) { // the turn r about the resting place, then to x; then the person: size, turn, place
    const a = RS[b], s = P.size, c0 = P.co, s0 = P.si, o = (P.i * NB + b) * 16, k0 = r[0] * sx, k1 = r[1] * sx, k2 = r[2] * sx, k3 = r[3] * sy, k4 = r[4] * sy, k5 = r[5] * sy, k6 = r[6] * sz, k7 = r[7] * sz, k8 = r[8] * sz, tx = x[0] - (k0 * a[0] + k3 * a[1] + k6 * a[2]), ty = x[1] - (k1 * a[0] + k4 * a[1] + k7 * a[2]), tz = x[2] - (k2 * a[0] + k5 * a[1] + k8 * a[2]);
    if (P.cradle) return borne(M, o, P.cradle, s, X[I.hips], k0, k1, k2, k3, k4, k5, k6, k7, k8, tx, ty, tz, 1 + P.room); // in somebody's arms (carry_body.js)
    M[o] = s * (c0 * k0 + s0 * k2); M[o + 1] = s * k1; M[o + 2] = s * (-s0 * k0 + c0 * k2); M[o + 4] = s * (c0 * k3 + s0 * k5); M[o + 5] = s * k4; M[o + 6] = s * (-s0 * k3 + c0 * k5); M[o + 8] = s * (c0 * k6 + s0 * k8); M[o + 9] = s * k7; M[o + 10] = s * (-s0 * k6 + c0 * k8);
    M[o + 12] = P.x + s * (c0 * tx + s0 * tz); M[o + 13] = P.y + s * ty; M[o + 14] = P.z + s * (-s0 * tx + c0 * tz); M[o + 15] = 1 + P.room;
  }
  function flat(P, slot, r, x, y, z, k = 1, kx = k, ky = k) { const o = (P.i * NB + slot) * 16; for (let i = 0; i < 3; i++) { M[o + i] = r[i] * kx; M[o + 4 + i] = r[3 + i] * ky; M[o + 8 + i] = r[6 + i] * k; } M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1 + P.room; } // in metres of the site

  // ---------------------------------------------------------------- the feet: they stand still where they are put, and are lifted one after the other when the body goes on
  // a foot: x z (site), yaw, up (heel up, radians; below 0 the toes are up), h (how high), on (it stands), and of the step: from where, how far
  const HEEL = [[0, -0.31], [0.18, -0.03], [0.30, 0], [0.58, 0.03], [0.82, 0.36], [1, 0.80]], heel = u => { let i = 0; while (i < 4 && u > HEEL[i + 1][0]) i++; const [a, p] = HEEL[i], [b, q] = HEEL[i + 1]; return p + (q - p) * sm(0, 1, (u - a) / (b - a)); };
  function neutral(P, a, o) { const l = P.leg[a], sit = P.g[G.sit] > 0.5, s = P.size, x = l.m * (sit ? 0.098 + P.knees : l.wide * 0.92 + P.wide) * s, z = (sit ? P.toes + l.m * P.slide : l.m * P.slide * 0.6) * s; o[0] = P.x + x * P.co + z * P.si; o[1] = P.z - x * P.si + z * P.co; o[2] = P.yaw + l.m * (sit ? 0.10 : 0.13); return o; }
  const NP = [0, 0, 0];
  function plant(P) { for (let a = 0; a < 2; a++) { const f = P.ft[a]; neutral(P, a, NP); f.x = NP[0]; f.z = NP[1]; f.yaw = NP[2]; f.up = f.h = 0; f.on = true; } P.going = false; P.vx = P.vz = 0; P.ox = P.x; P.oz = P.z; P.oyaw = P.yaw; }
  function feet(P, dt) {
    const s = P.size, dx = P.x - P.ox, dz = P.z - P.oz; if (dt > 0.15 || hypot(dx, dz) > 0.9) { plant(P); P.pace = 0; return; }
    const e = min(1, dt * 14); P.vx += (dx / dt - P.vx) * e; P.vz += (dz / dt - P.vz) * e; P.spin += (wrap(P.yaw - P.oyaw) / dt - P.spin) * e; P.ox = P.x; P.oz = P.z; P.oyaw = P.yaw;
    const v = hypot(P.vx, P.vz) / s, go = !P.glued /* the body goes, the feet stay: sitting down */ && v > (P.going ? 0.10 : 0.16) && P.g[G.sit] < 0.5, w = go ? min(1, v / 1.15) : 0; P.pace += (w - P.pace) * min(1, dt * 7); P.speed = v; const st = 0.61;
    if (go) {
      const T = clamp(0.90 * sqrt(1.45 / max(v, 0.2)), 0.60, 1.30) * P.step; if (!P.going) { // the foot that lies behind goes first
        P.going = true; const back = a => (P.ft[a].x - P.x) * P.vx + (P.ft[a].z - P.z) * P.vz, a = back(0) < back(1) ? 0 : 1; P.ph = st - a * 0.5; for (const f of P.ft) f.on = true; }
      P.ph += dt / T; P.beat = T;
      for (let a = 0; a < 2; a++) {
        const f = P.ft[a], q = (((P.ph + a * 0.5) % 1) + 1) % 1; if (q < st) { if (!f.on) { f.on = true; f.h = 0; } f.up = heel(q / st) * P.pace; continue; }
        if (f.on) { f.on = false; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.fu = f.up; } const u = (q - st) / (1 - st), left = (1 - u) * (1 - st) * T, ya = P.yaw + P.spin * left * 0.8, m = P.leg[a].m, x = m * (P.leg[a].wide * 0.62) * s, t = left + st * T * 0.47, k = sm(0, 1, u * 0.96 + 0.04 * u * u);
        const tx = P.x + P.vx * t + x * cos(ya), tz = P.z + P.vz * t - x * sin(ya); f.x = f.fx + (tx - f.fx) * k; f.z = f.fz + (tz - f.fz) * k; f.yaw = f.fy + wrap(ya + m * 0.10 - f.fy) * k; f.h = (sin(u * PI) * 0.055 + sin(min(1, u * 1.6) * PI) * 0.025) * (0.5 + 0.5 * P.pace); f.up = f.fu * (1 - sm(0, 0.45, u)) - 0.30 * P.pace * sm(0.55, 0.95, u) + 0.12 * sin(u * PI);
      }
    } else {
      if (P.going) { P.going = false; for (const f of P.ft) if (!f.on) { f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.fu = f.up; f.fh = f.h; f.t = 0; f.T = 0.30; } }
      let busy = false, worst = -1, bad = P.g[G.sit] > 0.5 ? 0.05 : 0.075; for (let a = 0; a < 2; a++) {
        const f = P.ft[a]; neutral(P, a, NP); if (!f.on) { busy = true; f.t += dt; const u = min(1, f.t / f.T), k = sm(0, 1, u); f.x = f.fx + (NP[0] - f.fx) * k; f.z = f.fz + (NP[1] - f.fz) * k; f.yaw = f.fy + wrap(NP[2] - f.fy) * k; f.h = (f.fh || 0) * (1 - k) + sin(u * PI) * 0.045; f.up = f.fu * (1 - k) + sin(u * PI) * 0.22 * (1 - u); if (u >= 1) { f.on = true; f.h = f.up = f.fh = 0; } continue; }
        f.up += -f.up * min(1, dt * 9); const d = hypot(f.x - NP[0], f.z - NP[1]) + abs(wrap(f.yaw - NP[2])) * 0.16; if (d > bad) { bad = d; worst = a; }
      }
      if (worst >= 0 && !busy && !P.glued && (P.still = (P.still || 0) + dt) > 0.05) { const f = P.ft[worst]; f.on = false; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; f.fu = f.up; f.fh = 0; f.t = 0; f.T = bad > 0.25 ? 0.34 : 0.42; P.still = 0; }
    }
  }
  // a small swing of what hangs (hair, hem, bag): two angles that run after a goal and swing through
  function loose(P, k, gx, gz, w, d, dt) { const j = P.jig, n = min(3, Math.ceil(dt / 0.03)), h = dt / n; for (let i = 0; i < n; i++) { j[k + 2] += ((gx - j[k]) * w * w - 2 * d * w * j[k + 2]) * h; j[k + 3] += ((gz - j[k + 1]) * w * w - 2 * d * w * j[k + 3]) * h; j[k] += j[k + 2] * h; j[k + 1] += j[k + 3] * h; } j[k] = clamp(j[k], -1.1, 1.1); j[k + 1] = clamp(j[k + 1], -0.8, 0.8); return j; }

  const O = new Float64Array(3), W3 = [new Float64Array(3), new Float64Array(3)];
  function pose(P, dt) {
    const g = P.g, k = P.c, v = P.v, f1 = P.f, v1 = P.w, n = min(5, Math.ceil(dt / 0.02)), h = dt / n; RS = P.rest;
    for (const o of [G.R, G.L]) { const d = hypot(g[o] - k[o], g[o + 2] - k[o + 2]); P.rise[o === G.R ? 0 : 1] = P.arc * min(0.10, d * 0.42); } // from one place on the table to another: a little over it, not through it
    if (dt > 0.12) { const e = min(1, dt * 5); for (let i = 0; i < NG; i++) { f1[i] = k[i] += (g[i] - k[i]) * e; v1[i] = v[i] = 0; } } // nobody sees it: straight to where it goes
    else for (let j = 0, top = 0.62 / h; j < n; j++) for (let i = 0; i < NG; i++) { const arm = i >= G.R && i < G.eyes, q = arm ? P.quick : i < G.R ? P.calm : 1, a = min(top, F1[i] * q), b = min(top, F2[i] * q); let to = g[i]; if (i === G.R + 1) to += P.rise[0]; else if (i === G.L + 1) to += P.rise[1]; v1[i] += ((to - f1[i]) * a * a - 2 * a * v1[i]) * h; f1[i] += v1[i] * h; v[i] += ((f1[i] - k[i]) * b * b - 2 * D2[i] * b * v[i]) * h; k[i] += v[i] * h; }
    P.co = cos(P.yaw); P.si = sin(P.yaw); if (P.air > 0 || dt <= 0 || P.cradle) plant(P); else feet(P, dt);
    const sit = clamp(k[G.sit], 0, 1), st = 1 - sit, s = P.size, w = P.pace, t = P.age, ph = P.ph * TAU, i7 = P.i * 1.7, C = cos(ph - 0.30), C2 = cos(2 * ph - 1.8), S2 = sin(2 * ph - 1.8), br = sin(P.breath), idle = (1 - w) * st;
    // standing still nobody stands on two legs alike: the weight goes from one to the other now and then
    P.lag += ((P.weight || 0) - P.lag) * min(1, dt * 1.8); const wt = P.lag * idle;
    const hip = X[I.hips]; hip[0] = k[G.hx] + 0.020 * C * w + 0.030 * wt; P.sink = max(P.need || 0, (P.sink || 0) * (1 - min(1, dt * 7))); P.low = (P.low || 0) + (P.sink - (P.low || 0)) * min(1, dt * 26); P.need = 0; hip[1] = P.hip0 - P.low + k[G.hy] - (0.020 + 0.013 * C2) * w - 0.007 * abs(wt) + 0.0016 * br; hip[2] = k[G.hz] + 0.008 * S2 * w - 0.006 * idle;
    turn(R[I.hips], k[G.ht] + 0.10 * C * w, k[G.hf] + 0.045 * w + 0.018 * S2 * w, k[G.ho] + 0.055 * C * w + 0.045 * wt);
    // the body bends a little by itself towards what the hands reach for
    let far = 0, turnTo = 0; for (const o of [G.R, G.L]) { const u = 1 - clamp(k[o + HANG], 0, 1), m = o === G.R ? -1 : 1, d = hypot(k[o] - m * 0.13, k[o + 2] - k[G.hz] - 0.02) - 0.33; if (d > 0) { far += d * u; turnTo -= m * d * u; } } far = min(far, 0.4); turnTo = clamp(turnTo, -0.3, 0.3);
    const lean = k[G.lean] + far * 1.05 + 0.02 * w, twist = k[G.twist] + turnTo * 0.75 - 0.17 * C * w, side = k[G.side] - 0.05 * C * w - 0.05 * wt + 0.012 * sin(t * 0.43 + i7) * (1 - w), long = 0.028 * sit;
    turn(T1, twist * 0.42, lean * 0.46, side * 0.45); mul(R[I.spine], R[I.hips], T1); child(I.spine, I.hips)[1] += long; turn(T1, twist * 0.58, lean * 0.54 - br * 0.010, side * 0.55); mul(R[I.chest], R[I.spine], T1); child(I.chest, I.spine)[1] += long;
    // the head: seen from the feet, it stays level while the body moves under it
    const cp = k[G.hf] + lean, look1 = clamp(k[G.yaw], -1.35, 1.35), hx = X[I.head]; turn(R[I.head], look1 + 0.02 * C * w, clamp(k[G.down], cp - 0.75, cp + 0.62) + 0.012 * S2 * w - 0.006 * br, k[G.over] + 0.03 * look1 * P.tilt); child(I.head, I.chest); { const r = R[I.head], z = 0.016 * clamp(k[G.down] - cp, -0.8, 0.8) + 0.02 * clamp(cp, 0, 0.5); hx[0] += r[6] * z; hx[1] += r[7] * z; hx[2] += r[8] * z; } // the neck gives way a little
    { const r = R[I.head], m = P.mouth, a = P.lips, b = RS[I.head], x = 0, y = a[1] - b[1], z = a[2] - b[2]; for (let i = 0; i < 3; i++) m[i] = hx[i] + r[i] * x + r[3 + i] * y + r[6 + i] * z; } // where the mouth is now: the food goes there
    if (P.cradle) P.cradle.head(R[I.head], R[I.chest], dt);
    // legs
    for (let a = 0; a < 2; a++) {
      const l = P.leg[a], m = l.m, J = child(l.T, I.hips), f = P.ft[a]; let x, y, z, ya, up = 0;
      if (P.cradle) { const q = hung(P.cradle, a, l, J); reach(l.T, l.S, X[l.F], l.up, l.low, l.l1, l.l2, q[0], q[1], q[2], q[3], q[4], q[5]); mul(R[l.F], R[l.S], turn(T2, m * 0.08, 0.5, 0)); if (l.B !== undefined) { child(l.B, l.F); R[l.B].set(R[l.F]); } continue; }
      if (P.air > 0) { x = m * 0.10; y = J[1] - (l.l1 + l.l2) * (0.985 - 0.30 * P.tuck); z = 0.10 * P.tuck - 0.02; ya = m * 0.2; up = 0.5; }
      else if (P.dangle && sit > 0.5) { const q = P.legs[a], c0 = 0.16 + q; x = J[0] + m * 0.012; y = J[1] - 0.045 - l.l2 * cos(c0); z = J[2] + l.l1 * 0.985 + l.l2 * sin(c0); ya = m * 0.12; up = 0.25 - q * 0.5; }
      else {
        const dx = (f.x - P.x) / s, dz = (f.z - P.z) / s, cx = dx * P.co - dz * P.si, cz = dx * P.si + dz * P.co, S_ = sin(ya = wrap(f.yaw - P.yaw)), C_ = cos(ya); up = f.up;
        for (let q = 0; ; q++) { // the ankle over the ball of the foot (heel up) or over the heel (toes up); when the leg is too short the heel comes up
          const cu = cos(up), su = sin(up), py = up >= 0 ? 0.024 : 0, pz = up >= 0 ? 0.082 : -0.064, ay = l.ank - py, az = -0.018 - pz, yy = ay * cu - az * su, zz = ay * su + az * cu + pz; x = cx + S_ * zz; y = py + yy + f.h + (P.lift || 0); z = cz + C_ * zz; if (q > 5 || f.h > 0.01 || up < 0) break; const d = hypot(x - J[0], y - J[1], z - J[2]) - (l.l1 + l.l2) * 0.994; if (d <= 0) break; up += 0.05 + d * 3.5;
        }
      }
      const kx = m * (0.07 + 0.10 * sit + P.knees * 1.5 * sit) + sin(ya) * 0.7; reach(l.T, l.S, X[l.F], l.up, l.low, l.l1, l.l2, x, y, z, kx, 0.30 * sit, 1); if (f.on && st > 0.5 && !(P.air > 0)) { const far = hypot(x - J[0], z - J[2]), len = (l.l1 + l.l2) * 0.994, dy = J[1] - y; if (hypot(far, dy) > len) P.need = max(P.need, min(0.09, P.low + dy - sqrt(max(0, len * len - far * far)))); } turn(R[l.F], ya, up, 0); if (l.B !== undefined) { child(l.B, l.F); mul(R[l.B], R[l.F], turn(T2, 0, -clamp(up, 0, 1.0) * 0.95, 0)); }
    }
    // arms
    FREE[0] = k[G.R + HANG] > 0.98 && !filled(P, 'R'); FREE[1] = k[G.L + HANG] > 0.98 && !filled(P, 'L'); const rest = ease(P, dt, idle, FREE);
    for (let a = 0; a < 2; a++) {
      const l = P.limb[a], o = l.o, m = l.m, r = R[I.chest], q = X[I.chest], H = X[l.H], hang = clamp(k[o + HANG], 0, 1); let j = l.joint, x = k[o], y = k[o + 1], z = k[o + 2], jx = q[0] + r[0] * j[0] + r[3] * j[1] + r[6] * j[2], jy = q[1] + r[1] * j[0] + r[4] * j[1] + r[7] * j[2], jz = q[2] + r[2] * j[0] + r[5] * j[1] + r[8] * j[2];
      let d0 = k[o + 3], d1 = k[o + 4], d2 = k[o + 5], n0 = k[o + 6], n1 = k[o + 7], n2 = k[o + 8];
      if (hang > 0.001) { // the arm that just hangs: it swings against the leg of its own side, the elbow and the hand a little later
        const lo = loll(P, a, idle), own = cos(ph + (a ? 0 : PI) - 0.35), late = cos(ph + (a ? 0 : PI) - 0.85), sw = -0.34 * own * w * P.arms + 0.05 + lo.sw, bend = 0.22 + lo.bend + (0.16 - 0.16 * late) * w * P.arms, out = 0.13 + lo.out + 0.03 * w + (a && P.things.tray?.at === 'L' ? 0.13 : 0), yw = twist * 0.6, sy = sin(yw), cy = cos(yw), ux = sin(out) * m, uy = -cos(out) * cos(sw), uz = cos(out) * sin(sw), fx = sin(out) * m * 0.35 - 0.10 * m, fy = -cos(sw + bend), fz = sin(sw + bend), hx_ = ux * l.l1 + fx * l.l2, hz_ = uz * l.l1 + fz * l.l2, e = 1 - hang;
        x = x * e + (jx + hx_ * cy + hz_ * sy) * hang; y = y * e + (jy + uy * l.l1 + fy * l.l2) * hang; z = z * e + (jz - hx_ * sy + hz_ * cy) * hang; const b2 = sw + bend - 0.10 - 0.10 * late * w; d0 = d0 * e - 0.10 * m * hang; d1 = d1 * e - cos(b2) * hang; d2 = d2 * e + sin(b2) * hang; n0 = n0 * e - 0.97 * m * hang; n1 = n1 * e; n2 = n2 * e - 0.24 * hang;
      }
      const hip = sm(0, 1, rest.k[a]) * hang; if (hip > 0.001) { // the back of the hand on the hip, the elbow out
        const h = X[I.hips], g = R[I.hips], e = 1 - hip, w_ = P.who.skirt ? 0.158 : 0.150, hy = 0.075, hz = 0.018, up = 0.035 * sin(hip * PI); x = x * e + (h[0] + g[0] * m * w_ + g[3] * hy + g[6] * hz + m * up) * hip; y = y * e + (h[1] + g[1] * m * w_ + g[4] * hy + g[7] * hz) * hip; z = z * e + (h[2] + g[2] * m * w_ + g[5] * hy + g[8] * hz) * hip + up;
        d0 = d0 * e - 0.42 * m * hip; d1 = d1 * e - 0.62 * hip; d2 = d2 * e + 0.66 * hip; n0 = n0 * e - 0.80 * m * hip; n1 = n1 * e + 0.10 * hip; n2 = n2 * e - 0.50 * hip;
      }
      // the shoulder goes along: up when the hand is high, forward when it is far
      let tx = x - jx, ty = y - jy, tz = z - jz; const tl = hypot(tx, ty, tz) || 1, hi = sm(-0.35, 0.9, ty / tl) * 0.055 + k[o + SHRUG] * 0.04 + 0.0025 * br, fw = clamp(tz / tl, -0.3, 1) * 0.022 + max(0, tl - (l.l1 + l.l2) * 0.90) * 0.55; if (l.S !== undefined) { child(l.S, I.chest); mul(R[l.S], r, turn(T2, -m * fw * 6, 0, m * hi * 6)); child(l.U, l.S); jx = X[l.U][0]; jy = X[l.U][1]; jz = X[l.U][2]; } else { jx += r[3] * hi + r[6] * min(fw, 0.06); jy += r[4] * hi + r[7] * min(fw, 0.06); jz += r[5] * hi + r[8] * min(fw, 0.06); const u = X[l.U]; u[0] = jx; u[1] = jy; u[2] = jz; }
      const out = k[o + ELBOW] * (1 - hang) + (0.10 + 0.55 * hip) * hang; reach(l.U, l.E, H, l.up, l.low, l.l1, l.l2, x, y, z, m * (0.30 + out * 1.6), -0.80 + out * 0.5, -0.62); const F = frame(HF[a], d0, d1, d2, n0, n1, n2); mul(R[l.H], F, l.hand);
      { // most of a turned hand is turned in the forearm
        const e = X[l.E], ax = H[0] - e[0], ay = H[1] - e[1], az = H[2] - e[2], L = hypot(ax, ay, az) || 1, b = R[l.E], p0 = -0.766 * m, p1 = -0.643, c0 = b[0] * p0 + b[3] * p1, c1 = b[1] * p0 + b[4] * p1, c2 = b[2] * p0 + b[5] * p1, i0 = ax / L, i1 = ay / L, i2 = az / L, sn = i0 * (c1 * F[5] - c2 * F[4]) + i1 * (c2 * F[3] - c0 * F[5]) + i2 * (c0 * F[4] - c1 * F[3]), kd = c0 * F[3] + c1 * F[4] + c2 * F[5], ci = c0 * i0 + c1 * i1 + c2 * i2, fi = F[3] * i0 + F[4] * i1 + F[5] * i2; let an = atan2(sn, kd - ci * fi) * 0.55; const c_ = cos(an), s_ = sin(an), v_ = 1 - c_;
        T2[0] = c_ + i0 * i0 * v_; T2[1] = i1 * i0 * v_ + i2 * s_; T2[2] = i2 * i0 * v_ - i1 * s_; T2[3] = i0 * i1 * v_ - i2 * s_; T2[4] = c_ + i1 * i1 * v_; T2[5] = i2 * i1 * v_ + i0 * s_; T2[6] = i0 * i2 * v_ + i1 * s_; T2[7] = i1 * i2 * v_ - i0 * s_; T2[8] = c_ + i2 * i2 * v_; T3.set(b); mul(b, T2, T3); }
      child(l.F, l.H); mul(R[l.F], R[l.H], turn(T2, 0, 0, -m * (k[o + CURL] * (1 - hang) + (l === P.limb[1] && P.things.tray?.at === 'L' ? -0.45 : 0.30) * hang) /* an empty tray hangs against the flat hand */));
    }
    for (let b = 0; b < FIRST; b++) if (DRAWN[b]) write(P, b, R[b], X[b]); const HB = P.head; if (HB !== 1) write(P, I.head, R[I.head], X[I.head], HB, HB, HB);
    // what hangs
    { const ay = P.spin * 0.10, vf = (P.vx * P.si + P.vz * P.co) / s, dv = clamp((k[G.lean] - P.lean0) / max(dt, 0.008), -4, 4), dh = clamp((k[G.yaw] - P.yaw0) / max(dt, 0.008), -5, 5); P.lean0 = k[G.lean]; P.yaw0 = k[G.yaw]; if (has('tail')) { const j = loose(P, 0, -k[G.down] * 0.75 + vf * 0.07 - dv * 0.05 + 0.05 * C2 * w, ay + dh * 0.05 - k[G.over] * 0.6 + 0.07 * C * w, 9.5, 0.34, dt); child(I.tail, I.head); mul(R[I.tail], R[I.head], turn(T2, 0, j[0], j[1])); write(P, I.tail, R[I.tail], X[I.tail], HB, HB, HB); }
      if (has('skf')) { const j = loose(P, 4, vf * 0.10 - lean * 0.2 * st + 0.06 * S2 * w, ay * 0.6 + 0.10 * C * w, 8, 0.3, dt); child(I.skf, I.hips); mul(R[I.skf], R[I.hips], turn(T2, 0, j[0] - 1.25 * sit, j[1] * st)); write(P, I.skf, R[I.skf], X[I.skf]); }
      if (has('bag')) { const p = P.r.bag === 'hips' || P.who?.bag === 'hips' ? I.hips : I.chest, j = loose(P, 8, vf * 0.12 - (p === I.chest ? lean : 0) + 0.08 * C2 * w, 0.10 * C * w, 7, 0.25, dt); child(I.bag, p); mul(R[I.bag], R[p], turn(T2, 0, j[0], j[1])); write(P, I.bag, R[I.bag], X[I.bag]); } }
    // the face: eyes that close, happy eyes, a smile or an open mouth
    const joy = k[G.joy], lid = clamp(k[G.eyes], 0.06, 1.15), r = R[I.head], hb = RS[I.head], on = (n, sx, sy, dy = 0) => { const b = I[n]; if (b === undefined) return; const a = RS[b], x = (a[0] - hb[0]) * HB, y = (a[1] - hb[1] + dy) * HB, z = (a[2] - hb[2]) * HB; for (let i = 0; i < 3; i++) O[i] = hx[i] + r[i] * x + r[3 + i] * y + r[6 + i] * z; write(P, b, r, O, HB * sx, HB * sy, HB * (sy ? 1 : 0)); };
    const arch = joy > 0.5, open = k[G.ty] > 0.14; on('eyes', arch ? 0 : 1, arch ? 0 : lid); on('joy', arch ? 1 : 0, arch ? clamp(joy, 0.6, 1) : 0); on('brow', 1, 1, k[G.brow] * 0.007); on('talk', open ? k[G.tx] : 0, open ? k[G.ty] : 0); on('smile', open ? 0 : k[G.sx], open ? 0 : k[G.sy]);
    // what is in the hands, or stands on the table
    for (const e of P.own) { const at = e.at; if (!at) continue; if (at === 'R' || at === 'L') held(P, e, at === 'R' ? 0 : 1); else if (at[0] !== 'on') { turn(T3, at[3] || 0, at[4] || 0, at[5] || 0); flat(P, e.slot, T3, at[0], at[1], at[2], e.k, e.k, e.ky); } } for (const e of P.own) if (e.at && e.at[0] === 'on') { const b = (P.i * NB + P.things[e.at[1]].slot) * 16, y = e.at[2] || 0, x = e.at[3] || 0, z = e.at[4] || 0, o = (P.i * NB + e.slot) * 16; for (let i = 0; i < 12; i++) M[o + i] = M[b + i] * (i > 3 && i < 8 ? e.ky ?? e.k ?? 1 : e.k || 1); /* ky: how full a glass is */ for (let i = 0; i < 3; i++) M[o + 12 + i] = M[b + 12 + i] + M[b + i] * x + M[b + 4 + i] * y + M[b + 8 + i] * z; M[o + 15] = 1 + P.room; }
    for (const e of P.own) if (e.mix > 0 && e.at) { const o = (P.i * NB + e.slot) * 16 + 12; if (e.mix === 1) { e.off = [0, 1, 2].map(i => e.off[i] - M[o + i]); const l = hypot(...e.off); e.T = 0.14 + l * 1.3; if (l > 0.7) { e.mix = 0; continue; } } const u = sm(0, 1, e.mix); for (let i = 0; i < 3; i++) M[o + i] += e.off[i] * u; e.mix = max(0, e.mix - dt / e.T - 1e-6); }
    moved = true;
  }
  const FACE = ['eyes', 'joy', 'smile', 'talk', 'brow', 'tail', 'skf', 'bag', 'pr', 'pl', 'gl', 'dish'], DRAWN = BONES.map(b => !FACE.includes(b[0]));
  const HA = [0, 0, 0, 0, 0, 0, 0, 0, 0], HP = [0, 0, 0];
  function held(P, e, a) { // in the axes of the hand (HF): along the fingers, out of the palm, to the thumb; then to the site
    const l = P.limb[a], F = HF[a], W = X[l.H], H = HOLD[e.name] || HOLD.glass, u = a ? -1 : 1, s = P.size, v = (q, i) => F[i] * q[0] + F[3 + i] * q[1] + F[6 + i] * u * q[2]; for (let i = 0; i < 3; i++) { HP[i] = (W[i] + v(H.at, i)) * s; HA[3 + i] = v(H.up, i); HA[6 + i] = v(H.to, i); } HA[0] = HA[4] * HA[8] - HA[5] * HA[7]; HA[1] = HA[5] * HA[6] - HA[3] * HA[8]; HA[2] = HA[3] * HA[7] - HA[4] * HA[6];
    const c0 = P.co, s0 = P.si; for (let j = 0; j < 9; j += 3) { const x = HA[j], z = HA[j + 2]; T3[j] = c0 * x + s0 * z; T3[j + 1] = HA[j + 1]; T3[j + 2] = -s0 * x + c0 * z; } flat(P, e.slot, T3, P.x + c0 * HP[0] + s0 * HP[2], P.y + HP[1], P.z - s0 * HP[0] + c0 * HP[2], e.k, e.name === 'sticks' ? P.pinch : e.k);
  }

  const NEUTRAL = new Float64Array(NG); NEUTRAL[G.eyes] = NEUTRAL[G.sx] = NEUTRAL[G.sy] = 1; NEUTRAL[G.tx] = 0.8; for (const [o, m] of [[G.R, -1], [G.L, 1]]) { NEUTRAL[o] = 0.2 * m; NEUTRAL[o + 1] = 0.75; NEUTRAL[o + 2] = 0.12; NEUTRAL[o + ALONG + 1] = -1; NEUTRAL[o + PALM] = -m; NEUTRAL[o + CURL] = 0.3; NEUTRAL[o + HANG] = 1; NEUTRAL[o + ELBOW] = 0.1; }
  let dirty = true, key = '';
  all.forEach((P, i) => {
    const r = P.r, F = () => new Float64Array(NG); Object.assign(P, { x: 0, y: 0, z: 0, yaw: 0, co: 1, si: 0, size: P.who.size || r.size || 1, head: 1, g: NEUTRAL.slice(), f: F(), w: F(), c: F(), v: F(), rise: [0, 0], arc: 1, quick: 1, calm: 1, pace: 0, ph: 0, beat: 1, step: 1 + ((i * 37) % 11 - 5) * 0.008, arms: 0.85 + (i * 29 % 7) * 0.05, breath: i * 1.7, blink: 1 + i * 0.37 % 3, knees: 0, toes: 0.30, slide: 0, wide: 0, tuck: 0, air: 0, legs: [0, 0], dangle: false, tilt: i % 2 ? 1 : -1, room: 0, lag: 0, weight: 0, spin: 0, vx: 0, vz: 0, ox: 0, oz: 0, oyaw: 0, lean0: 0, yaw0: 0, jig: new Float64Array(12), pinch: 1, on: true, mouth: [0, 1.26, 0.1], lips: P.who.mouth || [0, 1.262, 0.112], ft: [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, up: 0, h: 0, on: true, fx: 0, fz: 0, fy: 0, fu: 0, fh: 0, t: 0, T: 0.4 })), seen: false, age: i * 3.1, late: i * 0.013, own: Object.values(P.things) }); build(P); for (const e of P.own) { e.k = 1; e.mix = 0; e.soft = !!P.r.staff && ['dish', 'dish2', 'plate', 'pile'].includes(e.name); }
    P.has = { has: t => !!P.things[t]?.at };
    P.hand = (side, x, y, z, grip, bent) => { const o = side === 'R' ? G.R : G.L, m = side === 'R' ? 1 : -1, q = GRIPS[grip] || GRIPS.table, g = P.g; g[o] = -x * m; g[o + 1] = y; g[o + 2] = z; for (let j = 0; j < 6; j++) g[o + ALONG + j] = q[j] * (j % 3 ? 1 : m); g[o + CURL] = bent ?? q[6]; g[o + ELBOW] = q[7]; g[o + HANG] = 0; }; // x: outwards is plus, for both
    P.hang = side => { P.g[(side === 'R' ? G.R : G.L) + HANG] = 1; P.g[(side === 'R' ? G.R : G.L) + SHRUG] = 0; };
    const by = (side, name, x, y, z, grip) => { const q = GRIPS[grip], H = HOLD[name].at, u = [q[1] * q[5] - q[2] * q[4], q[2] * q[3] - q[0] * q[5], q[0] * q[4] - q[1] * q[3]], m = side === 'R' ? 1 : -1, d = [0, 1, 2].map(j => q[j] * H[0] + q[3 + j] * H[1] + u[j] * H[2]); P.hand(side, -(x * m - d[0]), y - d[1], z - d[2], grip); };
    P.grasp = by; // x here: to the left of the person is plus
    P.tip = (x, y, z, grip, name = 'sticks') => by('R', name, x, y, z, grip);
    P.bare = (t, v) => { const e = P.things[t]; if (e && !!e.bare !== v) { e.bare = v; dirty = true; } }; // bare: somebody else draws it (table_carry.js)
    P.put = (t, at = null) => { const e = P.things[t]; if (!e) return; if (!!e.at !== !!at) dirty = P.fresh = true; if (e.soft && e.at && at && (typeof at === 'string' ? at : at[0] === 'on') !== (typeof e.at === 'string' ? e.at : e.at[0] === 'on')) { const o = (P.i * NB + e.slot) * 16; e.off = [M[o + 12], M[o + 13], M[o + 14]]; e.mix = 1; } else if (!at || !e.at) e.mix = 0; e.at = at; }; // soft: what goes from hand to table (plates) glides over, it does not jump
    P.snap = () => { P.f.set(P.g); P.c.set(P.g); P.v.fill(0); P.w.fill(0); P.co = cos(P.yaw); P.si = sin(P.yaw); plant(P); P.pace = 0; };
    P.there = (side, d = 0.014) => { const o = side === 'R' ? G.R : G.L; return hypot(P.g[o] - P.c[o], P.g[o + 1] + P.rise[side === 'R' ? 0 : 1] - P.c[o + 1], P.g[o + 2] - P.c[o + 2]) < d; };
    P.goals = () => { P.g.set(NEUTRAL); }; P.snap();
  });

  // ---------------------------------------------------------------- once a picture: who is seen, who is near, and only then the sums
  const NEAR = look.tier === 'high' ? 9 : look.tier === 'low' ? 3.5 : 6.5, MOST = look.tier === 'low' ? 2 : 4, DARK = look.tier === 'high' ? 6 : look.tier === 'low' ? 3 : 5, CAP = look.tier === 'high' ? 60000 : 20000, order = [...all]; // DARK: so many of the nearest throw a shadow; CAP: triangles for all guests together, the nearest first, their outline last (the 0.88 leaves room for it and for the trays)
  let frames = 0; function update(dt, eye, seen, cast = true) {
    let ns = 0; frames++; const D = spots.d.array;
    for (const P of all) {
      const d = hypot(P.x - eye.x, P.y + 1 - eye.y, P.z - eye.z), was = P.seen; P.d = d; P.seen = P.on && d > 0.5 && !P.hidden && P.r.id !== twin.away && seen(P.x, P.y + 0.85, P.z, 1.15); P.breath += dt * (1.35 + (P.i % 5) * 0.09); P.age += dt; P.blink -= dt;
      if (abs(P.v[G.yaw]) > 2.6 && P.blink > 0.4 && P.blink < 3.4) P.blink = 0.14; P.g[G.eyes] = P.blink < 0.13 ? 0.05 : P.wide_ || 1; if (P.blink < 0) P.blink = 1.8 + ((P.i * 7 + floor(P.breath * 13)) % 17) * 0.22; // you blink when you turn your head
      if (!P.on) continue; P.late += dt; const every = !P.seen ? 0.25 : d > 24 ? 0.1 : d > 14 ? 0.05 : 0; if (!P.cradle && (P.late >= every || P.fresh || P.seen && !was)) { P.fresh = false; /* new in his hands: it is there at once, also far off, not for a moment where it was last */ pose(P, min(P.late, 0.3)); P.late = 0; } // who is not seen moves on slowly, so the shadow and the first picture are right
      if (P.seen && d < 20 && !P.cradle && !P.air && !(P.veil < 0.5)) { const put = (x, z, a, b, ya, k) => { SM.makeRotationY(ya); const e = SM.elements; e[0] *= a; e[2] *= a; e[8] *= b; e[10] *= b; SM.setPosition(x, P.y + 0.008, z); spots.o.setMatrixAt(ns, SM); D[ns++] = k; }, s = P.size; if (P.g[G.sit] < 0.5) put(P.x, P.z, 0.62 * s, 0.56 * s, P.yaw, 0.42); if (!P.dangle || P.g[G.sit] < 0.5) for (const f of P.ft) put(f.x + sin(f.yaw) * 0.03 * s, f.z + cos(f.yaw) * 0.03 * s, 0.19 * s, 0.34 * s, f.yaw, 0.62 * (1 - min(1, f.h * 9))); }
    }
    spots.o.count = ns; spots.o.visible = ns > 0; if (ns) { spots.o.instanceMatrix.needsUpdate = true; spots.d.needsUpdate = true; }
    order.sort((a, b) => a.d - b.d); let n = 0, m = 0, k = '', T = 0; for (const P of all) if (P.seen) T += P.light[1] / 3; full = look.tier === 'low' && T > (full > 1 ? 9000 : 11000) ? 1.7 : 1; for (const P of order) { P.dark = cast && P.on && !P.hidden && P.r.id !== twin.away && P.d < 13 + (P.dark ? 1 : 0) && m < DARK ? (m++, true) : false; const more = (P.full[1] - P.light[1]) / 3; P.close = P.seen && P.d < NEAR + (P.close ? 0.8 : 0) && n < MOST && (n < 2 || T + more < CAP * 0.88) ? (n++, T += more, true) : false; } for (const P of order) if (P.close) k += P.i + ','; for (const P of all) { if (P.seen && !P.close) further(P); k += (!P.seen ? '.' : P.close ? 'n' : P.d < 9 ? 'f' : 'F') + (P.dark ? 's' : '') + (P.close ? '' : P.coarse || 0); } if (k !== key || dirty) { key = k; dirty = false; choose(); }
  }
  const lose = (P, v) => { if (!!P.lost !== v) { P.lost = v; dirty = true; } }; // faded all the way (fade.js): not drawn at all. The fading is a box round the body, and a hand that reaches over the table is outside it
  // Whoever sits further off: the light form with fewer corners, never a dot beside it (thin.js, beside the game). One guest a picture is asked for
  const STEPS = [.02, .035, .06, .1]; let asked = -1, full = 1; /* a full house on a small phone: whoever sits further off may be a whole dot coarse */ const FINE = look.tier === 'high' ? 0 : look.tier === 'low' ? .0028 : .002; // metres a guest may be coarse, for each metre away
  function further(P) {
    const T = look.thinner; if (!P.forms) { P.coarse = 0; if (T && FINE && P.d > 5 && asked !== frames) { asked = frames; P.forms = []; const l = P.light; T.ask(T.request(geo, STEPS, { painted: true, scale: P.size || 1, only: idx.subarray(l[0], l[0] + l[1]) })).then(f => { P.forms = f.map(q => ({ cell: q.cell, idx: q.idx })); }); } return; }
    let s = 0; P.forms.forEach((f, i) => { if (f.cell <= (P.d - 1) * FINE * full * (P.glass ? 1.7 : 1) * (P.coarse > i ? 1.08 : 1)) s = i + 1; }); P.coarse = s; // a little slack, so it does not go to and fro
  }
  const now = () => { if (dirty) { dirty = false; choose(); } }; // what was put away after update: gone in this same picture
  const send = (a, n) => { a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n); a.needsUpdate = true; } }; // only the part that is drawn goes to the graphics card: the list of everybody is 1.4 MB, and somebody turns or takes something five times in 25 pictures
  function choose() {
    const a = geo.index.array, b = low.index.array; let n = 0, m = 0, l = 0; const add = r => { a.set(idx.subarray(r[0], r[0] + r[1]), n); n += r[1]; };
    for (const P of all) { if (P.seen) { const f = !P.close && P.coarse ? P.forms[P.coarse - 1] : null; if (P.lost); /* gone before the lens */ else if (f) { a.set(f.idx, n); n += f.idx.length; } else add(P.close ? P.full : P.light); for (const t of P.own) if (t.bare) continue; else if (t.at && P.d < 9) add(t[P.close ? 'full' : 'light']); else if (t.at && P.d < 18 && (t.name === 'tray' || t.name === 'dish' || t.name === 'dish2' || t.name === 'wok')) add(t.light); } if (P.dark) { b.set(idx.subarray(P.light[0], P.light[0] + P.light[1]), m); m += P.light[1]; } }
    if (line) { let c = 0; for (const P of order) if (P.close && !P.lost && P.d < 4.5 && c < 3 && l + P.full[1] <= edge.index.count && (n + l + P.full[1]) / 3 < CAP) { c++; edge.index.array.set(idx.subarray(P.full[0], P.full[0] + P.full[1]), l); l += P.full[1]; } edge.setDrawRange(0, l); send(edge.index, l); if (look.tier !== 'low') line.visible = l > 0; }
    geo.setDrawRange(0, n); send(geo.index, n); mesh.visible = n > 0; low.setDrawRange(0, m); send(low.index, m); dark.count = m; B.tris = (n + l) / 3; B.shade = m / 3;
  }
  function dispose() { look.shades?.delete(dark); group.removeFromParent(); geo.dispose(); low.dispose(); edge.dispose(); skin.dispose(); map.dispose(); skeleton.dispose(); spots.g.dispose(); spots.m.dispose(); spots.o.dispose(); }
  const eyes = P => ({ x: P.x, y: P.y + P.size * (P.rest[I.head][1] + 0.127 + P.c[G.hy]), z: P.z }); // where somebody's eyes are: for who looks at whom
  // a point of something somebody has (its own metres), where it is now in the site: the spout of the pot, the middle of the pan
  const spout = (P, name, x, y, z) => { const e = P.things[name]; if (!e?.at) return null; const o = (P.i * NB + e.slot) * 16; return [0, 1, 2].map(i => M[o + 12 + i] + M[o + i] * x + M[o + 4 + i] * y + M[o + 8 + i] * z); };
  const DAY = new THREE.Color(0.92, 0.89, 0.88), EVE = new THREE.Color(1.06, 0.80, 0.58), light = night => room.value.copy(DAY).lerp(EVE, night);
  const B = { group, all, mesh, light, update: (dt, ...r) => lifted(B, dt, () => update(dt, ...r)), pose, G, now, lose, dispose, eyes, spout, skin, tris: 0, shade: 0, points: nv, plant }; return B;
}
