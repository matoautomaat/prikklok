// ECHO ISLES: dragons far away in the sky. Long, without wings: they swim. One goes round the world in slow waves, dives into the sea of clouds and
// comes out again; one winds itself round a far isle; two young ones play with a pearl that glows; and now and then a great one passes low over the
// meadow, with its shadow, wind in the grass and a deep soft sound. Nothing to do, nothing to win: only something to see.
//
//   acts(ms, plan) -> what flies at that moment          place(act, t, o) -> where its head is, t seconds after it began
// Both know nothing but the clock of the server, so everybody sees the same. planner(C, giant) chooses the ways: never through an isle, always from under
// the clouds and back into them. Between two great passes there are always more than four minutes.
//   createDragons({ w, C, look, audio, fx, me, store, quiet, photo }) -> { update(dt, cam), list, ahead, dispose() }
//     quiet(): true during a fight, a film or indoors: then no great one comes low. photo(): the photo camera is open; who is looked at for a while looks back.
// The body comes from assets/dragons.pack (art/sky/dragons.py). It hangs on a line of points that is put in a small picture every frame, and the shader
// bends it along that line. Three strokes for all of them: the near bodies, the far bodies, and everything soft (pearl, glow, clouds where they dive).
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { bytes, picture, once, sheet, squeeze } from '../fetch.js';
import { floorAt } from '../sim.js';
import { ROUND } from '../look.js';
import { hash, rng } from './rules/rand.js';
import { skyAt } from './rules/clock.js';
import { giantWay } from './wonders.js';

const { sin, cos, hypot, min, max, abs, floor, sqrt, PI, atan2 } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), smooth = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
export const SEA = -27, DEEP = -66;            // the clouds, and so far under them that nothing shows
export const JADE = 0, GOLD = 1, INK = 2, CLOUD = 3;
const LONG = 36;                               // the length of the body in its own measure (dragons.py: S)

// ------------------------------------------------------------ what flies when
// lane: every so many seconds one act, that begins `late` seconds later at most and takes `last` seconds with its whole tail
// all of them low enough in the sky: whoever walks with a phone upright sees up to about 13 degrees above the horizon
export const LANES = { wave: { every: 270, late: 30, last: 214, from: 40 }, round: { every: 330, late: 60, last: 190, from: 175 }, pair: { every: 500, late: 90, last: 226, from: 330 }, pass: { every: 450, late: 95, last: 84, from: 210 } };
const isles = ROUND.map(([x, y, z, wide, , , pw, ph]) => ({ x, z, y, w: wide, h: wide * ph / pw, r: hypot(x, z), a: atan2(x, -z) }));
const high = q => q.y > 28 && q.y + q.h / 2 > 50, round2 = isles.filter(q => q.r < 300 && q.w >= 40 && high(q)), round1 = isles.filter(q => q.r > 350 && q.r < 530 && high(q)); // the ones that stand out above the clouds
const wet = ms => { const w = skyAt(ms).weather; return w === 'rain' || w === 'storm'; };

const begins = (lane, n) => { const L = LANES[lane]; return L.from + n * L.every + rng(hash('dragon', lane, n))() * L.late; };
function make(lane, n, C, giant) {
  const L = LANES[lane], R = rng(hash('dragon', lane, n)), t0 = L.from + n * L.every + R() * L.late, near = wet(t0 * 1000), dir = R() < 0.5 ? 1 : -1, a = { lane, n, t0, last: L.last, near, dir, key: lane + n, seed: R() * 100, bodies: [] };
  if (lane === 'wave') { const long = near ? 84 : 104 + R() * 16; Object.assign(a, { r: near ? 176 : 316, a0: R() * TAU, v: 10.5, beat: 47 + R() * 8, y: near ? 20 : 38, f: R() * TAU }); a.bodies.push({ kind: (n + 1) % 4, long, i: 0 }); }
  if (lane === 'round') { const l = near ? round2 : R() < 0.5 ? round2 : round1, m = l[floor(R() * l.length)], long = near ? 64 : 84 + R() * 16; Object.assign(a, { m, rho: m.w * 0.55 + 13, v: 8.4, top: m.y + m.h * 0.5 + 7, f: R() * TAU }); a.bodies.push({ kind: (n * 3 + 2) % 4, long, i: 0 }); }
  if (lane === 'pair') { const k = floor(R() * 2); Object.assign(a, { r: near ? 178 : 318, a0: R() * TAU, y: near ? 33 : 56, f: R() * TAU, rho: near ? 25 : 36 }); a.bodies.push({ kind: k ? INK : JADE, long: near ? 50 : 70, i: 0 }, { kind: k ? CLOUD : GOLD, long: near ? 46 : 64, i: 1 }); a.pearl = true; }
  if (lane === 'pass') { a.bodies.push({ kind: [GOLD, JADE, CLOUD, INK][((n % 4) + 4) % 4], long: 104 + R() * 14, i: 0 }); a.v = 17.5; a.seek = seek(a, R, C, giant); }
  return a;
}
// the way of a great one: from under the clouds, low over the middle of the world, and away again. Of a number of ways the first that touches nothing
const cube = (P, u, o) => { const n = P.length - 3, k = clamp(u, 0, 0.999999) * n, i = floor(k), t = k - i, a = (1 - t) ** 3 / 6, b = (3 * t ** 3 - 6 * t * t + 4) / 6, c = (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, d = t ** 3 / 6; for (let j = 0; j < 3; j++) o[j] = P[i][j] * a + P[i + 1][j] * b + P[i + 2][j] * c + P[i + 3][j] * d; return o; };
const LOW = 31; // so high over the meadow it goes, m
function* seek(a, R, C, giant) { // one way at a time, so that no picture has to wait for it
  let best = null, good = -1e9; const o = [0, 0, 0], g = { x: 0, y: 0, z: 0 };
  for (let k = 0; k < 40 && good < 0; k++) {
    const h = R() * TAU, out = h + (R() - 0.5) * 1.5, cx = (R() - 0.5) * 34 + 4, cz = (R() - 0.5) * 34 - 2, X = sin(h), Z = -cos(h), X2 = sin(out), Z2 = -cos(out), sway = (R() < 0.5 ? 1 : -1) * 22;
    const P = [[-430, -96], [-400, -92], [-355, -58], [-300, 2], [-240, 34], [-170, 40], [-95, 35, 1], [-30, LOW], [35, LOW, -1], [105, 36], [180, 48, 0.7], [250, 62], [315, 44], [372, -14], [418, -70], [470, -100], [520, -104]].map(([d, y, s = 0]) => { const f = d < 0; return [cx + (f ? X : X2) * d + (f ? -Z : -Z2) * s * sway, y, cz + (f ? Z : Z2) * d + (f ? X : X2) * s * sway]; });
    const T = [0]; let px = 0, py = 0, pz = 0, all = 0, room = 1e9; const N = 160; // the same speed everywhere
    for (let i = 0; i <= N; i++) { cube(P, i / N, o); if (i) { all += hypot(o[0] - px, o[1] - py, o[2] - pz); T.push(all); } [px, py, pz] = o;
      if (py < SEA) continue; for (const m of isles) { const e = hypot(px - m.x, pz - m.z); room = min(room, max(e - m.w * 0.5 - 13, py - m.y - m.h * 0.5 - 10)); }
      if (C && hypot(px, pz) < 150) for (const [ex, ez] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) for (const s of C.near(px + ex, pz + ez)) if (!s.giant) room = min(room, py - (s.kind === 'land' ? s.top(px + ex, pz + ez) : s.cy ?? s.y) - 19);
      if (giant) { giant.at(a.t0 + all / a.v, g); room = min(room, max(hypot(px - g.x, pz - g.z) - 34, py - g.y - 24)); } }
    if (room > good) { good = room; best = { P, T, all }; }
    yield;
  }
  a.way = best; a.room = good; a.last = best.all / a.v + a.bodies[0].long / a.v; if (C?.jetty && good < 0) a.last = 0; // a land with a castle or a big wheel where it would fly: this one stays away
}

export function planner(C = null, giant = null, soft = false) { // soft: never more than one try in a picture; until its way is found a great one simply is not there
  // it remembers the last few, so asking costs nothing
  const had = new Map(), get = (lane, n) => { const k = lane + n; let a = had.get(k); if (!a) { if (had.size > 40) had.clear(); had.set(k, a = make(lane, n, C, giant)); } return a; };
  const plan = (lane, n) => { const a = get(lane, n); while (a.seek) { if (a.seek.next().done) a.seek = null; else if (soft) return null; } return a; };
  plan.early = T => { const L = LANES.pass, a = get('pass', floor((T + 100 - L.from) / L.every)); if (a.seek && a.seek.next().done) a.seek = null; }; // a little work in every picture, long before it comes
  return plan;
}
export function acts(ms, plan = planner(), out = []) {
  const T = ms / 1000; out.length = 0;
  for (const k in LANES) { const L = LANES[k], n = floor((T - L.from) / L.every); for (let i = n - 1; i <= n; i++) { const t0 = begins(k, i); if (T < t0 || T > t0 + L.last + 40) continue; const a = plan(k, i); if (a && T >= a.t0 && T < a.t0 + a.last) out.push(a); } }
  return out;
}
// where the head of body b is, t seconds after its act began (also before that and after: the tail is still on its way)
const V3 = [0, 0, 0];
export function place(a, b, t, o) {
  const wag = 0.075 * b.long, q = TAU / (0.62 * b.long); // it swims: a slow wave through the whole body, sideways, and a smaller one up and down
  if (a.lane === 'wave') {
    const end = a.last - b.long / a.v - 8, up = smooth(t, 0, 16) * (1 - smooth(t, end - 16, end)), h = a.a0 + a.dir * a.v * t / a.r, s = t * a.v, r = a.r + wag * sin(s * q), k = a.f + TAU * t / a.beat;
    o.x = sin(h) * r; o.z = -cos(h) * r; o.y = mix(DEEP, a.y + (a.near ? 22 : 33) * sin(k) + (a.near ? 11 : 18) * sin(k * 0.5 + 1) + wag * 0.5 * sin(s * q * 0.77 + 1), up); return o;
  }
  if (a.lane === 'round') {
    const end = a.last - b.long / a.v, k = smooth(t, 0, end * 0.46) * (1 - smooth(t, end * 0.62, end)), s = t * a.v, r = a.rho * (1 - 0.16 * smooth(k, 0.8, 1)) + wag * 0.6 * sin(s * q), h = a.f + a.dir * s / a.rho;
    o.x = a.m.x + sin(h) * r; o.z = a.m.z + cos(h) * r; o.y = mix(DEEP + min(0, a.m.y - 20) * 0.2, a.top, k) + wag * 0.55 * sin(s * q * 0.77 + 2) * smooth(k, 0, 0.15); return o;
  }
  if (a.lane === 'pair') {
    const c = heart(a, t, V3), up = c[3], h = a.f + a.dir * t * (a.near ? 0.31 : 0.26) + b.i * PI + 0.25 * sin(t * 0.13 + b.i), r = a.rho * (1 + 0.16 * sin(t * 0.21 + b.i * 2)), az = atan2(c[0], -c[2]), side = cos(h) * r, high = sin(h) * r * 0.76 * up, deep = sin(h) * r * (0.9 - 0.5 * up) + cos(h * 0.5) * 5; // up in a flat ring, and then the ring stands up
    o.x = c[0] + cos(az) * side + sin(az) * deep; o.z = c[2] + sin(az) * side - cos(az) * deep; o.y = c[1] + high + wag * 0.3 * sin(t * 1.4 + b.i * 2); return o;
  }
  const w = a.way, d = clamp(t * a.v, 0, w.all); let lo = 0, hi = w.T.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (w.T[m] <= d) lo = m; else hi = m; }
  const u = (lo + (d - w.T[lo]) / (w.T[hi] - w.T[lo] || 1)) / (w.T.length - 1), e = 1e-3; cube(w.P, u, V3); const x = V3[0], y = V3[1], z = V3[2]; cube(w.P, min(1, u + e), V3); const dx = V3[0] - x, dz = V3[2] - z, l = hypot(dx, dz) || 1, s = t * a.v, g = wag * 0.72 * sin(s * q * 0.8 + a.seed);
  o.x = x - dz / l * g; o.z = z + dx / l * g; o.y = y + wag * 0.34 * sin(s * q * 0.62 + a.seed); if (t < 0) o.y = DEEP - 30; return o;
}
const H4 = [0, 0, 0, 0];
export function heart(a, t) { // the middle between two that play: there is the pearl. The fourth: how far they have come up
  const end = a.last - 8, up = smooth(t, 0, 30) * (1 - smooth(t, end - 30, end)), h = a.a0 + a.dir * t * (a.near ? 0.011 : 0.007); H4[0] = sin(h) * a.r; H4[2] = -cos(h) * a.r; H4[1] = mix(DEEP - 18, a.y, up) + 5 * sin(t * 0.17); H4[3] = smooth(t, 14, 46) * (1 - smooth(t, end - 46, end - 14)); return H4;
}

// ------------------------------------------------------------ and a line of cranes, high up, by day and when it is dry
export const LINE = { every: 215, last: 118 };
export function cranes(ms, out = []) { // -> [{ x, y, z, dx, dz, beat (their wings), show }]
  out.length = 0; const T = ms / 1000, n = floor(T / LINE.every), R = rng(hash('cranes', n)), t = T - n * LINE.every - R() * 70, k = t / LINE.last; if (k < 0 || k > 1) return out;
  const s = skyAt((n * LINE.every + 80) * 1000); if (s.weather === 'rain' || s.weather === 'storm' || s.hour > 0.74) return out;
  const h = R() * TAU, X = sin(h), Z = cos(h), off = (R() < 0.5 ? 1 : -1) * (165 + R() * 50), y = 50 + R() * 22, all = 7 + floor(R() * 5), side = R() < 0.5 ? 1 : -1, d = (k - 0.5) * 880, show = smooth(k, 0, 0.12) * (1 - smooth(k, 0.88, 1));
  for (let i = 0; i < all; i++) { const b = d - i * 8 + sin(t * 0.4 + i) * 1.2, l = off + side * i * 4.6 + sin(t * 0.31 + i * 0.5) * 1.6; out.push({ x: X * b + Z * l, z: Z * b - X * l, y: y + sin(b * 0.021) * 4 + sin(t * 0.7 + i * 0.9) * 0.7, dx: X, dz: Z, beat: t * 4.6 - i * 0.55, show }); }
  return out;
}

// ------------------------------------------------------------ the body
const NP = 44, WIDE = NP + 1, MOST = 8; // points of the line; the last place of each row is for the head
export function read(b) { // the unpacked pack: see dragons.py
  const text = new TextDecoder(), n = new DataView(b.buffer, b.byteOffset).getUint32(4, true); if (text.decode(b.subarray(0, 4)) !== 'DRG1') throw new Error('dragons: another kind of file');
  const J = JSON.parse(text.decode(b.subarray(8, 8 + n))), out = { S: J.S }; let at = 8 + n;
  const two = (A, w, k) => { const lo = b.subarray(at, at + k * w), hi = b.subarray(at + k * w, at + 2 * k * w); at += 2 * k * w; for (let c = 0; c < w; c++) { let s = 0; for (let i = 0; i < k; i++) { s = (s + (lo[c * k + i] | hi[c * k + i] << 8)) & 65535; A[i * w + c] = s; } } return A; };
  const one = (A, w, k) => { for (let c = 0; c < w; c++) { let s = 0; for (let i = 0; i < k; i++) { s = (s + b[at + c * k + i]) & 255; A[i * w + c] = s; } } at += w * k; return A; };
  for (const [name, v, f] of J.meshes) out[name] = { X: two(new Int16Array(v * 4), 4, v), U: two(new Uint16Array(v * 2), 2, v), N: one(new Int8Array(v * 3), 3, v), M: one(new Uint8Array(v * 4), 4, v), I: two(new Uint16Array(f * 3), 1, f * 3), v, f, Q: J.Q };
  return out;
}
async function shapes(look) {
  const [b, map] = await Promise.all([bytes(new URL('../assets/dragons.pack', import.meta.url).href).then(async q => { const z = new Uint8Array(q); return z[0] !== 0x1f ? z : typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : THREE.gunzipSync(z); }),
    (async () => { const s = sheet(new URL('../assets/dragons.webp', import.meta.url).href, look.tier, look.lean), t = new THREE.Texture(squeeze(await picture(s.url), s.most)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; once(t).needsUpdate = true; return t; })()]), S = read(b), out = { map };
  for (const k of ['near', 'far']) {
    const q = S[k], g = new THREE.InstancedBufferGeometry(), put = (n, a, w, o) => g.setAttribute(n, new THREE.BufferAttribute(a, w, o)), N = new Int8Array(q.v * 4); for (let i = 0; i < q.v; i++) for (let c = 0; c < 3; c++) N[i * 4 + c] = q.N[i * 3 + c];
    put('aX', q.X, 4); put('aN', N, 4, true); put('aU', q.U, 2); put('aM', q.M, 4); g.setIndex(new THREE.BufferAttribute(q.I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); g.userData.Q = q.Q;
    for (const n of ['iA', 'iB']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } g.instanceCount = 0; out[k] = g;
  }
  return out;
}
// iA: row, thickness (m), kind, how much of it shows   iB: glow, haze, its own time, whether it keeps its true depth (NEARER)
const BEND = `attribute vec4 aX, aN, aM; attribute vec2 aU; attribute vec4 iA, iB; uniform highp sampler2D line; uniform float skTime, dot_, q;
  vec3 dgP(int i) { return texelFetch(line, ivec2(clamp(i, 0, ${NP - 1}), int(iA.x) * 2), 0).xyz; } vec3 dgU(int i) { return texelFetch(line, ivec2(min(i, ${NP - 1}), int(iA.x) * 2 + 1), 0).xyz; }
  vec3 dgW, dgN;
  void bend() {
    vec4 p = aX / q; float k = aM.w / 32.0, wave = aM.x / 255.0, along = aM.y / 255.0, head = aM.z / 255.0, t = iB.z, r = iA.y;
    if (wave > 0.0) { float w = k > 6.5 ? 1.0 : 0.0, a = t * mix(2.1, 1.35, w) - along * mix(3.2, 7.0, w) - p.w * 0.8 + p.x * 1.3, big = wave * mix(0.34, 1.15, w); if (k > 5.5 && k < 6.5) { p.z += sin(t * 0.8 + p.w * 0.6 + sign(p.x) * 0.9) * wave * 1.5; p.y += cos(t * 0.8 + p.w * 0.6 + sign(p.x) * 0.9) * wave * 0.6; } else { p.x += sin(a) * big; p.y += cos(a * 0.83 + p.w) * big * 0.62; } }
    float f = clamp(p.w / ${LONG.toFixed(1)}, 0.0, 1.0) * ${(NP - 1).toFixed(1)}; int i = int(min(floor(f), ${(NP - 2).toFixed(1)})); float u = f - float(i); vec3 a = dgP(i - 1), b = dgP(i), c = dgP(i + 1), d = dgP(i + 2); if (i == 0) a = 2.0 * b - c;
    vec3 at = 0.5 * (2.0 * b + (c - a) * u + (2.0 * a - 5.0 * b + 4.0 * c - d) * u * u + (3.0 * b - a - 3.0 * c + d) * u * u * u), F = -normalize(0.5 * (c - a + 2.0 * (2.0 * a - 5.0 * b + 4.0 * c - d) * u + 3.0 * (3.0 * b - a - 3.0 * c + d) * u * u));
    vec3 U = mix(dgU(i), dgU(i + 1), u), X = normalize(cross(U, F)); U = cross(F, X); vec3 n = aN.xyz; dgW = at + (X * p.x + U * p.y + F * p.z) * r; dgN = X * n.x + U * n.y + F * n.z;
    if (head > 0.0) { vec3 hF = texelFetch(line, ivec2(${NP}, int(iA.x) * 2), 0).xyz, hU = texelFetch(line, ivec2(${NP}, int(iA.x) * 2 + 1), 0).xyz, hX = normalize(cross(hU, hF)); hU = cross(hF, hX); float z = p.z - p.w; vec3 w = dgP(0) + (hX * p.x + hU * p.y + hF * z) * r; dgW = mix(dgW, w, head); dgN = mix(dgN, hX * n.x + hU * n.y + hF * n.z, head); }
    dgN = normalize(dgN); if (k > 2.5) dgW += dgN * max(0.0, distance(dgW, cameraPosition) * dot_ * (k > 6.5 ? 0.62 : 0.3) - 0.03 * r); // a whisker never becomes thinner than a line you can see
  }`;
// The painted clouds stand in rows behind each other from 60 m on: at its true place a far dragon would hardly ever be seen. So for what covers what (only for that) it
// counts as nearer the further it is; who winds himself round an isle keeps his true place, so that he goes behind it (iB.w = 1).
const NEARER = `vec4 nearer(vec4 m, float true_) { vec4 c = projectionMatrix * m; float d = -m.z, e = mix(d > 130.0 ? 130.0 + (d - 130.0) * 0.22 : d, d, true_); if (d > 1.0) c.z = (projectionMatrix[2][2] * -e + projectionMatrix[3][2]) / e * c.w; return c; }`;
const SKIN = ['#8CC9A9', '#E7B04B', '#4A6CB4', '#EEF1F6'], HAIR = ['#EA7363', '#D9513A', '#B9D4F2', '#F3A98A'], GLOW = ['#74FFCB', '#FFC45E', '#6FA8FF', '#A9B4FF'], hues = l => l.map(h => new THREE.Color(h));
const PAINT = `uniform sampler2D map; uniform vec3 skyLow, seaLit, skin[4], hair[4], shines[4]; uniform float night, near_; varying vec3 dW, dN; varying vec2 dU; varying vec4 dK; varying vec3 dI;
  void main() {
    if (dI.x < 0.995 && dI.x < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) || dW.y < -30.0) discard; // it goes as mist goes, and under the clouds there is nothing to see
    vec4 t = texture2D(map, dU); vec3 alb = t.rgb; float glow = clamp((t.a - 0.5) * 2.0, 0.0, 1.0); int kind = int(dK.x + 0.5); float what = dK.y;
    float green = smoothstep(0.015, 0.09, alb.g - alb.r), red = smoothstep(0.10, 0.34, alb.r - alb.g) * step(1.5, what) * (1.0 - step(2.5, what) * step(what, 4.5)); // the sheet is jade and coral: the others get their own colours over it
    float l = dot(alb, vec3(0.25, 0.65, 0.10)); alb = mix(alb, skin[kind] * (kind == 1 ? pow(l / 0.46, 0.42) * mix(vec3(1.06, 0.60, 0.34), vec3(1.0), smoothstep(0.06, 0.42, l)) : vec3(pow(l / 0.46, 0.75))) + max(l - 0.52, 0.0) * 0.5, green * step(0.5, dK.x)); // dark gold is copper, not mud
    alb = mix(alb, hair[kind] * (0.30 + 2.1 * dot(alb, vec3(0.3, 0.6, 0.1))), red * step(0.5, dK.x));
    vec3 N = normalize(dN), E = cameraPosition - dW; float far = length(E); E /= far; bool leaf = what > 1.5 && what < 2.5 || what > 4.5 && what < 5.5; if (leaf && dot(N, E) < 0.0) N = -N; vec3 L = skSun; float nv = clamp(dot(N, E), 0.0, 1.0);
    float h = dot(N, L) * 0.5 + 0.5, lit = smoothstep(0.47, 0.57, h + (l - 0.45) * 0.10), up = N.y * 0.5 + 0.5; vec3 amb = mix(skDown, skUp, smoothstep(0.12, 0.85, up)), shade = skShade * mix(vec3(1.0), amb * 1.55, 0.55) * mix(0.74, 1.0, smoothstep(0.16, 0.52, h)) * 1.32;
    float lum = dot(alb, vec3(0.2126, 0.7152, 0.0722)); vec3 deep = mix(alb * mix(vec3(1.0), alb / max(lum, 0.02), 0.16), skShade * lum * 1.55, 0.10), c = mix(deep * shade, alb * skSunCol * mix(0.93, 1.05, smoothstep(0.55, 1.0, h)), lit) + alb * skSunCol * vec3(1.0, 0.72, 0.5) * smoothstep(0.25, 0.75, lit) * smoothstep(1.0, 0.8, lit) * 0.30;
    float nh = max(dot(N, normalize(L + E)), 0.0); if (!leaf) { c += (alb * 0.6 + 0.35) * skSunCol * smoothstep(0.30, 0.62, pow(nh, 14.0) * (0.55 + 0.9 * glow + 0.6 * l)) * lit * 0.34; // the scales shine like silk
      c += (alb * 0.6 + 0.25) * skRim * smoothstep(0.50, 0.85, 1.0 - nv) * smoothstep(0.25, 0.8, up) * 0.42; c = mix(c, c * vec3(0.34, 0.30, 0.40), near_ * max(smoothstep(0.34, 0.14, nv) * 0.22, smoothstep(7.0, 2.5, nv / max(fwidth(nv), 1e-4)) * 0.75)); } // the line of the brush round its body: as wide as a brush, however flat what it draws is
    else c += alb * skSunCol * (pow(max(dot(-E, L), 0.0), 2.0) * 0.6 + 0.10); // the sun shines through the mane
    if (what > 3.5 && what < 4.5) c = max(c, alb * (0.55 + 0.6 * night)) + alb * dI.y * 0.8; // the eyes
    c += shines[kind] * night * (glow * 1.0 + 0.06) * (0.80 + 0.20 * sin(dK.z * 0.35 - skTime * 1.1)) * dI.y; // at night: a faint light under the skin that runs along it
    // the air: it belongs to the far isles, and melts into the clouds below
    vec3 d = -E; float s = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(skSun.x, 0.0, skSun.z))), 0.0), 4.0), hz = 0.62 * (1.0 - exp(-1.05 * far / skFogN.y)) * dI.z; c = mix(c, mix(skFogCol, skyLow, 0.35 + 0.5 * s), hz);
    c = mix(c, mix(seaLit, skFogCol, 0.45), smoothstep(-8.0, -26.0, dW.y) * 0.96); gl_FragColor = vec4(c, 1.0);`;
function bodies(S, look, scene) {
  const U = look.U, line = new THREE.DataTexture(new Float32Array(WIDE * MOST * 2 * 4), WIDE, MOST * 2, THREE.RGBAFormat, THREE.FloatType), u = { ...look.glsl.uniforms, line: { value: line }, map: { value: S.map }, dot_: { value: 0.001 }, q: { value: S.near.userData.Q }, skyLow: U.skyLow, seaLit: U.seaLit, night: U.night, skin: { value: hues(SKIN) }, hair: { value: hues(HAIR) }, shines: { value: hues(GLOW) } };
  const vert = `${BEND} ${NEARER} varying vec3 dW, dN, dI; varying vec2 dU; varying vec4 dK; void main() { bend(); dW = dgW; dN = dgN; dU = aU / 8192.0; dK = vec4(iA.z, aM.w / 32.0, aX.w / q, 0.0); dI = vec3(iA.w, iB.x, iB.y); gl_Position = nearer(viewMatrix * vec4(dgW, 1.0), iB.w); }`;
  const out = {}, dark = new THREE.ShaderMaterial({ uniforms: { line: u.line, dot_: { value: 0 }, q: u.q, skTime: U.time }, vertexShader: `${BEND} void main() { bend(); gl_Position = projectionMatrix * viewMatrix * vec4(dgW, 1.0); }`, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', side: THREE.DoubleSide });
  for (const k of ['near', 'far']) {
    const m = new THREE.Mesh(S[k], new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...u, near_: { value: k === 'near' ? 1 : 0.35 } }, vertexShader: vert, fragmentShader: `${look.glsl.pars}\n${PAINT}${look.glsl.end}}` }));
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = 'dragons:' + k; m.customDepthMaterial = dark; m.visible = false; scene.add(m); out[k] = m;
  }
  return { ...out, line, u, dispose() { for (const k of ['near', 'far']) { scene.remove(out[k]); out[k].geometry.dispose(); out[k].material.dispose(); } dark.dispose(); line.dispose(); S.map.dispose(); } };
}
// everything soft, in one stroke. kind 0: a cloud, 1: light, 2: the pearl, 3: a crane
const SOFT = 64;
function soft(U, low, scene) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const at = new Float32Array(SOFT * 4), col = new Float32Array(SOFT * 4), A = [['iP', at], ['iC', col]].map(([k, a]) => { const b = new THREE.InstancedBufferAttribute(a, 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; });
  const m = new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, uniforms: { t: U.time, lit: U.seaLit, mid: U.cloudMid, fog: U.fogCol, low, ff: U.fogFar },
    vertexShader: NEARER + 'attribute vec4 iP, iC; varying vec2 p; varying vec4 c; varying float d; void main() { p = position.xy; c = iC; vec4 m = viewMatrix * vec4(iP.xyz, 1.0); m.xy += p * vec2(1.0, c.a < 1.5 ? 0.62 : 1.0) * iP.w; if (c.a > 5.0) p.x *= c.g; d = -m.z; gl_Position = nearer(m, 0.0); }',
    fragmentShader: `float seg(vec2 q, vec2 a, vec2 b, float r0, float r1) { vec2 e = b - a; float h = clamp(dot(q - a, e) / dot(e, e), 0.0, 1.0); return length(q - a - e * h) - mix(r0, r1, h); } uniform float t, ff; uniform vec3 lit, mid, fog, low; varying vec2 p; varying vec4 c; varying float d; float h(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float r = length(p), a, cover = 1.0; vec3 o; float hz = 1.0 - exp(-1.3 * d / ff);
        if (c.a < 1.5) { float q = n(p * 2.1 + c.r * 37.0 + t * 0.05) * 0.65 + n(p * 5.0 + c.r * 11.0 - t * 0.06) * 0.35; a = smoothstep(1.0, 0.35, r + (q - 0.5) * 0.85) * c.a; o = mix(mix(mid, lit, 0.35 + 0.65 * smoothstep(-0.5, 0.6, p.y + (q - 0.5) * 0.9)), mix(fog, low, 0.5), hz * 0.8); }
        else if (c.a < 3.0) { a = pow(max(0.0, 1.0 - r), 2.3) * (c.a - 2.0); o = c.rgb; cover = 0.0; }
        else if (c.a > 5.0) { float f = c.r, k = max(fwidth(p.y), 0.02), body = min(seg(p, vec2(-0.20, 0.0), vec2(0.16, 0.02), 0.05, 0.075), min(seg(p, vec2(0.16, 0.03), vec2(0.60, 0.13), 0.045, 0.022), seg(p, vec2(-0.20, 0.0), vec2(-0.66, -0.05), 0.03, 0.012)));
          vec2 e = vec2(0.05, 0.34 * f + 0.10), tip = vec2(-0.22, 0.86 * f), e2 = vec2(0.14, 0.27 * f + 0.10), tip2 = vec2(-0.02, 0.70 * f); float wing = min(seg(p, vec2(0.0, 0.04), e, 0.13, 0.12), seg(p, e, tip, 0.12, 0.02)), back = min(seg(p, vec2(0.05, 0.04), e2, 0.10, 0.09), seg(p, e2, tip2, 0.09, 0.02)); float q = min(min(body, wing), back); a = smoothstep(k, -k, q) * c.b;
          float black = max(smoothstep(0.52, 0.72, abs(p.y)), smoothstep(-0.18, -0.34, p.x) * 0.7); o = mix(lit * 1.04, mid * 0.72, back < min(body, wing) ? 0.75 : smoothstep(0.02, -0.06, p.y) * 0.5); o = mix(o, mid * 0.22, black * 0.8); o = mix(o, vec3(0.75, 0.10, 0.06) * lit, smoothstep(0.10, 0.04, length(p - vec2(0.58, 0.16)))); o = mix(o, mix(fog, low, 0.5), hz * 0.42); }
        else { float s = smoothstep(1.0, 0.94, r); a = s; vec3 k = vec3(p, sqrt(max(0.0, 1.0 - r * r))); o = mix(c.rgb, vec3(1.0), 0.45 + 0.5 * smoothstep(0.2, 1.0, dot(k, normalize(vec3(-0.4, 0.6, 0.7))))); }
        if (a < 0.004) discard; gl_FragColor = vec4(o, 1.0);\n#include <colorspace_fragment>\n gl_FragColor = vec4(gl_FragColor.rgb * a, a * cover); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = 2; o.name = 'dragons:soft'; scene.add(o); let n = 0;
  const put = (x, y, z, s, r, g_, b, a) => { if (n >= SOFT) return; const i = n++ * 4; at[i] = x; at[i + 1] = y; at[i + 2] = z; at[i + 3] = s; col[i] = r; col[i + 1] = g_; col[i + 2] = b; col[i + 3] = a; };
  return { mesh: o, clear() { n = 0; }, cloud: (x, y, z, s, seed, a) => a > 0.01 && put(x, y, z, s, seed, 0, 0, min(a, 1)), light: (x, y, z, s, c, a) => a > 0.01 && put(x, y, z, s, c.r, c.g, c.b, 2 + min(a, 0.99)), pearl: (x, y, z, s, c) => put(x, y, z, s, c.r, c.g, c.b, 4), crane: (x, y, z, s, wing, way, a) => put(x, y, z, s, wing, way, a, 6),
    done() { g.instanceCount = n; o.visible = n > 0; if (n) for (const b of A) b.needsUpdate = true; }, dispose() { scene.remove(o); g.dispose(); m.dispose(); } };
}

// ------------------------------------------------------------ the sound of a great one: deep, soft, and only as long as it is near
function sing({ ctx, sfx, wet }, loud = 1) { // one long low tone, like a horn far away; the upper tones are what a phone can play
  const c = ctx.currentTime + 0.05, a = ctx.createGain(), low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 520; a.gain.setValueAtTime(0, c); a.gain.linearRampToValueAtTime(0.17 * loud, c + 1.1); a.gain.setTargetAtTime(0, c + 2.2, 0.75); a.connect(low); low.connect(sfx); if (wet) low.connect(wet); let last;
  for (const [f, g] of [[1, 1], [2, 0.55], [3, 0.30], [4, 0.14]]) { const o = ctx.createOscillator(), q = ctx.createGain(); q.gain.value = g; o.frequency.setValueAtTime(62 * f, c); o.frequency.exponentialRampToValueAtTime(98 * f, c + 1.3); o.frequency.exponentialRampToValueAtTime(70 * f, c + 4.4); o.connect(q); q.connect(a); o.start(c); o.stop(c + 5.5); last = o; }
  last.onended = () => low.disconnect();
}
function voice(tap) {
  const { ctx, sfx, wet } = tap, out = ctx.createGain(), low = ctx.createBiquadFilter(), pan = ctx.createStereoPanner?.(), stop = [], t = ctx.currentTime; out.gain.value = 0; low.type = 'lowpass'; low.frequency.value = 420; low.connect(out); if (pan) { out.connect(pan); pan.connect(sfx); if (wet) pan.connect(wet); } else out.connect(sfx);
  const n = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.12; d[i] = b * min(1, i / 9000, (d.length - i) / 9000 + 0.25); } const s = ctx.createBufferSource(); s.buffer = n; s.loop = true; const air = ctx.createGain(); air.gain.value = 0.9; s.connect(air); air.connect(low); s.start(); stop.push(s); // the air it moves
  const hum = ctx.createGain(); hum.gain.value = 0.10; hum.connect(low); for (const [f, g] of [[73.4, 1], [110.2, 0.55], [146.6, 0.4], [220.6, 0.16]]) { const o = ctx.createOscillator(), a = ctx.createGain(), v = ctx.createOscillator(), w = ctx.createGain(); o.frequency.value = f; a.gain.value = g; v.frequency.value = 0.13 + f * 0.0006; w.gain.value = f * 0.006; v.connect(w); w.connect(o.frequency); o.connect(a); a.connect(hum); o.start(); v.start(); stop.push(o, v); }
  return { set(k, side) { const c = ctx.currentTime; out.gain.setTargetAtTime(k, c, 0.5); pan?.pan.setTargetAtTime(side, c, 0.3); },
    stop() { out.gain.setTargetAtTime(0, ctx.currentTime, 0.5); setTimeout(() => { for (const q of stop) try { q.stop(); } catch { /* it had stopped */ } out.disconnect(); pan?.disconnect(); }, 2600); } };
}

// ------------------------------------------------------------ all of them
export async function createDragons(o) {
  const { w, C, look = w.look, fx = w.fx, me, store = null, quiet = () => false, photo = () => false } = o, S = await shapes(look), U = look.U, B = bodies(S, look, w.scene), F = soft(U, U.skyLow, w.scene), D = B.line.image.data, low = look.tier === 'low';
  const plan = planner(C, giantWay(C), true), found = [], list = [], line = [], pool = new Map(), hue = GLOW.map(h => new THREE.Color(h)), PEARL = new THREE.Color('#ffe9b8'), frame = new THREE.Frustum(), PV = new THREE.Matrix4(), ball = new THREE.Sphere(), q = { x: 0, y: 0, z: 0 }, q2 = { x: 0, y: 0, z: 0 }, look_ = new THREE.Vector3();
  let T = 0, off = 0, was = 0, song = null, pick = 0; const api = { list, acts: found, ahead: 0, update, dispose, get now() { return T; }, plan }; const clock = () => (store?.now?.() ?? Date.now()) / 1000;
  T = clock();
  // the line of a body: from the head back along the way it came
  function lay(b, t) {
    const { act: a, body } = b, P = b.P, ds = body.long / (NP - 1); let v = a.v || 9, s = t; place(a, body, s, q); P[0] = q.x; P[1] = q.y; P[2] = q.z;
    for (let i = 1; i < NP; i++) { const j = i * 3, x = P[j - 3], y = P[j - 2], z = P[j - 1]; let h = ds / v; for (let k = 0; k < 2; k++) { place(a, body, s - h, q); const d = hypot(q.x - x, q.y - y, q.z - z); if (abs(d - ds) < ds * 0.01) break; h *= clamp(ds / max(d, 1e-4), 0.3, 3); } place(a, body, s - h, q); s -= h; v = ds / h; P[j] = q.x; P[j + 1] = q.y; P[j + 2] = q.z; }
    place(a, body, t + 0.9, q2); let fx_ = q2.x - P[0], fy = q2.y - P[1], fz = q2.z - P[2], l = hypot(fx_, fy, fz) || 1; b.F.set(fx_ / l, fy / l, fz / l);
  }
  function write(b, row) { // into the picture: places, and which way its back is (it leans into a turn)
    const P = b.P, ds2 = (b.body.long / (NP - 1)) ** 2, w0 = row * 2 * WIDE * 4, w1 = w0 + WIDE * 4;
    for (let i = 0; i < NP; i++) { const j = i * 3, k = clamp(i, 1, NP - 2) * 3, e = 42; let x = (P[k - 3] - 2 * P[k] + P[k + 3]) / ds2 * e, z = (P[k - 1] - 2 * P[k + 2] + P[k + 5]) / ds2 * e; const m = hypot(x, z); if (m > 0.8) { x *= 0.8 / m; z *= 0.8 / m; } const l = hypot(x, 1, z), n = i * 4; D[w0 + n] = P[j]; D[w0 + n + 1] = P[j + 1]; D[w0 + n + 2] = P[j + 2]; D[w1 + n] = x / l; D[w1 + n + 1] = 1 / l; D[w1 + n + 2] = z / l; }
    const n = NP * 4; D[w0 + n] = b.H.x; D[w0 + n + 1] = b.H.y; D[w0 + n + 2] = b.H.z; D[w1 + n] = D[w1] * 0.6; D[w1 + n + 1] = D[w1 + 1]; D[w1 + n + 2] = D[w1 + 2] * 0.6;
  }
  function update(dt, cam = w.camera) {
    const real = clock(); if (abs(real - T) > 3) T = real; else T += dt + clamp(real - T - dt, -dt * 0.2, dt * 0.2); // the clock of the server, without its little jumps
    const now = T + api.ahead, hush = !!quiet(), shot = !!photo(), e = cam.position, night = U.night.value; plan.early(now); acts(now * 1000, plan, found); cam.updateMatrixWorld(); frame.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); cam.getWorldDirection(look_); B.u.dot_.value = 2 * Math.tan(cam.fov * PI / 360) / (w.renderer.domElement.height || 1688);
    list.length = 0; F.clear(); let great = null, best = null, near = 0.97;
    for (const a of found) for (const body of a.bodies) {
      const key = a.key + body.i, t = now - a.t0; let b = pool.get(key); if (!b) pool.set(key, b = { key, act: a, body, P: new Float32Array(NP * 3), F: new THREE.Vector3(), H: new THREE.Vector3(0, 0, 1), show: a.lane === 'pass' && hush ? 0 : 1, eye: 0, look: 0, sang: false }); b.seen = now; lay(b, t); list.push(b);
      const P = b.P, m = (NP >> 1) * 3; b.d = 1e9; for (let i = 0; i < NP; i += 3) b.d = min(b.d, hypot(P[i * 3] - e.x, P[i * 3 + 1] - e.y, P[i * 3 + 2] - e.z)); ball.center.set(P[m], P[m + 1], P[m + 2]); ball.radius = body.long * 0.56 + 14; b.in = frame.intersectsSphere(ball); b.great = a.lane === 'pass';
      if (b.great) { great = b; const want = hush ? 0 : 1; if (want < b.show || b.d > 150) b.show = clamp(b.show + (want > b.show ? dt / 2 : -dt / 1.4)); } // it never appears out of nothing close by
      const dx = P[0] - e.x, dy = P[1] - e.y, dz = P[2] - e.z, dd = hypot(dx, dy, dz), c = (dx * look_.x + dy * look_.y + dz * look_.z) / dd; b.head = dd; if (shot && c > near && P[1] > SEA + 6 && dd < 420) { near = c; best = b; }
      // where it goes into the clouds and comes out: the clouds move with it
      for (let i = 1; i < NP; i++) { const j = i * 3, y0 = P[j - 2] - SEA - 5, y1 = P[j + 1] - SEA - 5; if ((y0 > 0) === (y1 > 0) || !b.in) continue; const k = y0 / (y0 - y1), x = mix(P[j - 3], P[j], k), z = mix(P[j - 1], P[j + 2], k), g = body.long / LONG * (i > NP * 0.8 ? 0.6 : 1); for (let n = 0; n < 3; n++) F.cloud(x + (n - 1) * g * 2.6 * cos(now * 0.1 + n), SEA + 1 + g * (n === 1 ? 1.4 : 0.3), z + (n - 1) * g * 2.2, g * (5.5 + n % 2 * 2), (a.seed + n * 0.37 + i * 0.01) % 1, 0.85 * smooth(min(i, NP - i), 0, 3)); }
      if (a.pearl && body.i === 0) { const h = heart(a, t), s = a.near ? 1.7 : 2.4, x = h[0] + sin(t * 0.53) * 5, y = h[1] + sin(t * 0.71 + 1) * 4, z = h[2] + cos(t * 0.47) * 5, k = 0.45 + 0.4 * night; if (y > SEA + 2) { F.light(x, y, z, s * 7, PEARL, k); F.light(x, y, z, s * 3, PEARL, 0.5); F.pearl(x, y, z, s, PEARL); } }
    }
    const ex = cam.matrixWorld.elements; for (const c of cranes(now * 1000, line)) { const v = c.dx * ex[0] + c.dz * ex[2]; F.crane(c.x, c.y, c.z, 4.6, sin(c.beat) * 0.85 + 0.15, (v < 0 ? -1 : 1) / max(0.4, abs(v)), c.show); }
    for (const [k, b] of pool) if (b.seen !== now) pool.delete(k);
    // the photo camera rests on one of them for a while: it turns its head and looks at you
    for (const b of list) { const on = b === best; b.look = clamp(b.look + (on ? dt : -dt * 0.8), 0, 9); const to = on && b.look > 1 ? 1 : b.great && b.d < 90 ? 0.35 : 0; b.eye += clamp(to - b.eye, -dt * 0.7, dt * 0.55); if (on && b.look > 1 && !b.met) { b.met = true; const tap = o.audio?.tap; if (tap) sing(tap, 0.4); }
      b.H.copy(b.F); const k = b.eye * b.eye * (3 - 2 * b.eye); if (k > 0.001) { const P = b.P, x = e.x - P[0], y = e.y - P[1], z = e.z - P[2], l = hypot(x, y, z), c = (x * b.F.x + y * b.F.y + z * b.F.z) / l, m = k * smooth(c, -0.99, -0.5) * 0.92 + 0; b.H.set(mix(b.F.x, x / l, m), mix(b.F.y, y / l, m), mix(b.F.z, z / l, m)).normalize(); }
      if (night > 0.3 && b.in && b.P[1] > SEA) for (let i = 0; i < 40; i += 9) F.light(b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2], b.body.long * (0.15 - i * 0.0016), hue[b.body.kind], 0.14 * night * b.show); }
    // who gets the fine body: the two that you see best
    const order = list.filter(b => (b.in || b.great && b.d < 90) && b.show > 0.01).sort((a, b) => (a.d - (a === best ? 400 : 0)) - (b.d - (b === best ? 400 : 0))), nn = { near: 0, far: 0 }; let row = 0, dark = false;
    for (const b of order) {
      if (row >= MOST) break; write(b, row); const k = !low && nn.near < (great && great.d < 150 ? 1 : 2) && (b.d < 190 || b === best) ? 'near' : 'far', g = B[k].geometry, i = nn[k]++ * 4, A = g.attributes.iA.array, I = g.attributes.iB.array; A[i] = row; A[i + 1] = b.body.long / LONG * (b.great ? 1.08 : 1.65); // far away they are a little stouter, or they become a thread
      A[i + 2] = b.body.kind; A[i + 3] = b.show; I[i] = 1; I[i + 1] = 1; I[i + 2] = now % 3600 + b.body.i * 7; I[i + 3] = b.act.lane === 'round' ? 1 : 0; if (k === 'near' && b.great && b.d < 90 && b.show > 0.6) dark = true; row++;
    }
    for (const k of ['near', 'far']) { const g = B[k].geometry; g.instanceCount = nn[k]; B[k].visible = nn[k] > 0; if (nn[k]) g.attributes.iA.needsUpdate = g.attributes.iB.needsUpdate = true; } B.near.castShadow = dark; if (row) B.line.needsUpdate = true; F.done();
    if (great) wind(great, dt, now); else if (song) { song.stop(); song = null; }
  }
  // under a great one: the grass bows, petals fly up, and you hear it
  function wind(b, dt, now) {
    const P = b.P, sun = U.sunDir.value; let bx = 0, bz = 0, bd = 1e9; for (let i = 0; i < NP * 0.7; i++) { const j = i * 3, h = max(0, P[j + 1] - me.y) / max(0.35, sun.y), x = P[j] - sun.x * h * 0.5, z = P[j + 2] - sun.z * h * 0.5, d = hypot(x - me.x, z - me.z); if (d < bd) { bd = d; bx = x; bz = z; } }
    if (b.show > 0.5 && bd < 26) { for (let k = 0; k < 2; k++) { const x = bx + sin(now * 2.1 + k * 3) * 3, z = bz + cos(now * 1.7 + k * 3) * 3, y = floorAt(C, x, z, me.y + 6); if (y > -50) look.press?.(x, y, z, 2.6 + k); } if ((pick -= dt) < 0) { pick = 0.28; const x = mix(bx, me.x, 0.5) + (Math.random() - 0.5) * 9, z = mix(bz, me.z, 0.5) + (Math.random() - 0.5) * 9, y = floorAt(C, x, z, me.y + 6); if (y > -50) fx?.burst?.('petals', x, y + 0.4, z, { n: 3 }); } }
    const tap = o.audio?.tap, loud = b.show * smooth(b.d, 185, 34) ** 1.6; if (tap && loud > 0.01) { song ||= voice(tap); const dx = P[0] - cam_.x, dz = P[2] - cam_.z, l = hypot(dx, dz) || 1; song.set(loud * 0.5, clamp((dx * -look_.z + dz * look_.x) / l * 0.6, -0.6, 0.6)); if (!b.sang && b.d < 105) { b.sang = true; sing(tap); } } else if (song && loud <= 0.01) { song.stop(); song = null; }
  }
  const cam_ = w.camera.position;
  function dispose() { song?.stop(); B.dispose(); F.dispose(); pool.clear(); list.length = 0; }
  return api;
}
