// ECHO ISLES: the wonders. Each one a surprise, none a duty.
//   giant    swims round the world once every day of the isles; you land on its back, walk there and ride along
//   sleeper  a hill that breathes; play its three notes on the bells and one eye opens
//   upfall   the water that flows up (nature.js draws it, a lift in C carries you); here only its thanks
//   star     falls at night, glows ten minutes
//   trail    paws of light that run ahead of you
//   choir    five stones: sing their tune after them and a gate of light opens
//   under    the forest that hangs upside down beneath the crags
// createWonders({ W, C, w, look, fx, audio, me, store }) -> { update(dt, t), near, ground(x, z, y), dispose() }
// The shapes come from assets/wonders.pack (art/sky/wonders.py). What you stand on is made of solids, like everything else.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { DAY, starAt, tuneOf, skyAt } from './rules/clock.js';
import { floorAt } from '../sim.js';
import { picture, once, sheet, squeeze } from '../fetch.js';

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), smooth = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const BIG = 28;    // how long the giant is, m
const ROUND = 240;        // points of its way
const EYE = { at: [1.02, 1.25, 6.95], turn: 0.55 }; // where the sleeper looks from, m
const UNDER = { roof: 12.4, trees: [[63.5, -79.5, 5, 0.4], [70, -79, 6.5, 2.1], [57.5, -77, 6, 4], [66, -72.5, 7, 5.2]], caps: [[60.8, -80.6, 1.5, 0], [66.8, -82, 1.2, 1], [67.4, -76, 1.6, 2], [60, -74.4, 1.3, 3]] }; // x z, how long (trees, m) or how large, turn

// ------------------------------------------------------------ the giant: where it is
// Its way is a closed line through w.pts, always just as fast. Where it would touch an isle it swims round it, and
// over the hidden isle it goes high enough: from its back you can let yourself drop there.
export function giantWay(C) {
  const w = (C.wonders || []).find(q => q.kind === 'giant'); if (!w) return null; if (w.way) return w.way;
  const P = w.pts, n = P.length, L = [[], [], []], q = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const lands = C.solids.filter(s => s.kind === 'land' && s.y > -30), GAP = 12;
  for (let i = 0; i < ROUND; i++) { const u = i / ROUND * n, k = Math.floor(u), t = u - k; for (let c = 0; c < 3; c++) L[c].push(q(P[(k + n - 1) % n][c], P[k][c], P[(k + 1) % n][c], P[(k + 2) % n][c], t)); }
  const [X, Y, Z] = L, soft = (A, m) => { for (; m > 0; m--) { let a = A[ROUND - 1], f = A[0]; for (let i = 0; i < ROUND; i++) { const b = A[i], c = i + 1 < ROUND ? A[i + 1] : f; A[i] = (a + 2 * b + c) / 4; a = b; } } };
  for (let round = 0; round < 14; round++) {
    for (let i = 0; i < ROUND; i++) for (const s of lands) {
      if (Math.hypot(X[i] - s.x, Z[i] - s.z) > 70) continue; const d = s.sd(X[i], Z[i]); if (d > 34) continue;
      if (s.area === 'moon') { Y[i] = Math.max(Y[i], s.y + 18.5 - Math.max(0, d - 12) * 0.36); continue; }
      if (d > GAP || Math.abs(Y[i] - s.y) > 17) continue; let a = s.sd(X[i] + 0.4, Z[i]) - s.sd(X[i] - 0.4, Z[i]), b = s.sd(X[i], Z[i] + 0.4) - s.sd(X[i], Z[i] - 0.4); const l = Math.hypot(a, b) || 1; a /= l; b /= l; X[i] += a * (GAP - d); Z[i] += b * (GAP - d);
    }
    soft(X, 2); soft(Z, 2); soft(Y, 2);
  }
  const far = [0]; for (let i = 0; i < ROUND; i++) { const j = (i + 1) % ROUND; far.push(far[i] + Math.hypot(X[j] - X[i], Y[j] - Y[i], Z[j] - Z[i])); } // the same steps everywhere
  const all = far[ROUND], E = [[], [], []]; for (let i = 0, k = 0; i < ROUND; i++) { const d = i / ROUND * all; while (far[k + 1] < d) k++; const t = (d - far[k]) / (far[k + 1] - far[k] || 1), j = (k + 1) % ROUND; L.forEach((A, c) => E[c].push(A[k] + (A[j] - A[k]) * t)); }
  const [x, y, z] = E, dq = (a, b, c, d, t) => 0.5 * (c - a + 2 * (2 * a - 5 * b + 4 * c - d) * t + 3 * (3 * b - a - 3 * c + d) * t * t), period = w.period || 1440;
  return (w.way = { length: all, period, at(t, o) {
    const u = (((t / period) % 1) + 1) % 1 * ROUND, i = Math.floor(u) % ROUND, f = u - Math.floor(u), a = (i + ROUND - 1) % ROUND, c = (i + 1) % ROUND, d = (i + 2) % ROUND;
    o.x = q(x[a], x[i], x[c], x[d], f); o.y = q(y[a], y[i], y[c], y[d], f) + Math.sin(t * 0.21) * 0.45; o.z = q(z[a], z[i], z[c], z[d], f); o.yaw = Math.atan2(dq(x[a], x[i], x[c], x[d], f), dq(z[a], z[i], z[c], z[d], f)); return o; } });
}

// ------------------------------------------------------------ the giant: what you stand on
// back: { size: [nx, nz], from_, to, top } the height of its back on a grid (in the pack). Adds an isle that moves (kind 'land') and its head
// to the course: C.movers knows them, and C.near answers with them wherever the giant is.
const EDGE = { x: 0.262, z: 0.318, mid: -0.035 }; // the oval of its shell
export function solids(C, back) {
  const way = giantWay(C); if (!way || !back) return null; if (C.giant) return C.giant;
  const [nx, nz] = back.size, T = Float32Array.from(back.top, v => v / 2000 * BIG), ax = (nx - 1) / (back.to[0] - back.from_[0]) / BIG, az = (nz - 1) / (back.to[1] - back.from_[1]) / BIG, o = { x: 0, y: 0, z: 0, yaw: 0 }, blank = {}; for (const k in C.solids[0]) blank[k] = undefined;
  const make = (id, q) => { const s = Object.assign({ ...blank }, { id: 90000 + id, look: 'grass', surf: 'normal', yaw: 0, cyaw: 0, pyaw: 0, x: 0, y: 0, z: 0, cx: 0, cy: 0, cz: 0, px: 0, py: 0, pz: 0, gone: false, show: 1, ragged: 0, zone: 0, giant: true, c: 1, n: 0 }, q); return s; };
  const high = (lx, lz) => { const u = clamp((lx / BIG - back.from_[0]) * BIG * ax, 0, nx - 1.001), v = clamp((lz / BIG - back.from_[1]) * BIG * az, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * nx + i; return (T[k] * (1 - f) + T[k + 1] * f) * (1 - g) + (T[k + nx] * (1 - f) + T[k + nx + 1] * f) * g; };
  const body = make(0, { kind: 'land', h: 7, hx: BIG * 0.36, hz: BIG * 0.36,
    sd(x, z) { const dx = x - body.cx, dz = z - body.cz, lx = (dx * body.c - dz * body.n) / (EDGE.x * BIG), lz = ((dx * body.n + dz * body.c) / BIG - EDGE.mid) / EDGE.z; return (Math.hypot(lx, lz) - 1) * EDGE.x * BIG; },
    top(x, z) { const dx = x - body.cx, dz = z - body.cz; return body.cy + high(dx * body.c - dz * body.n, dx * body.n + dz * body.c); },
    move(t, r) { way.at(t, o); r.x = o.x; r.y = o.y; r.z = o.z; body.cyaw = o.yaw; body.c = Math.cos(o.yaw); body.n = Math.sin(o.yaw); body.x0 = o.x - 11; body.x1 = o.x + 11; body.z0 = o.z - 11; body.z1 = o.z + 11; body.y = o.y; } });
  const bit = (id, lz, y, r) => { const s = make(id, { kind: 'cyl', r, h: 4, look: 'rock_a', move(t, q) { way.at(t, o); q.x = o.x + Math.sin(o.yaw) * lz * BIG; q.z = o.z + Math.cos(o.yaw) * lz * BIG; q.y = o.y + y * BIG; s.cyaw = o.yaw; } }); return s; };
  const list = [body, bit(1, 0.345, -0.072, 1.9), bit(2, 0.42, -0.062, 2.3)]; for (const s of list) for (let k = 0; k < 2; k++) { const r = { x: 0, y: 0, z: 0 }; s.move(0, r); s.px = s.cx = r.x; s.py = s.cy = r.y; s.pz = s.cz = r.z; s.pyaw = s.cyaw; }
  // The grid of the course is made for what stays where it is. So the way in is wrapped: near the giant its solids come with the answer.
  // Somebody else may wrap C.near too (nav.js does): keep() looks now and then whether we are still in the chain.
  let asked = false; const wrap = under => { const both = new Map(); return (x, z) => { asked = true; const l = under(x, z), dx = x - body.cx, dz = z - body.cz; if (dx > 16 || dx < -16 || dz > 16 || dz < -16) return l; let m = both.get(l); if (!m || m.length !== l.length + list.length) both.set(l, m = [...l, ...list]); return m; }; };
  const keep = () => { asked = false; C.near(5000, 5000); if (!asked) C.near = wrap(C.near); };
  keep(); C.movers.push(...list); return (C.giant = { body, list, way, keep, on: s => !!s && s.giant === true });
}
// a thing that never moves, in the lists of the grid that are there already
function stay(C, x, y, z, r, h) {
  const s = {}; for (const k in C.solids[0]) s[k] = undefined; Object.assign(s, { id: 91000 + C.solids.length, kind: 'cyl', look: 'none', surf: 'normal', x, y, z, r, h, yaw: 0, cx: x, cy: y, cz: z, px: x, py: y, pz: z, cyaw: 0, pyaw: 0, gone: false, ragged: 0 }); const none = C.near(5000, 5000);
  for (let i = Math.floor((x - r - 2) / 6); i <= Math.floor((x + r + 2) / 6); i++) for (let j = Math.floor((z - r - 2) / 6); j <= Math.floor((z + r + 2) / 6); j++) { const l = C.near(i * 6 + 3, j * 6 + 3); if (l !== none && !l.includes(s)) l.push(s); } return s;
}

// ------------------------------------------------------------ a tune that is sung to you and that you walk after it
// pads: [{ x, y, z }] in the order of the notes 0..4. ring(i, k): it sounds and lights up. done(tune). Step on them: no button, no hurry, a wrong one only begins again.
// The shell you walk up is built of thin slices, and thin things do not stop the lens: beside it you stood behind the shell and did not see yourself. Together they are one hill.
export function oneHill(C, q) { for (const s of C.solids) if (s.kind === 'cyl' && s.look === 'none' && s.x === q.x && s.z === q.z) s.lens = true; }
export function createTune({ pads, touch, tune, ring, done, wrong }) {
  const HOLD = 0.17; // so long on one spot, s: who only runs across a pad does not play it, and a jump onto it plays it once
  let mode = 'rest', t = 0, i = 0, on = -1, stay = 0, air = 0, rung = false, miss = 0, T = null; const got = [];
  return {
    get mode() { return mode; }, get next() { return mode === 'ear' && miss > 1 && T ? T[got.length] : -1; }, get got() { return got.length; },
    sing() { T = tune(); mode = 'sing'; t = 0.35; i = 0; got.length = 0; }, rest() { mode = 'rest'; got.length = 0; },
    update(dt, me) {
      let at = -1, best = touch; for (let k = 0; k < pads.length; k++) { const p = pads[k], d = Math.hypot(me.x - p.x, me.z - p.z); if (d < best && Math.abs(me.y - p.y) < 2.2) { at = k; best = d; } }
      if (mode === 'sing' && (t -= dt) < 0) { if (i < T.length) { ring(T[i++], 1); t = 0.62; } else mode = 'ear'; }
      if (!me.ground) { air += dt; stay = 0; if (air > 0.15) rung = false; return; } air = 0; if (at !== on) { on = at; stay = 0; rung = false; } if (at < 0 || rung || (stay += dt) < HOLD) return; rung = true; if (mode !== 'ear') return;
      ring(at, 1); if (at === T[got.length]) { got.push(at); if (got.length === T.length) { mode = 'rest'; miss = 0; done(got.slice()); } } else { miss++; got.length = 0; wrong?.(at); mode = 'sing'; i = 0; t = 1.3; }
    },
  };
}

// ------------------------------------------------------------ the shapes
async function shapes(look) {
  const [g, map] = await Promise.all([import('../look.js').then(m => m.loadPack('wonders')), (async () => { const s = sheet(new URL('../assets/wonders.webp', import.meta.url).href, look.tier, look.lean), t = new THREE.Texture(squeeze(await picture(s.url), s.most)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; once(t).needsUpdate = true; return t; })()]);
  let back = null; const out = {}; g.scene.traverse(o => { if (o.userData?.back) back = o.userData.back; });
  g.scene.traverse(o => { if (!o.isMesh) return; const s = o.geometry, n = new THREE.BufferGeometry(), p = s.attributes.position, P = new Float32Array(p.count * 3), c = s.attributes.color, u = s.attributes.uv, far = /_far$/.test(o.name), big = o.name.startsWith('giant'), k = (big || o.name === 'garden' ? BIG : o.name.startsWith('sleeper') ? 10 : 1) / 8192;
    for (let i = 0; i < p.count; i++) { P[i * 3] = p.getX(i) * k; P[i * 3 + 1] = p.getY(i) * k; P[i * 3 + 2] = p.getZ(i) * k; } n.setAttribute('position', new THREE.BufferAttribute(P, 3)); n.setAttribute('normal', s.attributes.normal); n.setIndex(s.index);
    if (big) { const M = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { if (far) { M[i * 4] = u.getX(i); M[i * 4 + 1] = u.getY(i); } else { M[i * 4] = c.getX(i); M[i * 4 + 1] = c.getY(i); M[i * 4 + 2] = c.getZ(i); M[i * 4 + 3] = c.getW(i); } } n.setAttribute('aM', new THREE.BufferAttribute(M, 4)); }
    if (!big && u && o.name === 'sleeper' || o.name === 'giant') n.setAttribute('uv', u);
    if (c && o.name !== 'giant') { const C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) for (let q = 0; q < 3; q++) C[i * 3 + q] = Math.pow(c.getComponent(i, q), 2.2); n.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
    n.computeBoundingSphere(); if (big) n.boundingSphere.radius *= 1.15; n.name = o.name; out[o.name] = n; });
  return { g: out, map, back };
}
// It swims with its whole body: fins row, wings fold, the head looks round, the tail follows. aM says how much of each a point does.
const SWIM = `{ float t = skTime, x = abs(position.x) / ${BIG}.0, s = position.x < 0.0 ? -1.0 : 1.0, a = t * 0.80 - x * 4.6 + position.z * 0.05, b = t * 0.52 - length(position.xy) * 0.09;
  transformed.y += aM.x * 3.4 * sin(a); transformed.z += aM.x * 1.5 * cos(a); transformed.x += s * aM.y * (1.9 * sin(b) + 0.5); transformed.y -= aM.y * 0.9 * sin(b + 0.5); transformed.z += aM.y * 0.8 * cos(b);
  transformed.x += aM.z * 0.35 * sin(t * 0.23) + aM.w * 1.7 * sin(t * 0.45 - position.z * 0.16); transformed.y += aM.w * 0.9 * sin(t * 0.38); }`;
const swims = m0 => { const m = m0.clone(), first = m0.onBeforeCompile, key = m0.customProgramCacheKey; m.onBeforeCompile = function (s, r) { first.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${SWIM}`); }; m.customProgramCacheKey = () => key.call(m) + '|swim'; return m; };

// the water that falls from its back, and the clouds it takes along: one mesh, one stroke
function veils(U) {
  const P = [], Q = [], I = [], quad = (n, m, f) => { const o = P.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) f(i / n, j / m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } };
  for (const [s, z, y, w, h] of [[1, -3.4, -3.9, 2.6, 17], [-1, -5.2, -3.7, 2, 14], [1, -6.4, -4.4, 1.1, 9]]) quad(4, 9, (u, v) => { const out = Math.sqrt(v) * 1.5; P.push(s * (7.0 + out + (v > 0 ? 0 : -1.2)), y - v * h + (v > 0 ? 0 : 0.7), z + (u - 0.5) * w * (1 + v * 0.5)); Q.push(u, v * h, h, 0); });
  for (const [x, y, z, r] of [[8.6, -19, -3.4, 5], [-8.6, -16, -5.2, 4.4], [5, -9.4, 5, 5], [-6, -9.6, 1, 6], [2, -10.5, -8, 6.5], [-3, -9.2, 10, 4.5], [7, -7, -10, 4], [-9, -8, 7, 4]]) quad(1, 1, (u, v) => { P.push(x, y, z); Q.push(u * 2 - 1, v * 2 - 1, r, 1 + Math.abs(x) * 0.01); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += 6;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: U.time, fog: U.fogCol, lit: U.sunCol, night: U.night, fn: U.fogNear, ff: U.fogFar },
    vertexShader: 'attribute vec4 aQ; uniform float t; varying vec4 q; varying float d; void main() { q = aQ; vec3 p = position; if (aQ.w < 0.5) { p.x += sin(t * 0.8 + aQ.y * 0.35 + aQ.x * 2.0) * 0.10 * aQ.y * 0.3; p.z -= aQ.y * aQ.y * 0.006; } vec4 m = modelViewMatrix * vec4(p, 1.0); if (aQ.w > 0.5) { m.xy += aQ.xy * aQ.z * (1.0 + 0.08 * sin(t * 0.4 + position.x)); } d = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `uniform float t, night, fn, ff; uniform vec3 fog, lit; varying vec4 q; varying float d; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { float a; vec3 c; if (q.w < 0.5) { float s = n(vec2(q.x * 9.0, q.y * 0.5 - t * 2.6)), r = n(vec2(q.x * 21.0 + 4.0, q.y * 0.9 - t * 4.2)), e = 1.0 - abs(q.x * 2.0 - 1.0), k = q.y / q.z; a = smoothstep(0.0, 0.35, e + (s - 0.5) * 0.4) * mix(0.55, 1.0, s) * (1.0 - smoothstep(0.35, 1.0, k + (r - 0.5) * 0.3)); c = mix(vec3(0.56, 0.80, 0.88), vec3(1.0), smoothstep(0.35, 0.75, s * 0.6 + r * 0.5)); }
        else { float r = length(q.xy); a = smoothstep(1.0, 0.1, r + (n(q.xy * 2.2 + q.w * 90.0 + t * 0.12) - 0.5) * 0.7) * 0.34 * smoothstep(3.0, 9.0, d); c = vec3(0.96, 0.98, 1.0); }
        if (a < 0.01) discard; c *= mix(1.0, 0.42, night); float g = smoothstep(fn, ff, d) * 0.7; gl_FragColor = vec4(mix(c, fog, g), a);\n#include <colorspace_fragment>\n}` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 4; o.name = 'giant:veils'; return o;
}

// Everything that only shines, of all wonders, in one stroke. kind 0 a soft ball, 1 a paw on the ground, 2 a column, 3 a ring that stands, 4 a round on the ground
const MOST = 72;
function shine(U) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const at = new Float32Array(MOST * 4), col = new Float32Array(MOST * 4), more = new Float32Array(MOST * 2), A = [['iP', at, 4], ['iC', col, 4], ['iK', more, 2]].map(([k, a, n]) => { const b = new THREE.InstancedBufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; });
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: U.time, fn: U.fogNear, ff: U.fogFar },
    vertexShader: `attribute vec4 iP, iC; attribute vec2 iK; uniform float fn, ff; varying vec2 q; varying vec4 c; varying float k; void main() { q = position.xy; k = iK.x; c = iC; float s = sin(iK.y), o = cos(iK.y); vec4 m;
      if (k < 0.5) { m = viewMatrix * vec4(iP.xyz, 1.0); m.xy += q * iP.w; m.z += min(iP.w * 0.5, 0.6); } else if (k > 1.5 && k < 2.5) { vec3 b = iP.xyz; b.y += (q.y * 0.5 + 0.5) * iP.w * 9.0; m = viewMatrix * vec4(b, 1.0); m.x += q.x * iP.w; } else if (k > 2.5 && k < 3.5) m = viewMatrix * vec4(iP.xyz + vec3(o * q.x, q.y, -s * q.x) * iP.w, 1.0); else m = viewMatrix * vec4(iP.xyz + vec3(o * q.x + s * q.y, 0.0, -s * q.x + o * q.y) * iP.w, 1.0);
      c.a *= (1.0 - 0.75 * smoothstep(fn, ff, -m.z)) * smoothstep(0.5, 2.0, -m.z); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float t; varying vec2 q; varying vec4 c; varying float k; float dot_(vec2 p, vec2 a, float r) { return smoothstep(r, r * 0.55, length(p - a)); }
      void main() { float a, r = length(q); if (k < 0.5) a = pow(max(0.0, 1.0 - r), 2.2) * 0.7 + pow(max(0.0, 1.0 - r * 3.0), 2.0) * 0.6; else if (k < 1.5) { vec2 p = q * vec2(1.0, 1.0); a = max(smoothstep(1.0, 0.7, length((p - vec2(0.0, -0.28)) * vec2(2.1, 2.5))), max(max(dot_(p, vec2(-0.44, 0.10), 0.20), dot_(p, vec2(0.44, 0.10), 0.20)), max(dot_(p, vec2(-0.17, 0.42), 0.22), dot_(p, vec2(0.17, 0.42), 0.22)))) + 0.22 * pow(max(0.0, 1.0 - r), 1.5); }
        else if (k < 2.5) { float v = q.y * 0.5 + 0.5; a = pow(max(0.0, 1.0 - abs(q.x)), 2.4) * pow(1.0 - v, 1.7) * smoothstep(0.0, 0.03, v) * 0.6; } else { float e = abs(r - 0.80), w = 0.85 + 0.15 * sin(atan(q.y, q.x) * 9.0 + t * 1.6); a = (smoothstep(0.055, 0.0, e) + 0.55 * smoothstep(0.20, 0.0, e)) * w; if (k < 3.5) a += 0.16 * smoothstep(0.8, 0.2, r) * (0.7 + 0.3 * sin(q.y * 14.0 - t * 2.0 + sin(q.x * 8.0))); }
        gl_FragColor = vec4(pow(c.rgb, vec3(0.4545)) * a * c.a, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.name = 'wonders:shine'; let n = 0;
  return { mesh: o, clear() { n = 0; }, put(kind, x, y, z, s, c, a, yaw = 0) { if (n >= MOST || a < 0.01) return; let i = n * 4; at[i] = x; at[i + 1] = y; at[i + 2] = z; at[i + 3] = s; col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; col[i + 3] = a; i = n * 2; more[i] = kind; more[i + 1] = yaw; n++; }, done() { g.instanceCount = n; o.visible = n > 0; if (n) for (const b of A) b.needsUpdate = true; } };
}

// ------------------------------------------------------------ all of them
export async function createWonders({ W, C, w, look = w.look, fx = w.fx, audio, me: at, p = at, store }) {
  const me = { x: at.x, y: at.y, z: at.z, ground: p.ground }; // you, as the wonders see you
  const S = await shapes(look), G = new THREE.Group(), U = look.U, own = [], by = Object.fromEntries((C.wonders || []).map(q => [q.kind, q])), quiet = { play() {} }, sound = () => audio || quiet; G.name = 'wonders'; w.scene.add(G);
  const low = look.tier === 'low', mat = o => look.toon(o), mesh = (g, m, shadow = false) => { const o = new THREE.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; return o; }, white = new THREE.Color('#fff2cf'), warm = new THREE.Color('#ffd27a'), mint = new THREE.Color('#9ff5df'), blue = new THREE.Color('#a9c8ff'), NOTE = ['#8fb8ff', '#86ecd6', '#b9f08a', '#ffd879', '#ff9fb6'].map(c => new THREE.Color(c));
  const lights = shine(U); G.add(lights.mesh); let T = 0, clock = 0, near = null; const N = { id: '', kind: '', x: 0, z: 0, d: 0, use: null, label: '', icon: '' };
  const offer = (q, x, z, d, use, label = '', icon = '') => { if (near && near.d <= d) return; N.id = q.id; N.kind = q.kind; N.d = d; N.x = x; N.z = z; N.use = use; N.label = label; N.icon = icon; near = N; };
  let star = null, phase = '', tick = 0; // the sky is asked twice a second
  const now = () => store?.now?.() ?? clock * 1000, today = () => Math.floor(now() / DAY), had = {}, late = {}, been = id => had[id] === today() || store?.state?.wonders?.[id] === today();
  // thanks: something for home the first time, later a crystal. It never asks twice on one day, and it never complains.
  function thank(q, x, y, z, tune) {
    if (had[q.id] === today() || late[q.id] > T || store?.state && store.state.started === false) return; had[q.id] = today(); fx?.burst?.('stars', x, y, z, { n: 14, scale: 1.4 }); fx?.burst?.('petals', x, y + 1, z, { n: 18 }); if (store?.state?.wonders?.[q.id] === today()) return;
    sound().play('crystal_yes'); Promise.resolve(store?.do?.('wonder', tune ? { id: q.id, tune } : { id: q.id })).catch(() => { had[q.id] = null; late[q.id] = T + 40; }); // no signal: later again
  }
  const parts = [], part = (kind, make) => { const q = by[kind]; if (!q) return; try { const p = make(q); p.kind = kind; parts.push(p); } catch (e) { console.warn('sky: without ' + kind, e); } };
  const flat = Math.hypot, to = (x, z) => flat(me.x - x, me.z - z);

  part('giant', q => {
    const K = solids(C, S.back), o = new THREE.Group(), pose = { x: 0, y: 0, z: 0, yaw: 0 }, body = mesh(S.g.giant, swims(mat({ kind: 'stone', map: S.map, gloss: 0.5 }))), garden = mesh(S.g.garden, mat({ vertexColors: true })), far = mesh(S.g.giant_far, swims(mat({ kind: 'plain', vertexColors: true }))), water = veils(U); far.receiveShadow = false; o.add(body, garden, far, water); G.add(o); let song = 4, rode = 0, was = null; own.push(water.geometry, water.material, body.material, far.material);
    return { get K() { return K; }, update(dt, t) {
      K.keep(); K.way.at(t, pose); o.position.set(pose.x, pose.y, pose.z); o.rotation.y = pose.yaw; const cam = w.camera.position, d = flat(cam.x - pose.x, cam.z - pose.z), close = d < (low ? 60 : 85), mine = to(pose.x, pose.z); body.visible = garden.visible = close; far.visible = !close; water.visible = d < 190; body.castShadow = garden.castShadow = mine < 26 && !low;
      if ((song -= dt) < 0) { song = 17 + (T * 7 % 9); if (mine < 110) sound().play('call', { species: 'inkra', stage: 1, pitch: 0.42, vol: 1.3, dist: mine * 0.16 }); }
      if (K.on(me.ground)) { rode += dt; if (was !== q && rode > 0.6) { was = q; if (!been(q.id)) thank(q, me.x, me.y + 1.6, me.z); } } else if (me.ground) { rode = 0; was = null; }
    } };
  });

  // the bells before the sleeping hill and the singing stones: the same game with another shape
  const singers = (q, g, pads, touch, { size, done, high }) => {
    const m = new THREE.InstancedMesh(g, mat({ vertexColors: true, glow: 0.05, side: THREE.DoubleSide }), pads.length), M = new THREE.Matrix4(), E = new THREE.Euler(), R = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), lit = pads.map(() => 0); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; G.add(m); own.push(m);
    const ring = (i, k) => { lit[i] = 1; const d = to(pads[i].x, pads[i].z); if (d < 30) sound().play('note', { n: i, on: q.kind === 'choir' ? 'fl' : 'bl', vol: 1 / (1 + d * 0.06) }); fx?.burst?.('glow', pads[i].x, pads[i].y + high, pads[i].z, { scale: 0.8 }); };
    const tune = createTune({ pads, touch, ring, tune: () => tuneOf(q.kind, q.id, now()), done, wrong: () => fx?.burst?.('puff', me.x, me.y + 0.4, me.z, { n: 5 }) }); let shown = false, heard = 0;
    return { tune, lit, update(dt, ear) { const d = to(q.x, q.z), on = d < 75; m.visible = on; if (!on) { if (tune.mode !== 'rest') tune.rest(); return; } tune.update(dt, me); if (tune.mode !== 'rest' && d > ear + 8) tune.rest(); heard -= dt; if (ear && d < ear && tune.mode === 'rest' && heard < 0 && !been(q.id)) { heard = 45; tune.sing(); }
      let moved = !shown; const next = tune.next; for (let i = 0; i < pads.length; i++) { if (lit[i] > 0) { lit[i] = Math.max(0, lit[i] - dt * 1.3); moved = true; } } if (moved) { shown = true; for (let i = 0; i < pads.length; i++) { const p = pads[i], k = lit[i], s = size(i) * (1 + 0.10 * k); E.set(Math.sin(T * 14) * 0.05 * k, p.yaw, Math.cos(T * 12) * 0.05 * k); M.compose(P.set(p.x, p.y, p.z), R.setFromEuler(E), V.set(s, s * (1 + 0.06 * k), s)); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; }
      for (let i = 0; i < pads.length; i++) { const p = pads[i], idle = tune.mode === 'ear' ? 0.34 + 0.08 * Math.sin(T * 2 + i) : 0.12, k = Math.max(lit[i], i === next ? 0.55 + 0.45 * Math.sin(T * 5) : 0); lights.put(0, p.x, p.y + high * size(i), p.z, 0.5 + 0.8 * k, NOTE[i], 0.25 + 0.75 * k); lights.put(4, p.x, p.y + 0.06, p.z, touch * (0.9 + 0.25 * k), NOTE[i], idle + 0.7 * k); }
    } };
  };

  part('sleeper', q => { oneHill(C, q);
    const o = new THREE.Group(), body = mesh(S.g.sleeper, mat({ kind: 'stone', map: S.map, gloss: 0.3 }), true), far = mesh(S.g.sleeper_far, mat({ kind: 'plain', vertexColors: true })), eg = new THREE.SphereGeometry(1, 14, 10), lid = new THREE.MeshBasicMaterial({ color: '#ffb64a' }), dark = new THREE.MeshBasicMaterial({ color: '#2a1a10' }), eye = new THREE.Group(), s = Math.sin(q.yaw), c = Math.cos(q.yaw), spot = (x, z) => ({ x: q.x + x * c + z * s, z: q.z - x * s + z * c }); own.push(eg, lid, dark);
    const ball = new THREE.Mesh(eg, lid), pupil = new THREE.Mesh(eg, dark); ball.scale.set(0.15, 0.2, 0.3); pupil.scale.set(0.05, 0.13, 0.12); pupil.position.set(0.115, 0, 0.1); eye.add(ball, pupil); eye.position.set(...EYE.at); eye.rotation.y = EYE.turn; o.add(body, far, eye); o.position.set(q.x, q.y, q.z); o.rotation.y = q.yaw; G.add(o); const h = spot(0, 7), pads = [0, 1, 2, 3, 4].map(i => { const a = (i - 2) * 0.42, p = spot(Math.sin(a) * 4.3, 6.6 + Math.cos(a) * 4.3); return { ...p, y: floorAt(C, p.x, p.z, q.y + 2), yaw: q.yaw + a }; }); stay(C, h.x, q.y + 1.7, h.z, 1.05, 1.9); let open = 0, wake = 0;
    const bells = singers(q, S.g.bell, pads, 0.75, { size: () => 1.25, high: 0.75, done(l) { wake = 16; sound().play('call', { species: 'mosso', stage: 1, pitch: 0.55, vol: 1 }); thank(q, h.x, q.y + 2.6, h.z, l); } });
    return { bells, wake() { wake = 16; }, update(dt) { const d = to(q.x, q.z), cam = w.camera.position, k = flat(cam.x - q.x, cam.z - q.z) < 48; body.visible = k; far.visible = !k; wake = Math.max(0, wake - dt); open += ((wake > 0 ? 1 : 0) - open) * Math.min(1, dt * (wake > 0 ? 1.6 : 0.9)); eye.visible = k && open > 0.02; const blink = wake > 0 && T % 3.7 < 0.14 ? 0.15 : 1; eye.scale.set(1, Math.max(0.02, open * blink), 1);
      const b = Math.sin(T * 0.85); o.scale.set(1 + b * 0.004, 1 + b * (0.014 + open * 0.008), 1 + b * 0.004); if (open > 0.05) lights.put(0, h.x + s * 0.7 + c * 0.7, q.y + EYE.at[1], h.z + c * 0.7 - s * 0.7, 1.1, warm, open * 0.7); bells.update(dt, 13); const e = flat(me.x - h.x - s * 2, me.z - h.z - c * 2); if (e < 3.6 && bells.tune.mode === 'rest' && wake <= 0 && !been(q.id)) offer(q, h.x, h.z, e * 0.5, () => bells.tune.sing()); if (d > 60) wake = 0; } };
  });

  part('choir', q => {
    const pads = q.stones.map(([x, y, z, yaw]) => ({ x, y: Math.max(y, floorAt(C, x, z, y + 1.5)), z, yaw })), high = i => 1.28 - i * 0.13; for (const [i, p] of pads.entries()) stay(C, p.x, p.y + 1.7 * high(i), p.z, 0.44 * high(i), 1.8 * high(i)); let gate = 0; // the lowest note is the tallest stone
    const stones = singers(q, S.g.singstone, pads, 1.35, { size: high, high: 0.72, done(l) { gate = 40; sound().play('friend'); thank(q, q.x, q.y + 1.8, q.z, l); } }), yaw = pads[2].yaw;
    return { stones, open() { gate = 40; }, update(dt) { gate = Math.max(0, gate - dt); stones.update(dt, 9); const e = to(q.x, q.z); if (e < 3 && stones.tune.mode === 'rest' && !been(q.id)) offer(q, pads[2].x, pads[2].z, e * 0.6, () => stones.tune.sing()); if (gate > 0) { const k = smooth(40 - gate, 0, 1.6) * smooth(gate, 0, 2); lights.put(3, q.x, q.y + 1.9 * k, q.z, 2.3 * k, mint, k, yaw); lights.put(0, q.x, q.y + 1.8, q.z, 4.4, mint, 0.4 * k); lights.put(4, q.x, q.y + 0.07, q.z, 2.6 * k, white, 0.5 * k); if (e < 1.1 && me.ground && gate < 38) { gate = Math.min(gate, 2); fx?.burst?.('ring', q.x, q.y + 0.2, q.z, { scale: 2 }); fx?.burst?.('fireflies', q.x, q.y + 1.4, q.z, { n: 16 }); sound().play('crystal_turn', { n: 4 }); } } } };
  });

  part('upfall', q => { let up = 0; return { update(dt) { const d = to(q.x, q.z); if (d > 30) { up = 0; return; } if (d < q.r + 2.2 && me.y > (q.y1 ?? q.y + 20) - 4 && !me.ground) up += dt; else if (me.ground) up = 0; if (up > 0.25 && !been(q.id)) { up = 0; thank(q, me.x, me.y + 1, me.z); } } }; });

  part('star', q => { // it falls in six seconds, from very high; everybody sees it, and a thin light tells for a while where it lies
    const o = mesh(S.g.star, mat({ vertexColors: true, glow: 1.1 })); o.scale.setScalar(1.5); o.visible = false; G.add(o); let took = -1, up = 0, x = 0, y = 0, z = 0, told = -1; const FALL = 6000;
    return { update(dt) {
      const s = star, p = q.pts[Math.min(q.pts.length - 1, Math.floor(s.pick * q.pts.length))], past = store?.state?.wonders?.[q.id], gone = took === s.day || past != null && (past + 1) * DAY > s.from && past * DAY < s.until; if (up > 0) { up += dt; lights.put(0, x, y + up * up * 3, z, 1.6, warm, 1 - up / 2.4); o.position.set(x, y + up * up * 3, z); o.rotation.y += dt * 9; o.visible = up < 2.4; if (up > 2.4) up = 0; return; }
      if (!s.on || gone) { o.visible = false; return; } const ms = now() - s.from; x = p[0]; z = p[2]; const ground = p[1] + 1.1; o.visible = true;
      if (ms < FALL) { const k = 1 - ms / FALL, e = k * k * 0.35 + k * 0.65; x += e * 70; y = ground + e * 120; z -= e * 90; for (let i = 0; i < 12; i++) lights.put(0, x + i * 1.5, y + i * 2.5, z - i * 1.9, 5 - i * 0.35, i < 2 ? white : warm, 0.9 - i * 0.07); o.position.set(x, y, z); o.rotation.z += dt * 5; if (told !== s.day) { told = s.day; sound().play('crystal_fly'); } return; }
      if (told === s.day && ms < FALL + 400) { told = -2 - s.day; fx?.burst?.('stars', x, ground, z, { n: 24, scale: 2 }); fx?.burst?.('ring', x, ground - 0.9, z, { scale: 3 }); sound().play('gong', { dist: to(x, z) * 0.2 }); }
      y = ground + Math.sin(T * 1.3) * 0.12; o.position.set(x, y, z); o.rotation.set(0, T * 0.7, Math.sin(T * 0.9) * 0.1); const left = smooth(s.until - now(), 0, 20000); lights.put(0, x, y, z, 1.9 + 0.15 * Math.sin(T * 2.1), warm, 0.8 * left); lights.put(4, x, y - 1.02, z, 1.6, warm, 0.5 * left); lights.put(2, x, y, z, 2.4, warm, 0.5 * left);
      const d = to(x, z); if (d < 2.6 && Math.abs(me.y - y) < 3) offer(q, x, z, d, () => { took = s.day; up = 0.01; thank(q, x, y, z); });
    } };
  });

  part('trail', q => { // the way of this day; the paws run ahead of you and wait when you wait
    const STEP = 1.35, ways = q.routes.map(r => { const l = []; let left = 0; for (let i = 0; i + 1 < r.length; i++) { const [ax, ay, az] = r[i], [bx, by, bz] = r[i + 1], d = flat(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az); for (; left < d; left += STEP) { const k = left / d, side = (l.length % 2 ? 1 : -1) * 0.24, x = ax + (bx - ax) * k + Math.cos(yaw) * side, z = az + (bz - az) * k - Math.sin(yaw) * side, g = floorAt(C, x, z, ay + (by - ay) * k + 2.5); l.push({ x, z, y: g > -100 ? g + 0.05 : null, yaw }); } left -= d; } return l.filter(p => p.y !== null); }); let way = null, day = -1, at = 0, idle = 0;
    return { ways, update(dt) {
      const d0 = today(); if (d0 !== day) { day = d0; way = ways[d0 % ways.length]; at = 0; } if (been(q.id) || !way?.length || phase === 'noon') return; const L = way.length; let best = -1; for (let i = at; i < Math.min(L, at + 9); i++) if (to(way[i].x, way[i].z) < 2.4) best = i; if (best >= at) { if (best > at || !at) sound().play('note', { n: best % 5, on: 'pp', vol: 0.4 }); at = Math.max(at, best); idle = 0; } else if ((idle += dt) > 50 && to(way[at].x, way[at].z) > 26) at = 0;
      if (at >= L - 2) { const e = way[L - 1]; fx?.burst?.('fireflies', e.x, e.y + 1, e.z, { n: 20 }); thank(q, e.x, e.y + 1.2, e.z); at = 0; return; } if (to(way[at].x, way[at].z) > 70) return;
      for (let i = Math.max(0, at - 3); i < Math.min(L, at + 11); i++) { const p = way[i], k = i < at ? 0.35 - (at - i) * 0.1 : 0.45 + 0.55 * Math.max(0, Math.sin(T * 3.2 - (i - at) * 0.55)); lights.put(1, p.x, p.y, p.z, 0.36, blue, k * (i > at + 7 ? (at + 11 - i) / 4 : 1), p.yaw); } const h = way[Math.min(L - 1, at + 8)]; lights.put(0, h.x, h.y + 0.6 + 0.2 * Math.sin(T * 2.3), h.z, 0.9, blue, 0.7);
    } };
  });

  part('under', q => { // old trees that grow down from the rock, with glowing mushrooms between them
    const l = w.pieces?.has?.('elder_b') ? w.pieces.parts('elder_b') : [], sh = w.pieces?.has?.('shroom_m') ? w.pieces.parts('shroom_m') : [], M = new THREE.Matrix4(), E = new THREE.Euler(), R = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), all = [], roof = UNDER.roof, hang = (ps, list) => { for (const p of ps) { const m = new THREE.InstancedMesh(p.geometry, p.material, list.length); list.forEach(([x, z, s, a, up = 0], i) => m.setMatrixAt(i, M.compose(P.set(x, roof + up, z), R.setFromEuler(E.set(Math.PI, a, 0)), V.set(s, s, s)))); m.computeBoundingSphere(); m.castShadow = false; G.add(m); all.push(m); own.push(m); } }; let tall = 1; for (const p of l) { p.geometry.computeBoundingBox(); tall = Math.max(tall, p.geometry.boundingBox.max.y); } hang(l, UNDER.trees.map(([x, z, m, a]) => [x, z, m / tall, a])); hang(sh, UNDER.caps); let there = 0;
    return { update(dt) { const cam = w.camera.position, on = flat(cam.x - q.x, cam.z - q.z) < 62 && cam.y < 26; for (const m of all) m.visible = on; if (!on) return; for (let i = 0; i < UNDER.caps.length; i++) { const c = UNDER.caps[i], s = c[2]; lights.put(0, c[0], roof - 1.2 * s, c[1], 1.6 * s, mint, 0.45 + 0.2 * Math.sin(T * 1.1 + i * 2)); } const g = q.ledge; if (flat(me.x - g[0], me.z - g[2]) < 3.2 && Math.abs(me.y - g[1]) < 1.6 && me.ground) there += dt; else there = 0; if (there > 0.8 && !been(q.id)) thank(q, me.x, me.y + 1.5, me.z); } };
  });

  return {
    get near() { return near; }, parts, G, giant: C.giant || null, solids: C.giant || null, been,
    ground(x, z, y) { return floorAt(C, x, z, y); },
    update(dt, t) { T += dt; clock = t; near = null; if ((tick -= dt) < 0) { tick = 0.5; const n = now(); star = starAt(n); phase = skyAt(n).phase; } me.x = at.x; me.y = at.y; me.z = at.z; me.ground = p.ground; lights.clear(); for (const p of parts) p.update(dt, t); lights.done(); },
    dispose() { w.scene.remove(G); for (const o of own) o.dispose?.(); for (const g of Object.values(S.g)) g.dispose(); S.map.dispose(); if (C.giant) { for (const s of C.giant.list) { s.gone = true; const i = C.movers.indexOf(s); if (i >= 0) C.movers.splice(i, 1); } C.giant = null; } },
  };
}
