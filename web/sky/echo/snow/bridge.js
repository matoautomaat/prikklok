// WOLKENTUIN, the palace of ice: the picture of the long bridge. One feather of ice from her door to the shore: a quill down the middle, a railing of standing feathers,
// arches of two feathers that lean together, round places to stand still, and lanterns that light up as you come. It grows from the palace to you, in the last breath of her song.
//   const B = createBridge(K)   B.time(T) seconds of the song, 999 = finished   B.melt(0..1) it draws back to the palace   B.update(dt, me)   B.calls  B.tris  B.dispose()
// Every number of its line stands in bridge_plan.js; four pieces, so that what is behind you is not drawn.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { builder, mix, smooth, clamp } from './shapes.js';
import { createIce } from './ice.js';
import { createSeen } from './seen.js';
import { FINE, PALE, RAW, WARM, TAU, SIDES, ROOF, lotus } from './castle_kit.js';
import { lights } from '../habitat/shapes_b.js';
import { H } from './places.js';
import { Z0, Z1, L, STOPS, FLOE, BACK, GATE, SEA, midOf, highOf, wideOf } from './bridge_plan.js';
const { sin, cos, PI, abs, min, max, hypot, round, atan2 } = Math;
export const GROWS = { t0: 84, t1: 95.4, sec: 1.5 }, ARCHES = [.075, .39, .69, .925], CHUNKS = 4; // seconds of the palace (cues.js); where the arches stand
const zOf = t => Z0 - t * L, when = t => ({ t0: mix(GROWS.t1 - GROWS.sec, GROWS.t0, clamp(t)), sec: GROWS.sec }); // the piece at the palace first
const X = z => midOf(z) - H.x, Y = highOf, Z = z => z - H.z, wayOf = z => atan2(midOf(z - .2) - midOf(z + .2), -.4); // local; the direction to the palace
const UP = 1.7, HIGH = 2.6; // the arches and the roof of the pavilion are so high that they stay over the lens, also of who rides
// the lanterns: two and two along the railing, one in every arch, a great one in the pavilion. [x, y, z, size], world
export const LAMPS = [];
for (let i = 0; i < 9; i++) { const t = .03 + i * .1175, z = zOf(t); for (const s of SIDES) if (s < 0 || z > GATE + 1) LAMPS.push([midOf(z) + s * (wideOf(z) + .2), Y(z) + 1.62, z, 1.25, 0]); }
for (const t of ARCHES) { const z = zOf(t); LAMPS.push([midOf(z), Y(z) + 4.05 + UP, z, 1.9, 1]); }
LAMPS.push([midOf(STOPS[1].z), Y(STOPS[1].z) + 3.3 + HIGH, STOPS[1].z, 3, 2]);

function deck(m, a, b, low) { // a..b: from t to t
  const n = round((b - a) * L / (low ? 2.1 : 1.5)), across = low ? 4 : 6;
  for (let i = 0; i < n; i++) { const z0 = zOf(mix(a, b, i / n)), z1 = zOf(mix(a, b, (i + 1) / n)), t = when(mix(a, b, (i + .5) / n)), far = [X(z1), Y(z1) - .3, Z(z1)], p = (k, z, y = 0) => [X(z) + k * wideOf(z), Y(z) + y, Z(z)];
    m.ink(PALE).fx(0, .32, 'feather').piece('stair', 0, far, t); m.grid(across, 1, (u, w) => { const k = u * 2 - 1, y = mix(z0, z1, w), z = y + abs(k) * .5 * min(1, (Z0 - y) / 2); return p(k, z, .05 * (1 - k * k)); }, { uv: (u, w) => { const z = mix(z0, z1, w), k = u * 2 - 1; return [k * wideOf(z), -Z(z) * .9 - abs(k) * 1.6]; } });
    m.ink(PALE).fx(.10, .1).grid(2, 1, (u, w) => { const z = mix(z0, z1, w), k = u * 2 - 1; return [X(z) + k * .17, Y(z) + .055 + .05 * (1 - abs(k)), Z(z)]; }); // the quill
    m.ink(RAW).fx(0, .9); for (const s of SIDES) m.grid(4, 1, (u, w) => { const z = mix(z0, z1, w), W = wideOf(z), S = [[W, 0], [W + .3, -.1], [W + .12, -.5], [W * .45, -1.05], [0, -1.25]], i = min(3, Math.floor(u * 4)), f = u * 4 - i; return [X(z) + s * mix(S[i][0], S[i + 1][0], f), Y(z) + mix(S[i][1], S[i + 1][1], f), Z(z)]; }, { flip: s < 0 }); }
}
function rails(m, a, b, low) { // standing feathers, bent outward
  const step = low ? 1.3 : 1.05, n = round((b - a) * L / step);
  for (let i = 0; i < n; i++) for (const s of SIDES) { const z = zOf(mix(a, b, (i + .5) / n)); if (z > Z0 - 1 || s > 0 && z < GATE) continue; const W = wideOf(z), slope = clamp((wideOf(z + .2) - wideOf(z - .2)) / .4, -2, 2) * s, l = min(1.5, hypot(1, slope)), k = .92 + .16 * (i % 2), x = X(z) + s * (W + .12);
    m.ink(PALE).fx(.05, .24, 'feather').piece('stair', 0, [x, Y(z) - .2, Z(z)], when(mix(a, b, (i + .5) / n) - .012));
    m.grid(2, low ? 4 : 6, (u, t) => { const q = (u - .5) * 2, w = step * .62 * l * (t < .15 ? .45 + t * 3.6 : t > .55 ? max(.03, 1 - ((t - .55) / .45) ** 1.9) : 1), d = q * w / l; return [x + slope * d + s * (.05 * t + .24 * t * t * t - abs(q) * .03), Y(z) - .06 + 1.08 * k * t - .12 * abs(q) * t, Z(z) + d + .16 * t * t]; }, { both: true }); }
}
function arch(m, t) { // two feathers that lean together, and a lantern where they meet
  const z = zOf(t), x = X(z), y = Y(z), W = 3.35, a = wayOf(z), c = cos(a), d = sin(a), P = (r, h, o = 0) => [x - c * r + d * o, y + h, Z(z) + d * r + c * o], T = when(t - .01);
  for (const s of SIDES) { const line = k => { const f = k * PI * .56; return [s * W * cos(f) * (1 + .10 * sin(k * PI)), (5.35 + UP) * sin(min(PI / 2, f)) + .9 * max(0, k - .82) / .18 * (k - .82) * 4]; };
    m.ink(PALE).fx(.12, .3).piece('stair', 0, P(s * W, -.3), T); m.tube(5, k => { const [r, h] = line(k); return P(r, h - .1, s * .06); }, k => mix(.2, .05, k), 9);
    m.ink(PALE).fx(.04, .22, 'feather'); m.grid(2, 9, (u, k) => { const q = (u - .5) * 2, [r, h] = line(k), w = .62 * sin(PI * min(.97, .16 + k * .84)) ** .7; return P(r + s * abs(q) * w * .55 * cos(k * PI * .5), h + abs(q) * w * .75 * k, q * w + s * .06); }, { both: true }); }
  m.ink(WARM).fx(1, 0).piece('stair', 0, P(0, 5 + UP), T); m.lathe(P(0, 0)[0], P(0, 0)[2], 6, [[0, 3.7], [.2, 3.85], [.24, 4.1], [.12, 4.38], [0, 4.44]].map(([r, h]) => [r, y + UP + h])); m.ink(PALE).fx(0, .1).tube(3, k => P(0, 4.4 + UP + k * .75), .025, 1); lotus(m, 'stair', P(0, 0)[0], y + UP + 3.62, P(0, 0)[2], .12, 5, .42, { time: T, inward: -.5 });
}
const post = (m, x, y, z, T, h = 1.4) => { m.ink(FINE).fx(0, .5).piece('stair', 0, [x, y - .2, z], T); m.lathe(x, z, 5, [[.17, y - .2], [.09, y + .2], [.075, y + h - .1], [.17, y + h]], { flat: true }); m.ink(WARM).fx(1, 0).lathe(x, z, 5, [[.12, y + h], [.19, y + h + .16], [.13, y + h + .36], [0, y + h + .42]]); m.ink(PALE).fx(0, .1).lathe(x, z, 5, [[.27, y + h + .34], [.1, y + h + .5], [0, y + h + .72]], { flat: true }); };
function pillar(m, s) { // it stands on three stems of ice, that open under the round places like a flower
  const x = X(s.z), z = Z(s.z), y = Y(s.z), h = y - 1 - SEA, T = when(s.t); m.ink(RAW).fx(0, 1).piece('stair', 0, [x, SEA - 1.5, z], T);
  m.lathe(x, z, 14, [[2.9, SEA - 1], [2.2, SEA + .1], [1.35, SEA + h * .22], [1.05, SEA + h * .5], [1.5, SEA + h * .74], [2.9, SEA + h * .92], [s.r * .97, y - .55]], { wave: a => 1 + .13 * cos(a * 7) });
  m.ink(PALE).fx(0, .5); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; m.shard(x + 2.7 * sin(a), z + 2.7 * cos(a), SEA - .6, 1.1 + .7 * abs(sin(i * 2.3)), .5, { n: 4, lean: [.7 * sin(a), .7 * cos(a)], seed: i + 3 }); }
}
function pavilion(m, s) {
  const x = X(s.z), z = Z(s.z), y = Y(s.z), v = y + HIGH, T = when(s.t); for (let i = 0; i < 6; i++) { const a = (i + .5) * PI / 3; m.ink(FINE).fx(0, .6).piece('stair', 0, [x + 5.1 * sin(a), y, z + 5.1 * cos(a)], T); m.lathe(x + 5.1 * sin(a), z + 5.1 * cos(a), 6, [[.32, y], [.2, y + .3], [.15, y + 1.9], [.2, v + 3.3], [.42, v + 3.7]], { flat: true }); }
  const own = m.piece; m.piece = (n, r, a) => own('stair', 0, a, { t0: T.t0 + .3, sec: T.sec }); m.roof = ROOF;
  m.round('stair', { x, z, c: 6, ri: 2.1, ro: 6.5, y0: v + 3.55, y1: v + 5.1, lift: .95, n: 2, nv: 2, turn: PI / 6, fl: .7, thick: .16 }); m.round('stair', { x, z, c: 6, ri: .25, ro: 3.1, y0: v + 5.35, y1: v + 7.3, lift: .7, n: 2, nv: 2, turn: PI / 6, fl: .5, thick: .12 }); m.roof = null;
  m.piece('stair', 0, [x, v + 6, z]); m.ink(PALE).fx(.15, .2).lathe(x, z, 6, [[.3, v + 7.1], [.12, v + 7.5], [.3, v + 7.8], [.08, v + 8.2], [0, v + 9.1]]); m.piece = own;
  m.ink(WARM).fx(1, 0).piece('stair', 0, [x, v + 4.4, z], T).lathe(x, z, 8, [[0, v + 2.85], [.34, v + 3.05], [.4, v + 3.4], [.2, v + 3.8], [0, v + 3.9]]); m.ink(PALE).fx(0, .1).tube(3, k => [x, v + 3.85 + k * 1.4, z], .03, 1); lotus(m, 'stair', x, v + 2.7, z, .2, 7, .75, { time: T, inward: -.5 });
}
function bench(m, s, side) { const x = X(s.z), z = Z(s.z), y = Y(s.z), T = when(s.t), R = s.r - 1.1; m.ink(FINE).fx(0, .7).piece('stair', 0, [x + side * R, y, z], T); m.grid(8, 3, (u, w) => { const a = side * PI / 2 + (u - .5) * 1.25, [r, h] = [[R - .3, 0], [R - .34, .46], [R + .22, .5], [R + .3, 0]][round(w * 3)]; return [x + r * sin(a), y + h, z + r * cos(a)]; }, { flip: true, flat: true }); }
function ways(m, low) { // the floe where the slide ends, and the low way back
  const T = when(.99), wave = a => 1 + .035 * sin(a * 5 + 1) + .02 * sin(a * 11), x = FLOE.x, z = FLOE.z; m.ink(PALE).fx(0, .3, 'frost').piece('stair', 0, [x, SEA - .3, z], T); m.lathe(x, z, low ? 18 : 28, [[FLOE.r + .1, SEA - .5], [FLOE.r + .25, FLOE.y - .35], [FLOE.r, FLOE.y], [FLOE.r * .5, FLOE.y + .02], [0, FLOE.y + .02]], { wave });
  const P = BACK.pts, n = low ? 5 : 8; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = hypot(c - a, d - b), nx = (d - b) / l, nz = -(c - a) / l; for (let j = 0; j < n; j++) { const q = (j + .5) / n, X_ = mix(a, c, q), Z_ = mix(b, d, q), r = BACK.w * (1.04 + .1 * sin(i * 3 + j * 2.1)), w = l / n * .64; m.piece('stair', 0, [X_, SEA - .3, Z_], T); m.grid(4, 2, (u, v) => { const k = (u - .5) * 2, e = (v - .5) * 2; return [X_ + nx * k * r + (c - a) / l * e * w * (1 - .35 * k * k), BACK.y + .01 * j - (abs(k) > .9 ? .16 : 0), Z_ + nz * k * r + (d - b) / l * e * w * (1 - .35 * k * k)]; }, { both: true }); } }
}
export function buildBridge(low = false) { // one geometry a quarter of the way
  return Array.from({ length: CHUNKS }, (_, i) => { const m = builder(), a = i / CHUNKS, b = (i + 1) / CHUNKS, has = t => t >= a && t < b; deck(m, a, b, low); rails(m, a, b, low); for (const t of ARCHES) if (has(t)) arch(m, t); for (const s of STOPS) if (has(s.t)) { pillar(m, s); if (s.kind === 'pavilion') pavilion(m, s); else bench(m, s, s.t < .5 ? -1 : 1); }
    for (const [x, y, z, , k] of LAMPS) if (!k && has((Z0 - z) / L)) post(m, x - H.x, y - 1.62, z - H.z, when((Z0 - z) / L)); if (i === CHUNKS - 1) ways(m, low); const g = m.done('bridge ' + i); g.computeBoundingSphere(); return g; });
}
export function createBridge(K) {
  const root = new THREE.Group(), ice = createIce(K.look), gs = buildBridge(K.low), kept = []; root.name = 'ice bridge'; root.position.set(H.x, 0, H.z); root.userData.film = true;
  const U = K.look.U ?? { time: { value: 0 }, night: { value: 0 }, fogFar: { value: 120 } }, lamp = lights({ G: root, keep: o => (kept.push(o), o) }, { time: U.time, night: U.night, fogFar: { value: 300 } }, LAMPS.length), on = LAMPS.map(() => 0); lamp.mesh.name = 'lamps of the bridge'; lamp.mesh.visible = false;
  const parts = gs.map(g => { const o = new THREE.Mesh(g, ice.solid); o.name = g.name; o.receiveShadow = !K.low; o.castShadow = false; o.matrixAutoUpdate = false; root.add(o); return o; }); let T = null, m = 0; const seen = createSeen(), eye = new THREE.Vector3(); for (const o of parts) seen.add(o); ice.u.uLit.value = 65; K.w.scene.add(root); ice.ready.catch(() => {});
  const upTo = (g, t) => { const w = g.userData.when; let a = 0, b = w.length; while (a < b) { const k = (a + b) >> 1; if (w[k] < t) a = k + 1; else b = k; } return a; };
  function set() { seen.update(eye, false); const t = m > 0 ? mix(GROWS.t1, GROWS.t0 - .1, smooth(0, .7, m)) : T; ice.u.uT.value = t; for (const o of parts) { const n = upTo(o.geometry, t); o.geometry.setDrawRange(0, n * 3); o.visible = n > 0; } lamp.mesh.visible = t > GROWS.t1 - 1; root.visible = t > GROWS.t0; }
  const B = {
    root, parts, time(t) { if (t === T && !m) return; T = t; m = 0; set(); }, melt(k) { m = clamp(k); set(); },
    update(dt, me) { if (K.w.camera) seen.update(eye.setFromMatrixPosition(K.w.camera.matrixWorld).sub(root.position), T >= GROWS.t1 && !m); /* what looks away from you, or lies under the roof you stand on, is left out */ if (!lamp.mesh.visible) return; for (let i = 0; i < LAMPS.length; i++) { const [x, y, z, s, k] = LAMPS[i], d = hypot(me.x - x, me.z - z), to = d < (k ? 20 : 13) ? 1 : k ? .34 : .2; on[i] += (to - on[i]) * min(1, dt * (to > on[i] ? 3.2 : .5)); lamp.set(i, { x, y: y + (k ? 0 : .02), z, s: s * (.72 + .28 * on[i]), c: k === 2 ? '#ffe2ae' : '#ffc46e', a: on[i] * mix(.6, 1, U.night.value), kind: 0, yaw: 0, w: 1 }); } }, // they light up as you come
    whole() { seen.update(eye, false); }, // a film with a lens of its own: all of it
    get lamps() { return on; }, get calls() { return root.visible ? parts.filter(o => o.visible).length + 1 : 0; }, get tris() { return root.visible ? parts.reduce((n, o) => n + min(o.geometry.index.count, o.geometry.drawRange.count) / 3, 0) : 0; },
    dispose() { root.removeFromParent(); seen.dispose(); for (const g of gs) g.dispose(); for (const o of kept) o.dispose?.(); ice.dispose(); },
  };
  B.time(-1); return B;
}
