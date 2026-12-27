// WOLKENTUIN: everybody who lives in the new lands (castle, haunted house, fair). Shapes and sheet: art/sky/folk.py. Drawing: folk_draw.js.
// The dragon: folk_dragon.js. Nobody has clips: a move says where hands, head and body want to be, and they go there as on a spring, so every
// move flows into the next; feet are planted in the world and take a step when the body leaves them, so nobody slides.
//   const F = await createFolk({ w, kinds: ['princess', 'knight'] });   const a = F.make('knight', { variant: 1 });
//   a.set(x, y, z, yaw)  a.play('wave', { once, then, speed })  a.look(x, y, z) | a.look(null)  a.mood('happy')  a.talk(true)  a.fade(0..1)  a.glow(0..1)
//   a.at('head' | 'face' | 'handR' | 'handL' | 'chest')  a.show(on)  a.remove()    F.light = (x, y, z) => [r, g, b, how much]    F.update(dt) once a picture
//   const h = F.braid({ x, y, z, length, out });   h.down(0..1)  h.point(metres)  h.pull(0..1)  h.remove()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createDrawing, NB, ROW, DATA } from './folk_draw.js';
import { createDragons } from './folk_dragon.js';
import { MOVES, LOOKS, FACES, MOODS, G, NG, FIRM, GRIPS, LONG } from './folk_moves.js';
import { wants, LIFT, WIDER } from './tales/smile.js';
import { LOOSE, AWAY, lock, width } from './tales/loose.js';
const hypot = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z); // SPEED: the one of Math is slow on every phone

const { sin, cos, sqrt, min, max, abs, PI, exp, floor, atan2 } = Math, TAU = PI * 2, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), near = a => ((a + PI) % TAU + TAU) % TAU - PI, ease = t => t * t * (3 - 2 * t);
export const KINDS = Object.keys(LOOKS);
// ------------------------------------------------------------------ sums with turns: nine numbers, three columns after each other
const mat = () => new Float64Array(9);
const mul = (o, a, b) => { for (let c = 0; c < 9; c += 3) { const x = b[c], y = b[c + 1], z = b[c + 2]; o[c] = a[0] * x + a[3] * y + a[6] * z; o[c + 1] = a[1] * x + a[4] * y + a[7] * z; o[c + 2] = a[2] * x + a[5] * y + a[8] * z; } return o; };
const turn = (o, y, x, z) => { const a = cos(y), b = sin(y), c = cos(x), d = sin(x), e = cos(z), f = sin(z); o[0] = a * e + b * d * f; o[1] = c * f; o[2] = -b * e + a * d * f; o[3] = -a * f + b * d * e; o[4] = c * e; o[5] = b * f + a * d * e; o[6] = b * c; o[7] = -d; o[8] = a * c; return o; }; // round y, then x, then z
const frame = (o, ax, ay, az, nx, ny, nz) => { let l = hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; const k = ax * nx + ay * ny + az * nz; nx -= ax * k; ny -= ay * k; nz -= az * k; l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; o[0] = ax; o[1] = ay; o[2] = az; o[3] = nx; o[4] = ny; o[5] = nz; o[6] = ay * nz - az * ny; o[7] = az * nx - ax * nz; o[8] = ax * ny - ay * nx; return o; };
const back = (o, a) => { o[0] = a[0]; o[1] = a[3]; o[2] = a[6]; o[3] = a[1]; o[4] = a[4]; o[5] = a[7]; o[6] = a[2]; o[7] = a[5]; o[8] = a[8]; return o; };
const T1 = mat(), T2 = mat(), T3 = mat(), CI = mat(), CV = new Float64Array(3); // CI: from the world into who is carried
const into = (x, y, z) => { CV[0] = CI[0] * x + CI[3] * y + CI[6] * z; CV[1] = CI[1] * x + CI[4] * y + CI[7] * z; CV[2] = CI[2] * x + CI[5] * y + CI[8] * z; return CV; };
const keyOf = (kind, v) => (kind === 'visitor' ? 'visitor' + v % 4 : LOOKS[kind]?.more && v % LOOKS[kind].each.length ? kind + v % LOOKS[kind].each.length : kind); // knights and stall keepers come in three bodies: knight, knight1, knight2
const LAP = [-1.25, 0.12, -0.55, 0.82, 0.82, 0.82]; // how a skirt lies when somebody sits: the turn of its front, back and sides, and how much of its length is left
const STD = { x: 0.132, y: 1.16, z: -0.01, arm: 0.426, leg: 0.759, hip: 0.865 }; // the body for which the moves are written

export async function createFolk(o) { // without them there is no story in a land, so a bad connection gets a few more chances
  for (let i = 0; ; i++) try { return await folk_(o); } catch (e) { if (i > 4) throw e; await new Promise(r => setTimeout(r, 1500 * (i + 1))); }
}
async function folk_({ w, look = w.look, kinds = KINDS, pack }) {
  const keys = [...new Set(kinds.flatMap(k => (k === 'visitor' || LOOKS[k]?.more ? LOOKS[k].each.map((_, i) => keyOf(k, i)) : [k])))], D = await createDrawing({ w, look, kinds: keys, pack }), group = D.group, all = []; w.scene.add(group);
  const NAMES = D.extras.bones.human.map(b => b[0]), UP = D.extras.bones.human.map(b => b[1]), I = Object.fromEntries(NAMES.map((n, i) => [n, i])), c3 = new THREE.Color();
  // what is measured once for every kind
  const bodies = new Map();
  // Several figures stand with one foot before the other while their bones say the opposite: nobody sees that when they walk, but a knee over an arm (carry_pose.js) turns
  // the wrong way. So for that the knee and the ankle are looked up in the shape itself, once
  function legs_(key, K) {
    const g = D.parts[key], C = { REST: K.REST.map(q => [...q]), LEG: {} };
    for (const s of ['l', 'r']) { const T = I['th' + s], S = I['sh' + s], F = I['ft' + s]; if (g) for (const [b, up] of [[S, T], [F, S]]) { const y = K.REST[b][1]; let n = 0, lo = 9, hi = -9; for (let i = 0; i < g.P.length / 3; i++) { if (abs(g.P[i * 3 + 1] - y) > 0.05) continue; let j = 0; for (let k = 1; k < 4; k++) if (g.W[i * 4 + k] > g.W[i * 4 + j]) j = k; const q = g.J[i * 4 + j]; if (q !== b && q !== up) continue; n++; lo = min(lo, g.P[i * 3 + 2]); hi = max(hi, g.P[i * 3 + 2]); } if (n > 5 && hi - lo < 0.3) C.REST[b][2] = (lo + hi) / 2; }
      C.LEG[s] = [[S, T], [F, S]].map(([a, b]) => { const q = [0, 1, 2].map(i => C.REST[a][i] - C.REST[b][i]); return back(mat(), frame(mat(), ...q, -q[1], q[0], 0)); }); }
    return C;
  }
  function body(key) {
    let K = bodies.get(key); if (K) return K; const REST = D.extras.folk[key].rest, dist = (a, b) => hypot(...[0, 1, 2].map(i => REST[I[b]][i] - REST[I[a]][i])), sub = (a, b) => [0, 1, 2].map(i => REST[I[a]][i] - REST[I[b]][i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    K = { key, REST, say: !!D.extras.folk[key].say, parts: !!D.extras.folk[key].face, lids: D.extras.folk[key].face === 'fair' ? 3 /* eyes shut, a smile and a singing mouth are painted pieces of their own: art/sky/eira_face.py */ : D.extras.folk[key].face === 'lids' ? 2 : D.extras.folk[key].lids ? 1 : 0 /* painted eyes: a piece of skin comes over them (1: tales3d.py; 2: a somewhat wider mouth too) */, L1: dist('ual', 'fal'), L2: dist('fal', 'hal'), K1: dist('thl', 'shl'), K2: dist('shl', 'ftl'), LIMB: {}, LEG: {}, hip: REST[0][1], ankle: REST[I.ftl][1], wide: D.extras.folk[key].wide ?? REST[I.ftl][0] }; K.arm = (K.L1 + K.L2) / STD.arm; K.leg = (K.K1 + K.K2) / 0.761; K.up = REST[I.head][1] / 1.225;
    for (const [s, m] of [['l', 1], ['r', -1]]) { const d = sub('fa' + s, 'ua' + s), e = sub('ha' + s, 'fa' + s); K.LIMB[s] = [back(mat(), frame(mat(), ...d, ...cross(d, [0, 0, 1]))), back(mat(), frame(mat(), ...e, ...cross(e, [0, 0, 1]))), back(mat(), frame(mat(), ...e, -0.766 * m, -0.643, 0))]; K.LEG[s] = [['shl', 'thl'], ['ftl', 'shl']].map(([a, b]) => { const q = sub(a.slice(0, 2) + s, b.slice(0, 2) + s); return back(mat(), frame(mat(), ...q, ...cross([0, 0, 1], q))); }); }
    bodies.set(key, K); return K;
  }
  // ---------------------------------------------------------------- the one who is worked out now: the turn and the place of every bone, in metres of that figure
  const R = Array.from({ length: NB }, mat), X = Array.from({ length: NB }, () => new Float64Array(3)); let REST = null, M = null, at0 = 0;
  const child = (b, p = UP[b]) => { const r = R[p], a = REST[b], q = REST[p], x = a[0] - q[0], y = a[1] - q[1], z = a[2] - q[2], o = X[b], s = X[p]; o[0] = s[0] + r[0] * x + r[3] * y + r[6] * z; o[1] = s[1] + r[1] * x + r[4] * y + r[7] * z; o[2] = s[2] + r[2] * x + r[5] * y + r[8] * z; return o; };
  function reach(a, b, e, back1, back2, l1, l2, x, y, z, qx, qy, qz) { // two bones that reach: from J to (x, y, z), bent towards (qx, qy, qz)
    const J = X[a]; let dx = x - J[0], dy = y - J[1], dz = z - J[2], l = hypot(dx, dy, dz) || 1e-4; dx /= l; dy /= l; dz /= l; l = clamp(l, abs(l1 - l2) + 0.03, (l1 + l2) * 0.997);
    const k = qx * dx + qy * dy + qz * dz; qx -= dx * k; qy -= dy * k; qz -= dz * k; const m = hypot(qx, qy, qz) || 1; qx /= m; qy /= m; qz /= m; const u = (l1 * l1 + l * l - l2 * l2) / (2 * l), h = sqrt(max(0, l1 * l1 - u * u)), E = X[b], W = X[e];
    E[0] = J[0] + dx * u + qx * h; E[1] = J[1] + dy * u + qy * h; E[2] = J[2] + dz * u + qz * h; W[0] = J[0] + dx * l; W[1] = J[1] + dy * l; W[2] = J[2] + dz * l;
    const nx = qy * dz - qz * dy, ny = qz * dx - qx * dz, nz = qx * dy - qy * dx; mul(R[a], frame(T1, E[0] - J[0], E[1] - J[1], E[2] - J[2], nx, ny, nz), back1); mul(R[b], frame(T1, W[0] - E[0], W[1] - E[1], W[2] - E[2], nx, ny, nz), back2);
  }
  function write(P, b, sx = 1, sy = sx, sz = sx) { // the turn about the resting place, then to its place; then the figure: size, turn, place
    const r = R[b], x = X[b], a = REST[b], s = P.size, c0 = P.co, s0 = P.si, o = at0 + b * 16, k0 = r[0] * sx, k1 = r[1] * sx, k2 = r[2] * sx, k3 = r[3] * sy, k4 = r[4] * sy, k5 = r[5] * sy, k6 = r[6] * sz, k7 = r[7] * sz, k8 = r[8] * sz, tx = x[0] - (k0 * a[0] + k3 * a[1] + k6 * a[2]), ty = x[1] - (k1 * a[0] + k4 * a[1] + k7 * a[2]), tz = x[2] - (k2 * a[0] + k5 * a[1] + k8 * a[2]);
    if (P.cradle) { // in somebody's arms (carry_pose.js): the hips are where the cradle says, everything else hangs on them
      const { r: q, x: qx, y: qy, z: qz } = P.cradle, h = X[0], u = (j, a, b, c, w) => { M[o + j] = s * (q[0] * a + q[3] * b + q[6] * c); M[o + j + 1] = s * (q[1] * a + q[4] * b + q[7] * c); M[o + j + 2] = s * (q[2] * a + q[5] * b + q[8] * c); M[o + j + 3] = w; };
      u(0, k0, k1, k2, M[o + 3]); u(4, k3, k4, k5, M[o + 7]); u(8, k6, k7, k8, M[o + 11]); u(12, tx - h[0], ty - h[1], tz - h[2], 1); M[o + 12] += qx; M[o + 13] += qy; M[o + 14] += qz; return;
    }
    if (P.lie) { // on her back: her head points away from where she would look, her face to the sky (P.lie: how high her back lies)
      const u = (j, a, b, c) => { M[o + j] = s * (c0 * a - s0 * b); M[o + j + 1] = s * c; M[o + j + 2] = s * (-s0 * a - c0 * b); }; u(0, k0, k1, k2); u(4, k3, k4, k5); u(8, k6, k7, k8);
      const q = 0.86 - ty; M[o + 12] = P.x + s * (c0 * tx + s0 * q); M[o + 13] = P.y + P.lie + s * tz; M[o + 14] = P.z + s * (-s0 * tx + c0 * q); M[o + 15] = 1; return;
    }
    M[o] = s * (c0 * k0 + s0 * k2); M[o + 1] = s * k1; M[o + 2] = s * (-s0 * k0 + c0 * k2); M[o + 4] = s * (c0 * k3 + s0 * k5); M[o + 5] = s * k4; M[o + 6] = s * (-s0 * k3 + c0 * k5); M[o + 8] = s * (c0 * k6 + s0 * k8); M[o + 9] = s * k7; M[o + 10] = s * (-s0 * k6 + c0 * k8);
    M[o + 12] = P.x + s * (c0 * tx + s0 * tz); M[o + 13] = P.y + s * ty; M[o + 14] = P.z + s * (-s0 * tx + c0 * tz); M[o + 15] = 1;
  }
  // ---------------------------------------------------------------- feet that stay where they stand, until it is time for a step
  function feet(P, dt) {
    const s = P.K.leg * P.size, sp = hypot(P.vx, P.vz), go = sp > 0.06, ux = go ? P.vx / sp : 0, uz = go ? P.vz / sp : 0, S = (0.46 + 0.26 * min(2.2, sp / s)) * s, c = P.co, si = P.si, F = P.F, wide = P.K.wide * P.size * (P.open || 1); let best = -1, most = 0;
    for (let i = 0; i < 2; i++) {
      const f = F[i], m = i ? -1 : 1, hx = P.x + c * m * wide - si * 0.018 * s, hz = P.z - si * m * wide - c * 0.018 * s; f.hx = hx; f.hz = hz;
      if (f.t >= 0) { // in the air: to where the body will be
        f.t = min(1, f.t + dt / f.T); const left = (1 - f.t) * f.T, tx = hx + P.vx * left + ux * S * 0.5, tz = hz + P.vz * left + uz * S * 0.5, e = ease(f.t); f.x = f.ax + (tx - f.ax) * e; f.z = f.az + (tz - f.az) * e; f.y = f.ay + (P.y - f.ay) * e + sin(PI * min(1, f.t * 1.04)) * (0.045 + 0.05 * min(1.6, sp / s)) * s; f.yaw = f.ayaw + near(P.yaw - f.ayaw) * e; if (f.t >= 1) { f.t = -1; f.y = P.y; P.down = 1; }
      } else { const dx = f.x - hx, dz = f.z - hz, late = go ? -(dx * ux + dz * uz) : 0, d = hypot(dx, dz), side = abs(dx * uz - dz * ux), want = go ? max(late - S * 0.5, side - 0.10 * s) : max(d - 0.05 * s, abs(near(P.yaw - f.yaw)) * 0.12 - 0.05 * s), o = F[1 - i], first = go && o.t < 0 && hypot(o.x - f.x, o.z - f.z) < 0.30 * s && late > S * 0.10; if ((want > 0 || first) && (o.t < 0 || (sp > 2.2 * s && o.t > 0.55)) && (want + 1 > most)) { best = i; most = want + 1; } if (abs(f.y - P.y) > 0.4 * s) f.y = P.y; }
    }
    if (best >= 0) { const f = F[best]; f.t = 0; f.T = go ? clamp(0.62 * S / max(sp, 0.3), 0.15, 0.36) : 0.27; f.ax = f.x; f.az = f.z; f.ay = f.y; f.ayaw = f.yaw; }
  }
  const plant = P => { for (let i = 0; i < 2; i++) { const m = i ? -1 : 1, q = P.K.wide * P.size; Object.assign(P.F[i], { x: P.x + P.co * m * q, z: P.z - P.si * m * q, y: P.y, yaw: P.yaw, t: -1 }); } };

  // a face of loose pieces: what it wants (MOODS), softly; a blink is quick
  const FB = ['eyes', 'joy', 'smile', 'talk', 'brow'];
  function mimic(P, face, dt, big, sq) {
    const to = MOODS[face] || MOODS.open, f = P.mien ||= Float64Array.from(MOODS.open), u = min(1, dt * 13); for (let i = 0; i < 7; i++) f[i] += (to[i] - f[i]) * (i === 0 || i === 5 ? min(1, dt * 24) : u);
    const lids = P.K.lids, arch = f[1] > 0.5, open = f[5] > 0.14, lid = P.blink < 0.11 ? 0.05 : clamp(f[0], 0.05, 1.2), h = I.head, r = R[h], a = REST[h], s = X[h], kx = big * (1 + sq * 0.10), ky = big * (1 - sq * 0.16);
    if (lids) { const w = P.K.say && f[5] > 0.02 ? 0 /* whoever speaks with lips of their own does not smile over it */ : wants(P, face); P.grin = (P.grin || 0) + (w - (P.grin || 0)) * min(1, dt * 5); if (!w && P.grin < 0.002) P.grin = 0; } // tales/smile.js
    for (const n of FB) {
      const b = I[n], q = REST[b], dx = (q[0] - a[0]) * kx, dy = (q[1] - a[1]) * ky + (n === 'brow' ? f[6] * 0.007 : n === 'smile' && lids ? P.grin * LIFT : 0), dz = (q[2] - a[2]) * kx, o = X[b]; o[0] = s[0] + r[0] * dx + r[3] * dy + r[6] * dz; o[1] = s[1] + r[1] * dx + r[4] * dy + r[7] * dz; o[2] = s[2] + r[2] * dx + r[5] * dy + r[8] * dz; R[b].set(r);
      const [x, y] = lids && n === P.band ? [1, 1] /* a blindfold: 'joy' over the eyes, 'brow' pushed up (art/sky/men_parts) */ : lids ? /* a painted face: lids over the eyes, an open mouth over the smile */ (n === 'eyes' ? (P.blink < 0.11 || f[0] < 0.3 ? [1, 1] : [0, 0]) : n === 'talk' && open && lids === 3 ? [0.90 + 0.14 * f[4], 0.62 + 0.55 * f[5]] : n === 'smile' && lids === 3 ? (!open && (f[2] > 1.06 || P.grin > 0.5) ? [1, 1] : [0, 0]) : n === 'talk' && open ? P.K.say ? [1, 1] /* her own lips, opened: tales/mouth.js */ : (lids === 2 ? [f[4] + 0.12, f[5] + 0.1] : [f[4], f[5]]) : n === 'smile' ? [1 + WIDER * P.grin, 1] : [0, 0]) : n === 'eyes' ? (arch ? [0, 0] : [1, lid]) : n === 'joy' ? (arch ? [1, clamp(f[1], 0.6, 1)] : [0, 0]) : n === 'smile' ? (open ? [0, 0] : [f[2], f[3]]) : n === 'talk' ? (open ? [f[4], f[5]] : [0, 0]) : [1, 1]; write(P, b, kx * x, ky * y, kx * (y ? 1 : 0));
    }
  }
  // ---------------------------------------------------------------- one figure, one moment
  const swing = (a, i, to, firm, dt, soft = 0.55) => { a.v[i] += ((to - a.p[i]) * firm - a.v[i] * 2 * soft * sqrt(firm)) * dt; a.p[i] += a.v[i] * dt; return a.p[i]; };
  function hand(g, side, x, y, z, grip, bend) { const o = side ? G.L : G.R, m = side ? -1 : 1, q = GRIPS[grip] || GRIPS.hang; g[o] = x * m; g[o + 1] = y; g[o + 2] = z; for (let j = 0; j < 6; j++) g[o + 3 + j] = q[j] * (j % 3 ? 1 : m); g[side ? G.fL : G.fR] = bend ?? q[6]; } // x: to the middle is plus, for both
  const tool = { hand, clamp, ease, near };
  const SIDES = [G.R, G.L], CLOSED = [[0, 0.99, 0.12, 0.1, 0.25, 0.95], [0, 0.99, 0.12, -0.1, 0.25, 0.95]];
  // long hair in two halves (tales/loose.js): bones of their own, everything else as below
  function long(P, dt, h, cr, drag, dside, tw) {
    const hd = cr ? mul(T3, cr.r, R[I.head]) : R[I.head], y0 = atan2(hd[6], hd[8]), pit = atan2(-hd[7], cr ? hypot(hd[6], hd[8]) : hd[8]), rol = atan2(hd[1], hd[4]), up = cr ? cr.up : 0, on = cr?.rides ? up : 0 /* behind you on your animal: close to her back, so that you still see yourself */, Q = P.locks ||= { p: new Float64Array(16), v: new Float64Array(16) }, n = min(4, Math.ceil(dt / 0.02));
    for (let s = 0; s < 2; s++) for (let j = s; j < 4; j++) { const q = s ? I.t1 + j - 1 : I.h1 + j, i = (s * 4 + j) * 2, to = lock(P, j, s, drag * (1 - 0.6 * on), dside * (1 - 0.5 * on), tw, up - on), st = [0.3, 0.18, 0.08, 0][j]; let a = 0, z = 0; for (let k = 0; k < n; k++) { a = swing(Q, i, to[0] + pit * st, 44 - j * 7, h, 0.34); z = swing(Q, i + 1, to[1] + rol * st + 0.16 * on /* over her outer shoulder */, 40 - j * 6, h, 0.32); }
      child(q, j ? (s && j === 1 ? I.h1 : q - 1) : UP[q]); turn(R[q], 0, max(a, -0.2), z); turn(T1, y0, 0, 0); mul(T2, T1, R[q]); if (cr) mul(R[q], CI, T2); else R[q].set(T2); write(P, q, width(j, up) * (1 - 0.3 * on), 1, 1); }
  }
  function pose(P, dt) {
    const g = P.g, k = P.c, v = P.v, K = P.K, L = P.L, kind = P.kind, cr = P.cradle; if (cr) back(CI, cr.r); REST = cr ? (K.lap ||= legs_(K.key, K)).REST : K.REST; M = D.rows; at0 = P.slot * ROW * 4; if (cr) cr.dress?.(P, D, I); else if (K.worn === P) { K.drape?.set(0); K.worn = null; } P.t += dt * P.speed; P.life += dt;
    // 1 what does it want
    g.fill(0); g[G.eyes] = 1; g[G.swing] = 1; g[G.big] = 1; const stand = MOVES[kind] || MOVES.any; (stand.base || MOVES.any.base)(P, g, P.life, tool); const f = stand[P.move] || MOVES.any[P.move]; P.quick = 1; P.face = null; P.knee = null; if (f) f(P, g, P.t, tool); if ((P.end && P.was === 'sit') || P.seated) { g[G.sit] = 1; g[G.up] = min(g[G.up], 0.02); g[G.lean] *= 0.6; } // who sits stays seated when he waves or eats
    { const rn = (P.move === 'idle' || P.move === 'walk') && g[G.swing] > 0.3 ? clamp((hypot(P.vx, P.vz) / P.size - 1.9) / 1.1, 0, 1) : 0; if (rn > 0) { g[G.lean] += 0.13 * rn; for (const o of SIDES) { const c = o === G.R ? CLOSED[0] : CLOSED[1]; for (let j = 1; j < 6; j++) g[o + j] += (c[j] - g[o + j]) * rn; } g[G.fR] += rn * 0.7; g[G.fL] += rn * 0.7; } } // running: elbows bent, hands closed
    if (P.end && P.t > P.end) { const then = P.then, m = P.was; P.end = 0; P.then = null; P.play(m); then?.(); }
    if (P.eye) { const dx = P.eye[0] - P.x, dz = P.eye[2] - P.z, d = hypot(dx, dz), y = near(atan2(dx, dz) - P.yaw), up = atan2(P.eye[1] - (P.y + REST[I.head][1] * P.size), max(0.3, d)); if (!cr && abs(y) < 2.0) { const q = clamp(y, -1.25, 1.25); g[G.hy] = g[G.hy] * 0.3 + q * 0.72; g[G.twist] += q * 0.28; g[G.hp] = g[G.hp] * 0.5 - clamp(up, -0.6, 0.6) * 0.8; } }
    // 2 it goes there like on a spring
    if (P.fresh) { k.set(g); v.fill(0); P.fresh = false; }
    const n = min(4, Math.ceil(dt / 0.02)), h = dt / n; for (let j = 0; j < n; j++) for (let i = 0; i < NG; i++) { const q = FIRM[i] * (i >= G.R || i < 3 ? P.quick : 1) * (L.heavy || 1); v[i] += ((g[i] - k[i]) * q - v[i] * 1.8 * sqrt(q)) * h; k[i] += v[i] * h; }
    P.co = cos(P.yaw + k[G.spin]); P.si = sin(P.yaw + k[G.spin]); const sit = clamp(k[G.sit], 0, 1), st = 1 - sit, s = P.size, sp = hypot(P.vx, P.vz), legs = !L.floats, run = P.aloft ? 0 : min(1, sp / 1.2) * st, big = k[G.big];
    const fwd = (P.vx * P.si + P.vz * P.co), side = (P.vx * P.co - P.vz * P.si), gait = legs ? run : 0; // how fast ahead and to the side, seen from itself
    // 3 the feet
    if (P.knee) P.kneeAt = P.knee; if (P.knee || P.kn > 0.002) P.kn = (P.kn || 0) + ((P.knee ? 1 : 0) - (P.kn || 0)) * min(1, dt * 7); else P.kn = 0; // a move that says where the feet are (P.knee = [left, right], each [x, y, z, pitch]): kneeling, cross-legged (tales/men.js)
    let za = 0, zb = 0, la = 0, lb = 0; const FT = P.FT; if (legs && P.aloft) for (let i = 0; i < 2; i++) { const q = P.F[i], b = FT[i]; b[0] = (i ? -1 : 1) * 0.075; b[1] = 0.03 + i * 0.05 + sin(P.life * 1.3 + i * 1.9) * 0.02; b[2] = -0.10 - i * 0.07 + sin(P.life * 1.1 + i * 2.4) * 0.05; q.x = P.x; q.y = P.y; q.z = P.z; q.yaw = P.yaw; q.t = -1; } /* under an umbrella (tales/figure.js): they hang */ else if (legs) { feet(P, dt); for (let i = 0; i < 2; i++) { const q = P.F[i], dx = (q.x - P.x) / s, dz = (q.z - P.z) / s; FT[i][0] = dx * P.co - dz * P.si; FT[i][2] = dx * P.si + dz * P.co; FT[i][1] = (q.y - P.y) / s; } za = FT[0][2]; zb = FT[1][2]; la = P.F[0].t >= 0 ? sin(PI * P.F[0].t) : 0; lb = P.F[1].t >= 0 ? sin(PI * P.F[1].t) : 0; }
    // 4 hips, back, head
    P.beat += (max(la, lb) - P.beat) * min(1, dt * 14); const br = sin(P.life * 1.9) * 0.012 * (L.breath ?? 1), sway = (la - lb) * 0.018 * gait, hip = X[0], stepz = (za - zb) * 0.5; let hy = K.hip * st + (P.seat / s + 0.088) * sit + k[G.up] * K.up + (P.beat - 0.6) * 0.028 * gait * K.leg;
    hip[0] = k[G.side] * K.up - sway; hip[2] = k[G.fz] * K.up;
    if (legs && sit < 0.4) { const most = (K.K1 + K.K2) * 0.992; for (let i = 0; i < 2; i++) { const dx = FT[i][0] - (hip[0] + (i ? -1 : 1) * REST[I.thl][0]), dz = FT[i][2] - hip[2], d = dx * dx + dz * dz; if (P.F[i].t < 0) hy = min(hy, FT[i][1] + K.ankle + sqrt(max(0.01, most * most - d)) + (K.hip - REST[I.thl][1])); } }
    if (P.hy === undefined) P.hy = hy; P.hy += (hy - P.hy) * min(1, dt * 22); hip[1] = P.hy; if (L.floats) hip[1] += (L.floats + sin(P.life * L.bob) * 0.055 + sin(P.life * L.bob * 0.43 + 1) * 0.03) ;
    const tilt = L.floats ? clamp(fwd * 0.16, -0.45, 0.45) : 0.05 * gait + clamp((fwd - P.fw) * 0.5, -0.12, 0.12); P.fw += (fwd - P.fw) * min(1, dt * 3);
    turn(R[0], -stepz * 0.5 * gait, k[G.lean] * 0.25 + tilt, k[G.roll] * 0.3 - sway * 2.2 - (L.floats ? clamp(side * 0.2, -0.3, 0.3) : 0));
    turn(T1, k[G.twist] * 0.4 + stepz * 0.55 * gait, k[G.lean] * 0.42, k[G.roll] * 0.35 + sway * 1.6); mul(R[I.spine], R[0], T1); child(I.spine); turn(T1, k[G.twist] * 0.6 + stepz * 0.65 * gait, k[G.lean] * 0.42 - br, k[G.roll] * 0.35 + sway * 1.2); mul(R[I.chest], R[I.spine], T1); child(I.chest); X[I.chest][1] += br * 0.25;
    turn(T1, clamp(k[G.hy], -1.35, 1.35), k[G.hp] + (P.beat - 0.6) * 0.03 * gait, k[G.hr]); mul(T2, R[I.chest], T1); turn(T1, clamp(k[G.hy] + k[G.twist], -1.5, 1.5), k[G.hp], k[G.hr]); { const a = 0.45, q = R[I.head]; for (let i = 0; i < 9; i++) q[i] = T2[i] * a + T1[i] * (1 - a); frame(q, q[0], q[1], q[2], q[3], q[4], q[5]); if (cr) cr.head(P, q, CI, R[I.chest], dt); } child(I.head);
    // 5 legs
    if (legs) for (let i = 0; i < 2; i++) {
      const q = i ? 'r' : 'l', m = i ? -1 : 1, T = I['th' + q], S = I['sh' + q], F = I['ft' + q], fo = P.F[i], a = FT[i]; child(T); let x = a[0], y = a[1] + K.ankle, z = a[2], pitch = 0; const lag = clamp((-z - 0.10 * K.leg) / (0.35 * K.leg), 0, 1);
      if (fo.t >= 0) pitch = (0.75 * (1 - fo.t) * (1 - fo.t) - 0.45 * sin(PI * clamp(fo.t * 1.2 - 0.25, 0, 1))) * min(1, run * 1.5 + 0.2); else { pitch = lag * 0.75 * run; y += lag * 0.07 * run * K.leg; z += lag * 0.03 * run; }
      if (sit > 0) { const low = min(0, 0), kx = m * (REST[T][0] + 0.03 + P.knees); x = x * st + kx * sit; y = y * st + (max(K.ankle, hip[1] - (K.K2) * 0.98 + 0.03) + low) * sit; z = z * st + (hip[2] + K.K1 * 0.94 + P.tuck * m + (P.dangle ? sin(P.life * 2.1 + i * 2.6) * 0.07 : 0)) * sit; pitch *= st; }
      if (P.kn > 0) { const q = P.kneeAt[i], u = P.kn; x += (q[0] * m - x) * u; y += (q[1] + K.ankle - y) * u; z += (q[2] - z) * u; pitch += (q[3] - pitch) * u; }
      if (k[i ? G.kR : G.kL] > 0.01) { const u = k[i ? G.kR : G.kL]; y += u * 0.30 * K.leg; z += u * 0.16 * K.leg; pitch += u * 0.3; }
      if (cr) { // the knees over an arm, the shins hang
        const t = cr.leg, a0 = X[T], tx = t[0] * m, w = cr.swing[i]; into(w * cr.r[6], -1, w * cr.r[8]); const l = hypot(...CV); reach(T, S, F, K.lap.LEG[q][0], K.lap.LEG[q][1], K.K1, K.K2, a0[0] + tx * K.K1 + CV[0] / l * K.K2, a0[1] + t[1] * K.K1 + CV[1] / l * K.K2, a0[2] + t[2] * K.K1 + CV[2] / l * K.K2, tx, t[1], t[2]); mul(R[F], R[S], turn(T1, m * 0.08, 0.5, 0));
      } else { reach(T, S, F, K.LEG[q][0], K.LEG[q][1], K.K1, K.K2, x, y, z, m * (0.12 + 0.12 * sit) + (L.bow || 0) * m, 0.25 * sit, 1); turn(R[F], (1 - sit) * near(fo.yaw - P.yaw) + m * 0.14, pitch, 0); } P.F[i].wx = X[F][0]; write(P, T, 1 - (L.lap ? 0.16 : 0) * sit, 1, 1 - (L.lap ? 0.16 : 0) * sit); write(P, S); write(P, F);
    }
    // 6 arms: their goals are written for one standard body and hang on the chest
    const C = R[I.chest], cx = X[I.chest], rc = REST[I.chest], frees = k[G.free];
    for (let i = 0; i < 2; i++) {
      const o = i ? G.L : G.R, q = i ? 'l' : 'r', m = i ? 1 : -1, U = I['ua' + q], E = I['fa' + q], H = I['ha' + q], ru = REST[U], sw = k[G.swing] * gait * (i ? -za + zb : za - zb) * -0.42; child(U);
      const px = ru[0] + (k[o] - STD.x * m) * K.arm - rc[0], py = ru[1] + (k[o + 1] - STD.y + abs(sw) * 0.10) * K.arm - rc[1], pz = ru[2] + (k[o + 2] - STD.z + sw * 0.8) * K.arm - rc[2], bx = C[0] * px + C[3] * py + C[6] * pz, by = C[1] * px + C[4] * py + C[7] * pz, bz = C[2] * px + C[5] * py + C[8] * pz;
      let hx = cx[0] + bx + (px - bx) * frees, hy_ = cx[1] + by + (py - by) * frees, hz = cx[2] + bz + (pz - bz) * frees; const gr = cr?.grab[i]; if (gr?.k > 0) { into(gr.x - cr.x, gr.y - cr.y, gr.z - cr.z); hx += (X[0][0] + CV[0] / s - hx) * gr.k; hy_ += (X[0][1] + CV[1] / s - hy_) * gr.k; hz += (X[0][2] + CV[2] / s - hz) * gr.k; } // round a neck, or up with the umbrella
      const high = clamp((k[o + 1] - 1.1) * 3, 0, 1); reach(U, E, H, K.LIMB[q][0], K.LIMB[q][1], K.L1, K.L2, hx, hy_, hz, m * ((L.elbow ?? 0.55) * (1 - 0.45 * gait) + (0.90 - (L.elbow ?? 0.55)) * high), -0.85 + 0.55 * high, -0.55 + 0.1 * high);
      mul(T3, frame(T1, k[o + 3], k[o + 4], k[o + 5], k[o + 6], k[o + 7], k[o + 8]), K.LIMB[q][2]); if (frees < 0.5) mul(R[H], C, T3); else R[H].set(T3); child(I['fi' + q]); mul(R[I['fi' + q]], R[H], turn(T2, 0, 0, -m * k[i ? G.fL : G.fR])); for (const b of [U, E]) write(P, b); write(P, H, L.hand || 1); X[I['fi' + q]][0] += 0; write(P, I['fi' + q], L.hand || 1);
      const pr = I['pr' + q]; child(pr, H); R[pr].set(R[H]); write(P, pr, P.held[i] ? 1 : 0); P.hands[i][0] = X[H][0]; P.hands[i][1] = X[H][1]; P.hands[i][2] = X[H][2];
      // wide sleeves hang straight down and lag behind
      const sl = I['sl' + q], b = P.sleeve; child(sl, E); let dx = X[H][0] - X[E][0], dz = X[H][2] - X[E][2]; const flat = hypot(dx, dz), vx = X[H][0], vz = X[H][2]; if (flat > 0.07) { const to = near(atan2(dx, dz) - m * PI / 2 - b.h[i]); b.h[i] += to * min(1, h * n * 14 * min(1, flat * 6)); } // the cloth hangs in the plane of the arm
      const wx = clamp((vx - b.x[i]) / max(dt, 0.01) * 0.12, -0.7, 0.7), wz = clamp(((vz - b.z[i]) / max(dt, 0.01) + fwd * 0.4) * 0.12, -0.7, 0.7); b.x[i] = vx; b.z[i] = vz; turn(T1, 0, swing(b, i * 2, wz, 60, h, 0.4), swing(b, i * 2 + 1, -wx, 60, h, 0.4)); turn(T2, b.h[i], 0, 0); mul(R[sl], T1, T2); if (cr) { T2.set(R[sl]); mul(R[sl], CI, T2); } write(P, sl);
    }
    // 7 the trunk is written, with a little squeeze
    const sq = k[G.squash]; write(P, 0, 1); write(P, I.spine, 1 + sq * 0.10, 1 - sq * 0.05, 1 + sq * 0.10); write(P, I.chest, big * (1 + sq * 0.05)); write(P, I.head, big * (1 + sq * 0.10), big * (1 - sq * 0.16), big * (1 + sq * 0.10)); child(I.vis); turn(T1, 0, k[G.jaw] * 0.55, 0); mul(R[I.vis], R[I.head], T1); X[I.vis][1] -= k[G.jaw] * 0.02; write(P, I.vis);
    // 8 what hangs: skirts, hair, tails. Everything wants to hang down and drags behind
    const drag = clamp(fwd * 0.16, -0.5, 0.6), dside = clamp(side * 0.16, -0.5, 0.5), Q = P.hang, w0 = P.life, tw = clamp(near(P.yaw - P.lastYaw) / max(dt, 0.01) * 0.10, -0.6, 0.6); P.lastYaw = P.yaw;
    for (const [n0, b] of [['skf', 0], ['skb', 1], ['skl', 2], ['skr', 3]]) { const q = I[n0], front = legs ? max(za, zb) : 0, rear = legs ? min(za, zb) : 0, len = K.hip * 0.95; let a = 0, z = 0; if (b === 0) a = -clamp(front / len * 0.80, 0, 0.6) + drag * 0.35; if (b === 1) a = clamp(-rear / len * 0.75, 0, 0.6) + drag * 0.9; if (b > 1) { a = drag * 0.55 - (b === 2 ? za : zb) / len * 0.35; z = (b === 2 ? 1 : -1) * (0.02 + 0.04 * gait); } const lap = cr ? cr.lap : L.lap || LAP; a = a * st + lap[b === 0 ? 0 : b === 1 ? 1 : 2] * sit; z += sin(w0 * 1.3 + b * 1.7) * 0.010 - dside * 0.8 + tw * 0.3; child(q); turn(T1, 0, swing(Q, b * 2, a, 70, h, 0.45), swing(Q, b * 2 + 1, z, 50, h, 0.35)); if (sit > 0.02) for (let j = 0; j < 9; j++) R[q][j] = T1[j]; else { mul(T2, R[0], T1); for (let j = 0; j < 9; j++) R[q][j] = T2[j] * 0.5 + T1[j] * 0.5; } const slim = cr ? cr.slim : 1; write(P, q, slim, (1 - (1 - lap[b === 0 ? 3 : b === 1 ? 4 : 5]) * sit) * (L.lap && sit < 0.02 ? clamp(X[0][1] / K.hip - (b === 1 ? 0 : max(0, k[G.lean]) * (b ? 0.06 : 0.15)), 0.6, 1) : 1), slim); }
    const loose = LOOSE[P.kind]; if (loose?.hair) long(P, dt, h, cr, drag, dside, tw); else { let pa = 0, pz = 0; const hd = cr ? mul(T3, cr.r, R[I.head]) : R[I.head], pit = atan2(-hd[7], cr ? hypot(hd[6], hd[8]) : hd[8]), rol = atan2(hd[1], hd[4]); for (let j = 0; j < 4; j++) { const q = I['h' + (j + 1)], lag2 = 1 + j * 0.5; let a = swing(Q, 8 + j * 2, clamp((drag * 0.7 - abs(tw) * 0.1) * lag2, -0.2, 1.0) + sin(w0 * 1.6 - j * 0.8) * 0.018 * lag2 + (L.wind || 0) * sin(w0 * 2.3 - j) * 0.12, 46 - j * 5, h, 0.32), z = swing(Q, 9 + j * 2, (-dside * 0.8 + tw * 0.6) * lag2 + sin(w0 * 1.1 - j * 0.9) * 0.02 * lag2, 42 - j * 5, h, 0.30), stiff = L.hairStiff ?? 0.25; child(q); if (cr) { const w = cr.hair, n = j * j * 0.5; a += n * (0.05 + sin(w0 * (1.5 + 4 * w) - j * 0.9) * (0.018 + 0.07 * w)); z += n * sin(w0 * (1.1 + 3.4 * w) - j * 1.1 + 1) * (0.022 + 0.05 * w); } /* the lower half hangs free */ turn(R[q], 0, max(a + pit * stiff, -0.15), z + rol * stiff); { const y0 = atan2(hd[6], hd[8]); turn(T1, y0, 0, 0); mul(T2, T1, R[q]); if (cr) mul(R[q], CI, T2); else R[q].set(T2); } write(P, q); } }
    if (!loose?.hair) { let a0 = 0, z0 = 0; for (let j = 0; j < 3; j++) { const q = I['t' + (j + 1)], l = 1 + j * 0.8, a = swing(Q, 16 + j * 2, drag * 1.5 * l + sin(w0 * (L.bob || 1.6) * 0.9 - j * 0.9) * 0.05 * l, 30 - j * 6, h, 0.35), z = swing(Q, 17 + j * 2, (-dside * 1.5 - tw * 0.8) * l + sin(w0 * 1.2 - j * 1.1 + 2) * 0.05 * l, 28 - j * 6, h, 0.35); child(q); turn(R[q], 0, a, z); if (sq > 0) X[q][1] += sq * 0.06; write(P, q); } }
    if (loose?.away) { P.stow = (P.stow || 0) + ((cr ? 1 : 0) - (P.stow || 0)) * min(1, dt * 9); const k = P.stow > 0.98 ? 0 : 1 - P.stow; loose.away.forEach(([n], j) => { const b = I[n], q = I[AWAY[j]]; child(q, b); R[q].set(R[b]); write(P, q, k, k, k); }); } else { child(I.x1); R[I.x1].set(R[I.chest]); write(P, I.x1); child(I.x2); R[I.x2].set(R[I.chest]); write(P, I.x2); }
    // 9 the face
    P.blink -= dt; if (P.blink < 0) P.blink = 1.8 + ((P.slot * 7 + floor(P.life * 13)) % 17) * 0.24; let face = P.face || P.look_ || 'open'; if (P.says) face = sin(P.life * 19 + sin(P.life * 7) * 2) > -0.15 ? 'talk' : (face === 'talk' ? 'open' : face); if (K.parts) mimic(P, face, dt, big, sq); const FC = FACES[L.face]; if (FC) { if (P.blink < 0.11 && !['shut', 'happy'].includes(face)) face = 'shut'; const i = FC.cells[face] ?? 0; M[at0 + DATA + 11] = (i % FC.n) * FC.w; M[at0 + DATA + 15] = floor(i / FC.n) * FC.h; }
    M[at0 + DATA + 7] = P.glow_ * (L.floats ? 1 : 1) * (P.flick ?? 1);
  }

  // ---------------------------------------------------------------- somebody new
  function make(kind, { variant = 0, size = 1 } = {}) {
    if (kind === 'dragon') { const d = dragons.make({ variant, size }); d.list = all; all.push(d); return d; }
    if (!LOOKS[kind]) kind = 'visitor'; const each = LOOKS[kind].each, kindKey = keyOf(kind, variant); D.lot(kindKey); const L = { ...LOOKS[kind], ...(each?.[variant % each.length] || {}) }, K = body(kindKey), set = L.sets[(kind === 'visitor' ? floor(variant / 4) : variant) % L.sets.length], own = kind === 'visitor' ? L.skin[variant % 4] : null;
    const P = { stage: D.group, kind, kindKey, variant, L, K, size, slot: D.slot(), x: 0, y: 0, z: 0, yaw: 0, co: 1, si: 0, px: 0, py: 0, pz: 0, vx: 0, vz: 0, fw: 0, on: true, seen: false, d: 0, shown: 1, glow_: L.glow ?? 0.85, g: new Float64Array(NG), c: new Float64Array(NG), v: new Float64Array(NG), quick: 1, move: 'idle', was: 'idle', t: 0, end: 0, then: null, speed: 1, life: D.stat.near + all.length * 2.7, beat: 0, seat: 0.46, knees: 0, tuck: 0, dangle: kindKey === 'visitor2', F: [{ t: -1 }, { t: -1 }], FT: [[0, 0, 0], [0, 0, 0]], hands: [[0, 0, 0], [0, 0, 0]], held: [!!L.right, !!L.left], sleeve: { p: new Float64Array(4), v: new Float64Array(4), x: [0, 0], z: [0, 0], h: [0, 0] }, hang: { p: new Float64Array(24), v: new Float64Array(24) }, lastYaw: 0, blink: 1 + all.length * 0.37 % 3, eye: null, look_: 'open', says: false, fresh: true, born: true, age: 0, reach: (L.tall || 1.7) / 1.7 };
    P.height = (L.tall || 1.7) * size; const rows = D.rows, o = P.slot * ROW * 4; rows.fill(0, o, o + ROW * 4);
    const tones = own ? [own[0], set[3 + (variant % 4 === 3 ? 0 : 0)] || own[1], set[0], set[1], set[2], own[2], '#ffffff', '#E2A93F'] : [...set]; if (L.hair) tones[1] = L.hair; if (own) tones[1] = own[1][floor(variant / 4) % own[1].length]; tones.slice(0, 8).forEach((h, i) => { c3.set(h); rows[o + DATA + i * 4] = c3.r; rows[o + DATA + i * 4 + 1] = c3.g; rows[o + DATA + i * 4 + 2] = c3.b; }); { const q = L.soul?.[variant % L.soul.length] || ['#ffffff', 1]; c3.set(q[0]); rows.set([c3.r, c3.g, c3.b, q[1]], o + DATA + 36); }
    Object.assign(P, {
      stay(on = true) { P.seated = !!on; return P; }, laid(f) { K.lap ||= legs_(K.key, K); return f(P, D, I); }, // work on the dress before somebody is lifted (carry_pose.js)
      set(x, y, z, yaw) { if (P.born || hypot(x - P.x, z - P.z) > 1.6 || abs(y - P.y) > 1.6) { P.px = x; P.pz = z; P.vx = P.vz = 0; P.born = false; P.x = x; P.y = y; P.z = z; if (yaw !== undefined) { P.yaw = P.lastYaw = yaw; } P.co = cos(P.yaw); P.si = sin(P.yaw); plant(P); P.hang.v.fill(0); } P.x = x; P.y = y; P.z = z; if (yaw !== undefined) P.yaw = yaw; return P; },
      play(m, { once = false, then = null, speed = 1 } = {}) { if (m === P.move && !once && !P.end) { P.speed = speed; return P; } if (once) { if (!P.end) P.was = P.move; P.end = LONG[m] || 1.8; P.then = then; } else { P.end = 0; P.then = null; } P.move = m; P.t = 0; P.speed = speed; P.held[0] = !!L.right; P.held[1] = !!L.left; return P; },
      look(x, y, z) { P.eye = x === null || x === undefined ? null : typeof x === 'object' ? [x.x, x.y, x.z] : [x, y, z]; return P; }, fade(k) { P.shown = clamp(k, 0, 1); return P; }, glow(k) { P.glow_ = k * (L.glow ?? 0.85); return P; }, mood(m) { P.look_ = m || 'open'; return P; }, talk(on = true) { P.says = !!on; return P; }, wrap() { return P; }, show(on = true) { P.on = !!on; return P; }, update() {},
      at(n) { const s = P.size, q = n === 'handR' ? P.hands[0] : n === 'handL' ? P.hands[1] : null, h = P.spot || [0, K.REST[I.head][1], 0], up = { head: 0.42, face: 0.10, chest: -0.12, braid: 0.02 }[n] ?? 0; const [x, y, z] = q || [h[0], h[1] + up * K.up, h[2] + (n === 'face' ? 0.12 : n === 'braid' ? -0.14 : 0)], c = P.cradle; if (c && P.hip0) { const a = x - P.hip0[0], b = y - P.hip0[1], d = z - P.hip0[2], r = c.r; return { x: c.x + s * (r[0] * a + r[3] * b + r[6] * d), y: c.y + s * (r[1] * a + r[4] * b + r[7] * d), z: c.z + s * (r[2] * a + r[5] * b + r[8] * d) }; } return { x: P.x + s * (P.co * x + P.si * z), y: P.y + s * y, z: P.z + s * (-P.si * x + P.co * z) }; },
      row: () => D.rows.subarray(P.slot * ROW * 4, (P.slot + 1) * ROW * 4), // the bones of this one, 41 x 16 numbers, after an update (snow/people.js)
      remove() { const i = all.indexOf(P); if (i < 0) return; all.splice(i, 1); D.drop(P.slot); P.on = false; },
      tick(dt) { pose(P, dt); P.spot = [...X[I.head]]; if (P.cradle) P.hip0 = [...X[0]]; }, again() { P.tick(0); D.touch(); }, // moved after the others were drawn (carry.js)
    }); P.set(0, 0, 0, 0); P.born = true; all.push(P); return P;
  }
  const dragons = D.extras.folk.dragon ? createDragons({ D, w, look }) : { make() { return null; }, update() {}, frame() {}, dispose() {} }; // a pack of its own may have no dragon

  // ---------------------------------------------------------------- the long braid that carries you
  const braids = new Set();
  function braid({ x, y, z, length = 11, out = [0, 0, 1], colour = '#BE7E48', ribbon = '#C8402E' }) {
    const q = D.parts.plait, n = Math.ceil(length / 0.5), nb = n + 1, V = q.v * n, g = new THREE.BufferGeometry(), P = new Float32Array(V * 3), N = new Int8Array(V * 4), U = new Uint16Array(V * 2), C = new Uint8Array(V * 4), J = new Uint8Array(V * 4), W = new Uint8Array(V * 4), J2 = new Uint32Array(q.f * 3 * n); c3.set(colour); const dye = c3.clone(), red = new THREE.Color(ribbon);
    for (let i = 0; i < n; i++) { const thin = k => 1.15 - 0.55 * (k / n) ** 1.6; for (let j = 0; j < q.v; j++) { const o = i * q.v + j, t = clamp(-q.P[j * 3 + 1] / 0.5, 0, 1), s = thin(i + t), tie = i % 4 === 3 && t > 0.72 && t < 0.98; P[o * 3] = q.P[j * 3] * s * (tie ? 0.86 : 1); P[o * 3 + 1] = q.P[j * 3 + 1] - i * 0.5; P[o * 3 + 2] = q.P[j * 3 + 2] * s; N.set(q.N.subarray(j * 4, j * 4 + 4), o * 4); U.set(q.U.subarray(j * 2, j * 2 + 2), o * 2); const c = tie ? red : dye; const a = q.C[j * 4] / 255; C.set([255 * min(1, c.r ** 0.5 * 0 + c.r * a), 255 * min(1, c.g * a), 255 * min(1, c.b * a), 204], o * 4); J.set([i, i + 1, 0, 0], o * 4); W.set([Math.round((1 - t) * 255), 255 - Math.round((1 - t) * 255), 0, 0], o * 4); } for (let j = 0; j < q.f * 3; j++) J2[i * q.f * 3 + j] = q.I[j] + i * q.v; }
    for (const [a, d, s, no] of [['position', P, 3], ['normal', N, 4, true], ['uv', U, 2, true], ['color', C, 4, true], ['skinIndex', J, 4], ['skinWeight', W, 4, true]]) g.setAttribute(a, new THREE.BufferAttribute(d, s, no)); g.setIndex(new THREE.BufferAttribute(J2, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y - length / 2, z), length);
    const bones = Array.from({ length: nb }, () => new THREE.Bone()), sk = new THREE.Skeleton(bones, bones.map((_, i) => new THREE.Matrix4().makeTranslation(0, i * 0.5, 0))), mesh = new THREE.SkinnedMesh(g, look.toon({ kind: 'hair', map: D.map, vertexColors: true, rim: 0.7 })); for (const b of bones) mesh.add(b); mesh.bind(sk, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'folk braid'; group.add(mesh);
    // a rope: every point falls and stays half a metre from the one above it
    const p = Array.from({ length: nb }, () => new THREE.Vector3(x, y, z)), old = p.map(v => v.clone()), h = { k: 0, want: 0, load: 0, wall: 0.16 }, A = new THREE.Vector3(...out).normalize(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), Xa = new THREE.Vector3(), m4 = new THREE.Matrix4();
    let t = 0; const step = dt => {
      t += dt; h.k += clamp(h.want - h.k, -dt * 0.8, dt * 0.5); h.out = h.k * length; const on = h.k * (nb - 1), hold = nb - 1 - on, d2 = min(dt, 0.033) ** 2; mesh.visible = h.k > 0.004; if (!mesh.visible) return; // hold: so many joints are still inside
      for (let i = 0; i < nb; i++) { const v = p[i], o = old[i]; if (i <= hold + 0.001 && hold > 0) { const u = (i - hold) * 0.5; v.set(x, y, z).addScaledVector(A, max(u, -0.4)); o.copy(v); continue; } if (i === 0) { v.set(x, y, z); o.copy(v); continue; } const vx = (v.x - o.x) * 0.985, vy = (v.y - o.y) * 0.985, vz = (v.z - o.z) * 0.985; o.copy(v); v.x += vx + sin(t * 0.9 + i * 0.25) * 0.22 * d2 * (1 - h.load); v.y += vy - 9.8 * d2; v.z += vz + cos(t * 0.7 + i * 0.2) * 0.22 * d2 * (1 - h.load); }
      for (let j = 0; j < 14; j++) { for (let i = 1; i < nb; i++) { if (i <= hold && hold > 0) continue; const a = p[i - 1], b = p[i], l = Y.subVectors(b, a).length() || 1, e = (l - 0.5) / l; if (i === 1 || (i - 1 <= hold && hold > 0)) b.addScaledVector(Y, -e); else { a.addScaledVector(Y, e * 0.5); b.addScaledVector(Y, -e * 0.5); } } for (let i = 1; i < nb; i++) { const q2 = p[i], s = (q2.x - x) * A.x + (q2.z - z) * A.z; if (q2.y < y - 0.1 && s < h.wall) { q2.x += A.x * (h.wall - s); q2.z += A.z * (h.wall - s); } } }
      for (let i = 0; i < nb; i++) { Y.subVectors(p[max(0, i - 1)], p[min(nb - 1, i + 1)]).normalize(); if (Y.lengthSq() < 0.5) Y.set(0, 1, 0); Z.copy(A).addScaledVector(Y, -A.dot(Y)); if (Z.lengthSq() < 0.01) Z.set(0, 1, 0); Z.normalize(); Xa.crossVectors(Y, Z); const s = i < hold - 0.6 ? 0.0001 : 1; bones[i].matrixAutoUpdate = false; bones[i].matrix.makeBasis(Xa, Y, Z).scale(Y.set(s, s, s)).setPosition(p[i]); }
    };
    Object.assign(h, { down(k) { h.want = clamp(k, 0, 1); return h; }, now(k) { h.want = h.k = k; h.out = k * length; for (let i = 0; i < nb; i++) { p[i].set(x, y, z).addScaledVector(A, min(h.wall + 0.02, i * 0.5)); p[i].y -= max(0, i - (1 - k) * (nb - 1)) * 0.5; old[i].copy(p[i]); } return h; }, point(m) { const j = clamp((1 - h.k) * (nb - 1) + m / 0.5, 0, nb - 1.001), i = floor(j), f = j - i; return { x: p[i].x + (p[i + 1].x - p[i].x) * f, y: p[i].y + (p[i + 1].y - p[i].y) * f, z: p[i].z + (p[i + 1].z - p[i].z) * f }; }, pull(k) { h.load = clamp(k, 0, 1); return h; }, step, remove() { braids.delete(h); mesh.removeFromParent(); g.dispose(); sk.dispose(); } }); h.out = h.k * length; braids.add(h); // (a plain number: a getter made here kept the whole old world in memory after a flight)
    return h;
  }

  // ---------------------------------------------------------------- once a picture
  const cut = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(), eye = new THREE.Vector3(); let lit = 0;
  const F = { group, D, all, make, braid, light: null, stat: D.stat, kinds: KINDS, update(dt) {
    dt = min(0.1, max(dt, 0)); const cam = w.camera; cam.getWorldPosition(eye); cut.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); lit -= dt; const lamp = lit < 0; if (lamp) lit = 0.2; const rows = D.rows;
    for (const P of all) {
      const h = P.height * 0.5; P.d = hypot(P.x - eye.x, P.y + h - eye.y, P.z - eye.z); ball.center.set(P.mx ?? P.x, (P.my ?? P.y + h), P.mz ?? P.z); ball.radius = P.wide || h * 1.25; P.seen = P.on && P.shown > 0.01 && cut.intersectsSphere(ball); P.age += dt;
      const every = !P.on ? 1e9 : !P.seen ? 0.2 : P.d > 40 ? 0.12 : P.d > 24 ? 0.05 : P.d > 11 && F.all.length > 6 ? 0.03 : 0; if (P.age >= every || P.fresh) { const q = min(P.age, 0.2); if (q > 0) { const e = 1 - exp(-q * 14), vx = (P.x - P.px) / q, vz = (P.z - P.pz) / q; P.vx += (vx - P.vx) * e; P.vz += (vz - P.vz) * e; P.px = P.x; P.pz = P.z; } P.tick(max(q, 1e-4)); P.age = 0; }
      const o = P.slot * ROW * 4 + DATA; rows[o + 3] = P.shown * (P.close || P.d < 2 ? clamp((P.d - 0.55) / 0.5, 0.12, 1) : 1); if (lamp && F.light) { const l = F.light(P.x, P.y + h, P.z); P.indoors = !!l && l[3] > 0.5; for (let i = 0; i < 4; i++) rows[o + 32 + i] = l ? l[i] : 0; }
    }
    for (const b of braids) b.step(dt); D.frame(all, eye);
  }, dispose() { for (const b of [...braids]) b.remove(); for (const a of [...all]) a.remove(); dragons.dispose?.(); D.dispose(); bodies.clear(); } };
  return F;
}
