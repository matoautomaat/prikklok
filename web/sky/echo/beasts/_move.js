// ECHO ISLES: how a creature moves. No clips: a pose is worked out for every picture from what it does (walk, look, an action
// made of key poses), feet are placed on the ground and stay there, and what hangs loose swings after it.
//
// Bones (the pack gives name, parent, place at rest; all axes as the world: +z = nose, +y = up, +x = its left):
//   hips spine chest neck head jaw · legs f/h (crab: a b c d) + l/r + 1 2 3 (upper, lower, foot), the foot last · arms and claws pl1 pl2 pl3
//   ear_l ear_l2 .. · tail1 .. · wings wl1 wl2 wl3 · body of a serpent b1 .. · x_ = anything else that hangs loose
//   what keeps turning (a pinwheel, a water wheel) says so: turn: { x_wheel: [axis, degrees a second, degrees a metre walked] }, axis = 'x' 'y' 'z' or [x, y, z]
// A pose is a row of numbers (CH). Places in sizes of the creature, turns in degrees; + is forward, up, out:
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';

export const CH = ('up fwd side spin tip roll ' // the whole creature: up in the air, forward, aside, turned round, tumbling, rolled over
  + 'y z x pitch yaw lean bend twist tilt ' // the trunk above its feet; bend twist tilt = the chest against the hips
  + 'np ny nr hp hy hr jaw open ear earo earl earr tail taily tailc sq ' // neck, head (down +), mouth, ears (forward +, apart +), tail (up +, aside, curl), squash
  + 'flx fly flz flp frx fry frz frp hlx hly hlz hlp hrx hry hrz hrp ' // feet against where they stand
  + 'alp als ale arp ars are w wf wt glow lid wide ' // arms (forward, out, elbow), wings (up, folded, twisted), glow, lids shut, eyes wide
  + 'race ' // what keeps turning (`turn` of a form): so many rounds a second on top of its own pace
  + 'clx cly clz').split(' '); // what the right hand holds (the bone x_club of a form with `pole`): tipped forward, turned round its own length, tipped outward, all against the chest
const C = Object.fromEntries(CH.map((k, i) => [k, i])), N = CH.length, D = Math.PI / 180, TAU = Math.PI * 2;
const PAIR = { fx: ['flx', 'frx', -1], fy: ['fly', 'fry', 1], fz: ['flz', 'frz', 1], fp: ['flp', 'frp', 1], hx: ['hlx', 'hrx', -1], hfy: ['hly', 'hry', 1], hz: ['hlz', 'hrz', 1], hfp: ['hlp', 'hrp', 1], ap: ['alp', 'arp', 1], as: ['als', 'ars', 1], ae: ['ale', 'are', 1] }; // both sides at once; x = apart
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, soft = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, frac = x => x - Math.floor(x);
const EASE = { io: k => k * k * (3 - 2 * k), out: k => 1 - (1 - k) ** 3, in: k => k * k * k, lin: k => k, back: k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2, snap: k => 1 - (1 - k) ** 6 };

// ------------------------------------------------------------------ actions
// { dur, at, keys: [[seconds, { channel: value }, ease], ...], hold, loop: [from, to], blend, mood, still }
// A channel moves only between the keys that name it; it starts at 0 and, unless the action holds, ends at 0.
export function compile(a) {
  if (a.tracks) return a; const tr = new Map(), end = a.dur ?? a.keys.at(-1)[0];
  const put = (k, t, v, e) => { const i = C[k]; if (i === undefined) throw new Error(`beasts: no channel ${k}`); let q = tr.get(i); if (!q) tr.set(i, q = { i, t: [0], v: [0], e: [EASE.io] }); if (t === 0) { q.v[0] = v; return; } q.t.push(t); q.v.push(v); q.e.push(EASE[e] || EASE.io); };
  for (const [t, p, e] of a.keys) for (const k in p) if (PAIR[k]) { const [l, r, s] = PAIR[k]; put(l, t, p[k], e); put(r, t, p[k] * s, e); } else put(k, t, p[k], e);
  for (const q of tr.values()) if (!a.hold && !a.loop && q.t.at(-1) < end) { q.t.push(end); q.v.push(0); q.e.push(EASE.io); }
  return Object.assign(a, { tracks: [...tr.values()], dur: end });
}
export function sample(a, t, out, k = 1) {
  if (a.loop && t > a.loop[1]) t = a.loop[0] + (t - a.loop[0]) % (a.loop[1] - a.loop[0]);
  for (const q of a.tracks) { const T = q.t, n = T.length; let j = 1; while (j < n && T[j] < t) j++; if (j >= n) out[q.i] += q.v[n - 1] * k; else out[q.i] += mix(q.v[j - 1], q.v[j], q.e[j]((t - T[j - 1]) / Math.max(1e-4, T[j] - T[j - 1]))) * k; }
}

// ------------------------------------------------------------------ turning, in plain rows of numbers
const qa = new Float64Array(4), qb = new Float64Array(4), va = new Float64Array(3), vb = new Float64Array(3), vc = new Float64Array(3), vd = new Float64Array(3);
function euler(o, x, y, z) { // degrees; first z, then x, then y
  x *= D / 2; y *= D / 2; z *= D / 2; const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z);
  o[0] = b * c * e + a * d * f; o[1] = a * d * e - b * c * f; o[2] = a * c * f - b * d * e; o[3] = a * c * e + b * d * f; return o;
}
function mul(o, i, a, j, b, k) { const x = a[j], y = a[j + 1], z = a[j + 2], w = a[j + 3], p = b[k], q = b[k + 1], r = b[k + 2], s = b[k + 3]; o[i] = x * s + w * p + y * r - z * q; o[i + 1] = y * s + w * q + z * p - x * r; o[i + 2] = z * s + w * r + x * q - y * p; o[i + 3] = w * s - x * p - y * q - z * r; }
function rot(o, q, i, x, y, z) { const a = q[i], b = q[i + 1], c = q[i + 2], d = q[i + 3], s = 2 * (b * z - c * y), t = 2 * (c * x - a * z), u = 2 * (a * y - b * x); o[0] = x + d * s + b * u - c * t; o[1] = y + d * t + c * s - a * u; o[2] = z + d * u + a * t - b * s; return o; }
function between(o, a, b) { // the shortest turn from direction a to b
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + 1; if (d < 1e-5) { o[0] = 0; o[1] = -a[2]; o[2] = a[1]; o[3] = 0; } else { o[0] = a[1] * b[2] - a[2] * b[1]; o[1] = a[2] * b[0] - a[0] * b[2]; o[2] = a[0] * b[1] - a[1] * b[0]; o[3] = d; }
  const l = 1 / (Math.sqrt(o[0] * o[0] + o[1] * o[1] + o[2] * o[2] + o[3] * o[3]) || 1); o[0] *= l; o[1] *= l; o[2] *= l; o[3] *= l; return o;
}
const unit = v => { const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1e-9; v[0] /= l; v[1] /= l; v[2] /= l; return l; };

// ------------------------------------------------------------------ the bones of one form, the same for everybody of that form
const LOOSE = { // how things swing when a creature does not say it: [stiff, drag, weight, wind, most degrees]
  ear: [2.6, 0.2, 0.05, 0.25, 34], tail: [1.7, 0.18, 0.12, 0.2, 40], w: [3.2, 0.24, 0.02, 0.1, 22], x_: [1.1, 0.2, 0.25, 0.5, 46], b: [1.4, 0.24, 0, 0.1, 26] };
export function rigOf(form) {
  const B = form.bones, n = B.length, by = {}, par = new Int8Array(n), P = new Float32Array(n * 3), L = new Float32Array(n * 3); B.forEach(([k, p, x, y, z], i) => { by[k] = i; par[i] = p; P.set([x, y, z], i * 3); });
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) L[i * 3 + k] = P[i * 3 + k] - (par[i] < 0 ? 0 : P[par[i] * 3 + k]);
  const at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(...a), legs = [];
  for (const g of 'fhabcd') for (const s of 'lr') {
    const a = by[`${g}${s}1`]; if (a === undefined) continue; const chain = [1, 2, 3].map(i => by[`${g}${s}${i}`]).filter(i => i !== undefined), c = chain.at(-1), b = chain.length > 2 ? chain[1] : -1, A = at(a), F = at(c);
    const leg = { g, s: s === 'l' ? 1 : -1, a, b, c, par: par[a], pad: [F[0], 0, F[2] + (form.pad?.[g] ?? form.pad?.all ?? 0)], ankle: [0, 0, 0], l1: 0, l2: 0, pole: [0, 0, 0], ab: null, bc: null };
    leg.ankle = sub(F, leg.pad); if (b >= 0) { const Q = at(b); leg.ab = sub(Q, A); leg.bc = sub(F, Q); leg.l1 = len(leg.ab); leg.l2 = len(leg.bc); const ac = sub(F, A), k = (leg.ab[0] * ac[0] + leg.ab[1] * ac[1] + leg.ab[2] * ac[2]) / (len(ac) ** 2 || 1); leg.pole = leg.ab.map((x, i) => x - ac[i] * k); if (len(leg.pole) < 0.02 * leg.l1 || form.knee?.[g]) leg.pole = [0, 0, form.knee?.[g] ?? (g === 'f' ? -1 : 1)]; } else { leg.ab = sub(F, A); leg.l1 = len(leg.ab); }
    legs.push(leg);
  }
  const loose = []; // what swings, from the root of a chain to its end
  B.forEach(([k], i) => {
    const w = form.turn?.[k]; if (w) { const [a, pace = 0, way = 0] = w, v = typeof a === 'string' ? ['x', 'y', 'z'].map(q => q === a ? 1 : 0) : a, l = len(v); loose.push({ i, axis: v.map(x => x / l), pace, way }); return; } // it stands in this row because it comes after what it hangs on
    const kind = k.startsWith('x_') ? 'x_' : /^ear/.test(k) ? 'ear' : /^tail/.test(k) ? 'tail' : /^b\d/.test(k) ? 'b' : /^w[lr][23]/.test(k) ? 'w' : null, o = form.loose?.[k]; if (o === false || !kind && !o) return;
    const [stiff, drag, g, wind, max] = LOOSE[kind || 'x_'], kid = B.findIndex(b => b[1] === i), tip = o?.tip || form.tips?.[k] || (kid >= 0 ? sub(at(kid), at(i)) : kind === 'ear' ? [0, 0.12, -0.02] : [L[i * 3] || 0, L[i * 3 + 1] || -0.05, L[i * 3 + 2] || 0]), l = len(tip) || 0.05;
    loose.push({ i, dir: tip.map(x => x / l), len: Math.max(0.04, l), stiff, drag, g, wind, felt: 0.4, ph: loose.length * 1.7, ...o, max: (o?.max ?? max) * D });
  });
  const leg = Math.max(0.05, ...legs.map(l => P[l.a * 3 + 1])), chest = by.chest ?? by.spine ?? by.hips, mid = [0, (P[by.hips * 3 + 1] + P[chest * 3 + 1]) / 2 - P[by.hips * 3 + 1], (P[by.hips * 3 + 2] + P[chest * 3 + 2]) / 2 - P[by.hips * 3 + 2]];
  const row = re => B.map(([k], i) => re.test(k) ? i : -1).filter(i => i >= 0);
  return { n, by, par, P, L, legs, loose, leg, mid, tail: row(/^tail\d/), body: row(/^b\d/), earl: row(/^ear_l/), earr: row(/^ear_r/), wl: row(/^wl\d/), wr: row(/^wr\d/), names: B.map(b => b[0]) };
}

// ------------------------------------------------------------------ the skeleton of one creature: only a row of matrices
export class Frame extends THREE.Skeleton {
  constructor(n) { super(new Array(n).fill(undefined)); this.fresh = true; }
  update() { if (this.fresh && this.boneTexture) { this.fresh = false; this.boneTexture.needsUpdate = true; } }
}

const PHASE = { walk: { hl: 0, fl: 0.25, hr: 0.5, fr: 0.75 }, trot: { hl: 0, fl: 0.5, hr: 0.5, fr: 1 }, bound: { hl: 0, fl: 0.55, hr: 0.1, fr: 0.65 }, hop: { hl: 0, hr: 0.03, fl: 0.5, fr: 0.56 }, two: { hl: 0, hr: 0.5 }, both: { hl: 0, hr: 0.02 },
  crab: { al: 0, br: 0.05, cl: 0.1, dr: 0.02, ar: 0.5, bl: 0.55, cr: 0.6, dl: 0.52, fl: 0, fr: 0.5, hl: 0.5, hr: 1 } };

export function createMover(form, rig, seed) {
  const { n, by, par, P, L, legs, loose } = rig, G = form.gait || {}, S = form.size, gq = new Float64Array(n * 4), gp = new Float64Array(n * 3), lr = new Float64Array(n * 3), sc = new Float64Array(n).fill(1);
  const pose = new Float32Array(N), act = new Float32Array(N), carry = new Float32Array(N), feet = legs.map(() => ({ x: 0, y: 0, z: 0, p: 0, sx: 0, sz: 0, sw: -1 }));
  const wx = new Float64Array(4), wq = new Float64Array(4), tips = loose.map(() => new Float64Array(6)); let R = seed * 7919 + 11; const dice = () => (R = (R * 16807) % 2147483647) / 2147483647;
  const spun = new Float64Array(loose.length), M = { pose, act, carry, spun, phase: dice(), v: 0, vx: 0, vz: 0, turn: 0, going: 0, lean: 0, push: 0, fresh: true, t: dice() * 20, kind: G.type || 'quad', gaze: { on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, ex: 0, ey: 0, hold: 1 + dice() * 2 }, head: [0, form.h * 0.8, 0], twitch: 1 + dice() * 3, calmness: 1, flap: dice(), ox: 0, oy: 0, oz: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, wide: 0, lid: 0 };
  const add = (k, x, y = 0, z = 0) => { const i = by[k]; if (i !== undefined) { lr[i * 3] += x; lr[i * 3 + 1] += y; lr[i * 3 + 2] += z; } };

  // ------------------------------ the feet: they stand on the ground that passes under the creature, and step in turn
  function walk(dt, gx, gz, dyaw) {
    const h = rig.leg, v = M.v, Fr = v * v / (9.8 * h), long = Math.max(h * 0.5, (G.stride ?? 1.12) * h * 2.3 * Math.pow(Math.max(Fr, 0.004), 0.3)) * (M.kind === 'hop' || M.kind === 'both' ? 1.75 : 1), on = v > 0.05;
    let duty = clamp((M.kind === 'two' ? 0.64 : 0.68) - 0.17 * Math.sqrt(Fr), 0.3, 0.68); if (M.kind === 'hop' || M.kind === 'both') duty = 0.34; duty = Math.min(duty, 1.25 * h / long);
    const dp = on ? Math.sqrt(gx * gx + gz * gz) / long : 0; M.phase = frac(M.phase + dp); M.going += ((on ? 1 : 0) - M.going) * Math.min(1, dt * (on ? 9 : 7));
    const w1 = soft(Fr, 0.2, 0.7), w2 = G.bound === false ? 0 : soft(Fr, 2.2, 4), A = PHASE.walk, B = PHASE.trot, E = PHASE.bound, one = PHASE[M.kind], lift = (G.lift ?? 1) * h * (0.16 + 0.12 * Math.min(2, Math.sqrt(Fr))), c = Math.cos(dyaw), s = Math.sin(dyaw), l = Math.max(v, 1e-4), tx = M.vx / l * long * duty / 2, tz = M.vz / l * long * duty / 2;
    let steps = 0; for (const f of feet) if (f.sw >= 0) steps++;
    legs.forEach((g, i) => {
      const f = feet[i], k = g.g + (g.s > 0 ? 'l' : 'r');
      if (f.sw < 0) { // it stands: the ground takes it along
        const x = g.pad[0] + f.x - gx, z = g.pad[2] + f.z - gz; f.x = x * c - z * s - g.pad[0]; f.z = x * s + z * c - g.pad[2]; f.y = 0; f.p *= Math.exp(-dt * 14);
        if (on) { const o = one ? one[k] ?? 0 : mix(mix(A[k], B[k], w1), E[k], w2), p = frac(M.phase + o); if (p >= duty && p < duty + (1 - duty) * 0.6) { f.sw = 0; f.sx = f.x; f.sz = f.z; steps++; } }
        else if (f.x * f.x + f.z * f.z > (0.13 * h + 0.012) ** 2 && steps < (legs.length > 4 ? 3 : 1)) { f.sw = 0; f.sx = f.x; f.sz = f.z; steps++; }
      } else {
        f.sw += on ? dp / (1 - duty) : dt / 0.19; const q = Math.min(1, f.sw), e = q * q * (3 - 2 * q), hx = on ? tx : 0, hz = on ? tz : 0;
        f.x = mix(f.sx, hx, e); f.z = mix(f.sz, hz, e); f.y = lift * (on ? 1 : 0.55) * Math.sin(Math.PI * Math.pow(q, 0.85)); f.p = (on ? 34 : 14) * Math.sin(Math.PI * Math.min(1, q * 1.25)) * (q < 0.8 ? 1 : 0) - (q > 0.72 ? 10 * (q - 0.72) / 0.28 : 0) * (on ? 1 : 0); if (q >= 1) { f.sw = -1; f.y = 0; }
      }
    });
    // the trunk goes with the feet
    const k = M.going, f = M.phase * TAU, sq = Math.min(1.6, Math.sqrt(Fr)), o = pose, bob = (G.bob ?? 1) * k * (M.soft ?? 1); // soft: somebody sits on it, so it rocks less
    if (M.kind === 'hop' || M.kind === 'both') { // a hop: press down, fly, come down on the front feet, the hind feet swing through
      const up = Math.sin(Math.PI * clamp((M.phase - 0.2) / 0.62, 0, 1)), high = (0.12 + 0.16 * Math.min(1.5, sq)) * bob * h / S; o[C.y] += up * high * 1.5 - (1 - up) * 0.05 * bob; for (const q of feet) if (q.sw >= 0) q.y += up * high * S * 0.75;
      const tip = Math.sin(f + 0.5) * (7 + 7 * Math.min(1, sq)) * bob * (M.kind === 'hop' ? 1 : 0.45); o[C.pitch] -= tip; o[C.bend] += Math.cos(f) * 8 * bob; o[C.hp] += tip * 0.75; o[C.np] -= Math.cos(f) * 4 * bob; o[C.ear] -= (up * 16 + sq * 12) * k; o[C.sq] += (up - 0.45) * 0.06 * bob; o[C.tail] += up * 10 * k; if (M.kind === 'both') { o[C.pitch] += 8 * sq * k; }
    } else if (M.kind === 'two') { // on two legs
      o[C.y] += (-Math.cos(2 * f) * 0.022 - 0.02 * sq + 0.028 * Math.max(0, sq - 0.6)) * bob; o[C.pitch] += (4 + 9 * sq) * k * (G.lean ?? 1); o[C.yaw] += Math.sin(f) * 7 * bob; o[C.lean] += Math.cos(f) * 3 * bob; o[C.twist] -= Math.sin(f) * 12 * bob; o[C.hy] += Math.sin(f) * 4 * bob; o[C.hp] -= (3 + 6 * sq) * k * (G.lean ?? 1);
      const a = (16 + 22 * Math.min(1.3, sq)) * k * (G.arms ?? 1), sw = Math.sin(f); o[C.alp] -= sw * a; o[C.arp] += sw * a; o[C.ale] += (18 + 34 * Math.min(1, sq)) * k * (G.arms ?? 1) + Math.max(0, -sw) * 14 * k; o[C.are] += (18 + 34 * Math.min(1, sq)) * k * (G.arms ?? 1) + Math.max(0, sw) * 14 * k; o[C.np] += Math.sin(2 * f) * (G.peck ?? 0) * k;
    } else if (M.kind === 'crab') { o[C.y] += Math.sin(2 * f) * 0.02 * bob; o[C.lean] += Math.sin(f) * 3 * bob; }
    else { // on four
      const g = w2; o[C.y] += (Math.cos(2 * f + 0.6) * 0.012 * (1 - g) + Math.sin(f - 0.9) * 0.05 * g) * bob; o[C.pitch] += (Math.sin(f + 0.4) * 9 * g + Math.sin(2 * f) * 0.8) * bob; o[C.lean] += Math.sin(f) * 2.2 * bob * (1 - g); o[C.yaw] += Math.cos(f) * 2.6 * bob * (1 - g); o[C.bend] -= Math.sin(f - 0.6) * 10 * g * bob; o[C.twist] -= Math.cos(f) * 3.4 * bob * (1 - g); o[C.hp] += (Math.sin(2 * f + 1) * 2.2 - Math.sin(f + 0.4) * 6 * g) * bob; o[C.np] += (sq * 5 + Math.sin(2 * f + 0.4) * 1.6) * k; o[C.tail] += sq * 8 * k; o[C.ear] -= sq * 13 * k; o[C.taily] += Math.sin(f) * 6 * k;
    }
  }
  // ------------------------------ in the air
  function fly(dt) {
    const v = M.v, k = M.going += ((v > 0.15 ? 1 : 0) - M.going) * Math.min(1, dt * 4), o = pose, a = (G.flap ?? 1) * (M.calm ?? 1), t = M.t; /* calm: somebody rides it and its wings do something else (echo/ride_move.js) */
    if (M.kind === 'slide') { // a slug: its sole (a second root bone, `foot`) stays flat on the ground; the body stretches, draws in and sways above it
      M.flap = frac(M.flap + dt * (0.22 + 0.5 * Math.min(1.4, v / S * 0.7)) * (G.beat ?? 1)); const p = M.flap * TAU, b = (G.bob ?? 1) * k, a1 = Math.sin(p), a2 = Math.sin(p - 1.1); o[C.sq] += a1 * 0.035 * b; o[C.z] += a1 * 0.014 * b; o[C.pitch] += a2 * 1.6 * b; o[C.np] += (6 - a1 * 7) * b; o[C.hp] -= (5 - a1 * 5) * b; o[C.lean] += Math.sin(p * 0.5) * 1.6 * b; o[C.ear] += Math.sin(p - 0.6) * 7 * b; o[C.taily] += Math.sin(p * 0.5 + 1) * 9 * b; o[C.x] += Math.sin(t * 0.8) * 0.006 * (1 - k);
      return; }
    if (M.kind === 'float') { const f = (0.42 + 0.34 * Math.min(1.5, v * 0.4)) * (G.beat ?? 1); M.flap = frac(M.flap + dt * f); const p = M.flap * TAU; wing(p, (15 + 9 * k) * a, 0.95, 5); o[C.y] += (-Math.cos(p - 0.5) * 0.05 + Math.sin(t * 0.9) * 0.05) * (G.bob ?? 1); o[C.pitch] += Math.sin(p) * 2.5 + 4 * k; o[C.hp] -= Math.sin(p) * 2; o[C.tail] += Math.sin(p - 1.2) * 9; o[C.taily] += Math.sin(t * 1.1) * 8; }
    else if (M.kind === 'flyer') { // beats, then glides
      const rest = k * soft(Math.sin(t * 0.8 + 2), 0.05, 0.4) * (G.glide ?? 1), f = mix(2.6, 1.9, k) * (G.beat ?? 1); M.flap = frac(M.flap + dt * f * (1 - 0.85 * rest)); const p = M.flap * TAU; wing(p, mix(38, 5, rest) * a, 0.7, mix(8, 0, rest)); o[C.w] += 8 * rest; o[C.y] += -Math.cos(p - 0.4) * 0.06 * (1 - rest) + Math.sin(t * 1.3) * 0.03; o[C.pitch] += mix(-24, 3, k) * (G.stand ?? 1); o[C.hp] += mix(20, -2, k) * (G.stand ?? 1); o[C.tail] += Math.sin(p + 1) * 4 * (1 - rest);
    } else { // a serpent swims: the wave runs from the head to the end
      const f = 0.32 + 0.3 * Math.min(1.6, v * 0.35); M.flap = frac(M.flap + dt * f); const p = M.flap * TAU, B = rig.body; for (let i = 0; i < B.length; i++) { const q = i / B.length, amp = (G.wave ?? 1) * (7 + 13 * q); lr[B[i] * 3 + 1] += Math.sin(p - i * 0.85) * amp + clamp(-M.turn * 6, -14, 14); lr[B[i] * 3] += Math.sin(p * 0.5 * 2 - i * 0.7 + 1.1) * amp * 0.45; } o[C.y] += Math.sin(p) * 0.05; o[C.yaw] += Math.sin(p + 0.8) * 5; o[C.hy] -= Math.sin(p + 0.8) * 4; o[C.pitch] += Math.sin(p + 2) * 3;
    }
  }
  function wing(p, amp, lag, twist) { for (const [W, s] of [[rig.wl, 1], [rig.wr, -1]]) for (let i = 0; i < W.length; i++) { const b = W[i] * 3; lr[b + 2] += s * Math.sin(p - i * lag) * amp * (i ? 0.75 : 1); lr[b] += Math.cos(p - i * lag) * twist; } }

  // ------------------------------ one picture. e: { dt, told speed, dx dz (what the root moved, in its own axes), dyaw, wind, yaw, qx.. }
  function step(dt, e) {
    const o = pose, by0 = by.hips; M.t += dt; o.fill(0); lr.fill(0); const t = M.t;
    let gx = e.dx, gz = e.dz; const told = e.told, fast = Math.sqrt(gx * gx + gz * gz) / dt; if (told > 0.05 && fast < told * 0.25) { gx = 0; gz = told * dt; } // walking on the spot
    const vx = gx / dt, vz = gz / dt, q = Math.min(1, dt * 12), was = M.v; M.vx += (vx - M.vx) * q; M.vz += (vz - M.vz) * q; M.v = Math.sqrt(M.vx * M.vx + M.vz * M.vz); if (M.v < 0.02) M.v = 0; M.turn += (clamp(e.dyaw / dt + e.turn * 0, -5, 5) - M.turn) * Math.min(1, dt * 7);
    M.push += (clamp((M.v - was) / dt, -12, 12) - M.push) * Math.min(1, dt * 6);
    if (legs.length) walk(dt, gx, gz, e.dyaw); else fly(dt);
    o[C.pitch] += clamp(M.push * 0.7, -7, 7); o[C.lean] += clamp(-M.turn * M.v * (legs.length ? 2.2 : M.kind === 'slide' ? 1.5 : 7), -26, 26) * (M.steep ?? 1); o[C.hy] += clamp(M.turn * 9, -24, 24) * M.going; // it leans into what comes
    // it lives: breath, weight from one leg to the other, a small twitch of an ear
    const slow = M.calmness, br = Math.sin(t * TAU * (form.breath ?? clamp(0.55 / Math.sqrt(S), 0.3, 0.8)) * slow), idle = 1 - M.going; o[C.y] += br * 0.006; o[C.bend] -= br * 0.9; o[C.np] += br * 0.8; if (legs.length) { o[C.x] += Math.sin(t * 0.9) * 0.012 * idle; o[C.lean] += Math.sin(t * 0.9) * 1.1 * idle; } o[C.taily] += Math.sin(t * 1.3 + 1) * 7 * idle * (G.wag ?? 1); o[C.tail] += Math.sin(t * 0.7) * 3;
    // where it looks: first the eyes, then the head
    const g = M.gaze; let wy = 0, wp = 0; if (g.on) { const x = g.x - M.head[0], y = g.y - M.head[1], z = g.z - M.head[2], l = Math.sqrt(x * x + z * z); wy = Math.atan2(x, z) / D; wp = clamp(-Math.atan2(y, l) / D, -48, 48); const far = Math.abs(wy); if (far > 105) wy *= Math.max(0, 1 - (far - 105) / 45); wy = clamp(wy, -78, 78); } else { g.hold -= dt; if (g.hold < 0) { g.hold = 1.2 + dice() * 3.4; g.wy = (dice() - 0.5) * 46 * (dice() > 0.35 ? 1 : 0); g.wp = (dice() - 0.6) * 16; } wy = g.wy || 0; wp = g.wp || 0; }
    const hk = Math.min(1, dt * (g.on ? 6 : 3)) * e.see; g.yaw += (wy - g.yaw) * hk; g.pitch += (wp - g.pitch) * hk; const ex = clamp((wy - g.yaw) / 26 + (g.on ? 0 : g.yaw / 60), -1, 1), ey = clamp((g.pitch - wp) / 22 - (g.on ? 0 : g.pitch / 50), -1, 1), ek = Math.min(1, dt * 22); g.ex += (ex - g.ex) * ek; g.ey += (ey - g.ey) * ek;
    const nk = by.neck !== undefined ? 0.45 : 0; o[C.ny] += g.yaw * nk * e.see; o[C.hy] += g.yaw * (0.92 - nk) * e.see; o[C.np] += g.pitch * nk * e.see; o[C.hp] += g.pitch * (0.9 - nk) * e.see; o[C.hr] -= g.yaw * 0.1 * e.see;
    M.twitch -= dt; if (M.twitch < 0) { M.twitch = 1.4 + dice() * 4.5; const s = loose.findIndex(l => rig.names[l.i] === (dice() > 0.5 ? 'ear_l' : 'ear_r')); if (s >= 0) { const T = tips[s], r = loose[s].len * 0.35; T[3] += (dice() - 0.5) * r; T[5] += r; } }
    // the action on top of it
    if (form.stance) for (const k in form.stance) o[C[k]] += form.stance[k]; const ck = Math.exp(-dt / (M.blend || 0.09)); for (let i = 0; i < N; i++) { carry[i] *= ck; o[i] += act[i] + carry[i]; }

    // ---------------------------- from the row of numbers to the bones
    const wxz = o[C.sq]; M.sy = 1 + wxz; M.sx = 1 - wxz * 0.45; M.ox = o[C.side] * S; M.oy = o[C.up] * S; M.oz = o[C.fwd] * S; M.rx = o[C.tip]; M.ry = o[C.spin]; M.rz = o[C.roll]; M.wide = o[C.wide]; M.lid = o[C.lid];
    add('hips', o[C.pitch], o[C.yaw], o[C.lean]); const two = by.spine !== undefined && by.chest !== undefined ? 0.5 : 1; add('spine', o[C.bend] * 0.5, o[C.twist] * 0.5, o[C.tilt] * 0.5); add(by.chest !== undefined ? 'chest' : 'spine', o[C.bend] * two, o[C.twist] * two, o[C.tilt] * two);
    if (by.neck !== undefined) add('neck', o[C.np], o[C.ny], o[C.nr]); else add('head', o[C.np], o[C.ny], o[C.nr]); add('head', o[C.hp], o[C.hy], o[C.hr]); add('jaw', o[C.jaw] + o[C.open] * 22);
    if (rig.earl.length) { add('ear_l', o[C.ear] + o[C.earl], 0, -o[C.earo]); add('ear_r', o[C.ear] + o[C.earr], 0, o[C.earo]); }
    for (let i = 0; i < rig.tail.length; i++) { const b = rig.tail[i] * 3; lr[b] += o[C.tail] * (i ? 0.35 : 1) + o[C.tailc]; lr[b + 1] += o[C.taily] * (i ? 0.6 : 1); }
    if (by.pl1 !== undefined) { const m = form.arm; add('pl1', -o[C.alp] * (m ? m[0] : 1), 0, o[C.als]); add('pr1', -o[C.arp] * (m ? m[1] : 1), 0, -o[C.ars]); add('pl2', -o[C.ale]); add('pr2', -o[C.are]); if (form.pole) add('x_club', o[C.arp] * (m ? m[1] : 1) + o[C.are] + o[C.clx], 0, o[C.ars] + o[C.clz]); } // the pole stays as it is while the arm goes up under it
    if (rig.wl.length) { const f = o[C.wf]; for (const [W, s] of [[rig.wl, 1], [rig.wr, -1]]) for (let i = 0; i < W.length; i++) { const b = W[i] * 3, F = form.fold?.[i]; lr[b] += o[C.wt] * (i ? 0.4 : 1); lr[b + 2] += s * o[C.w] * (i ? 0.3 : 1); if (F) { lr[b] += F[0] * f; lr[b + 1] += s * F[1] * f; lr[b + 2] += s * F[2] * f; } } }
    const br2 = 1 + br * 0.012 * (form.puff ?? 1); if (by.chest !== undefined) sc[by.chest] = br2; else if (by.spine !== undefined) sc[by.spine] = br2;

    if (M.bent) for (const [k, x, y, z] of M.bent) add(k, x * M.bend, y * M.bend, z * M.bend); // RIDE: what must make room while you sit on it (ride_seat.js, bent)

    // the trunk turns round its middle, not round its tail
    euler(qa, lr[by0 * 3], lr[by0 * 3 + 1], lr[by0 * 3 + 2]); rot(va, qa, 0, ...rig.mid); L0[0] = P[by0 * 3] + o[C.x] * S + rig.mid[0] - va[0]; L0[1] = P[by0 * 3 + 1] + o[C.y] * S + rig.mid[1] - va[1]; L0[2] = P[by0 * 3 + 2] + o[C.z] * S + rig.mid[2] - va[2];
    for (let i = 0; i < n; i++) bone(i);
    for (let j = 0; j < legs.length; j++) reach(legs[j], feet[j], o);
    swing(dt, e);
    const hb = (by.head ?? by.chest ?? by0) * 3; M.head[0] = gp[hb]; M.head[1] = gp[hb + 1]; M.head[2] = gp[hb + 2]; M.fresh = false;
  }
  const L0 = new Float64Array(3);
  function bone(i) { const p = par[i]; euler(qa, lr[i * 3], lr[i * 3 + 1], lr[i * 3 + 2]); if (p < 0) { gq.set(qa, i * 4); gp[i * 3] = i === by.hips ? L0[0] : P[i * 3]; gp[i * 3 + 1] = i === by.hips ? L0[1] : P[i * 3 + 1]; gp[i * 3 + 2] = i === by.hips ? L0[2] : P[i * 3 + 2]; return; } mul(gq, i * 4, gq, p * 4, qa, 0); if (form.pole && i === by.x_club && pose[C.cly]) { euler(qa, 0, pose[C.cly], 0); mul(gq, i * 4, gq, i * 4, qa, 0); } hang(i, p); }
  function hang(i, p) { rot(va, gq, p * 4, L[i * 3], L[i * 3 + 1], L[i * 3 + 2]); gp[i * 3] = gp[p * 3] + va[0]; gp[i * 3 + 1] = gp[p * 3 + 1] + va[1]; gp[i * 3 + 2] = gp[p * 3 + 2] + va[2]; }
  const point = (i, base, rest, dir) => { rot(va, gq, base * 4, rest[0], rest[1], rest[2]); unit(va); between(qa, va, dir); mul(gq, i * 4, qa, 0, gq, base * 4); }; // bone i as its base, then turned so that `rest` points along dir
  function reach(g, f, o) {
    const j = g.g === 'f' || g.g === 'h' ? C[`${g.g}${g.s > 0 ? 'l' : 'r'}x`] : -1, /* `clx` is the club, not the third leg of a crab */ X = f.x + (j < 0 ? 0 : o[j] * S), Y = f.y + (j < 0 ? 0 : o[j + 1] * S), Z = f.z + (j < 0 ? 0 : o[j + 2] * S), pitch = f.p + (j < 0 ? 0 : o[j + 3]), a = g.a * 3, c = g.c;
    euler(qb, pitch, 0, 0); rot(vb, qb, 0, ...g.ankle); const tx = g.pad[0] + X + vb[0], ty = Math.max(0, Y) + vb[1], tz = g.pad[2] + Z + vb[2]; hang(g.a, g.par);
    vc[0] = tx - gp[a]; vc[1] = ty - gp[a + 1]; vc[2] = tz - gp[a + 2]; const far = unit(vc);
    if (g.b < 0) point(g.a, g.par, g.ab, vc);
    else {
      const d = clamp(far, Math.abs(g.l1 - g.l2) * 1.03 + 1e-4, (g.l1 + g.l2) * 0.998), ca = clamp((g.l1 * g.l1 + d * d - g.l2 * g.l2) / (2 * g.l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca); rot(vd, gq, g.par * 4, g.pole[0], g.pole[1], g.pole[2]); const k = vd[0] * vc[0] + vd[1] * vc[1] + vd[2] * vc[2]; vd[0] -= vc[0] * k; vd[1] -= vc[1] * k; vd[2] -= vc[2] * k; unit(vd);
      const kx = (vc[0] * ca + vd[0] * sa) * g.l1, ky = (vc[1] * ca + vd[1] * sa) * g.l1, kz = (vc[2] * ca + vd[2] * sa) * g.l1; vb[0] = kx; vb[1] = ky; vb[2] = kz; unit(vb); point(g.a, g.par, g.ab, vb);
      const b = g.b * 3; gp[b] = gp[a] + kx; gp[b + 1] = gp[a + 1] + ky; gp[b + 2] = gp[a + 2] + kz; vb[0] = tx - gp[b]; vb[1] = ty - gp[b + 1]; vb[2] = tz - gp[b + 2]; unit(vb); point(g.b, g.a, g.bc, vb);
    }
    gp[c * 3] = tx; gp[c * 3 + 1] = ty; gp[c * 3 + 2] = tz; gq.set(qb, c * 4);
  }
  function wheel(l, s, i, p, dt) { // round and round: calmer when it sleeps, backwards when it walks backwards, and as fast as an action wants
    const a = spun[s] = (spun[s] + (l.pace * M.calmness + pose[C.race] * 360 + l.way * M.v * (M.vz < 0 ? -1 : 1)) * dt) % 360, h = a * D / 2, k = Math.sin(h); euler(qa, lr[i * 3], lr[i * 3 + 1], lr[i * 3 + 2]); mul(wq, 0, gq, p * 4, qa, 0); qb[0] = l.axis[0] * k; qb[1] = l.axis[1] * k; qb[2] = l.axis[2] * k; qb[3] = Math.cos(h); mul(gq, i * 4, wq, 0, qb, 0);
  }
  // ears, tails, ribbons: the end of each bone goes on when the bone stops, and is pulled back. In the axes of the world, so a turn is felt.
  function swing(dt, e) {
    const k60 = dt * 60, fresh = M.fresh || e.jump, w = e.q;
    for (let s = 0; s < loose.length; s++) {
      const l = loose[s], i = l.i, p = par[i], T = tips[s]; hang(i, p); if (l.axis) { wheel(l, s, i, p, dt); continue; } euler(qa, lr[i * 3], lr[i * 3 + 1], lr[i * 3 + 2]); mul(wq, 0, gq, p * 4, qa, 0); rot(va, wq, 0, l.dir[0], l.dir[1], l.dir[2]); rot(vb, w, 0, va[0], va[1], va[2]); // vb: where it wants to point, in the world
      if (e.simple) { gq.set(wq, i * 4); continue; }
      rot(vc, w, 0, gp[i * 3], gp[i * 3 + 1], gp[i * 3 + 2]); const ox = vc[0], oy = vc[1], oz = vc[2];
      if (fresh) { T[0] = T[3] = ox + vb[0] * l.len; T[1] = T[4] = oy + vb[1] * l.len; T[2] = T[5] = oz + vb[2] * l.len; }
      const cx = -e.mx * l.felt, cy = -e.my * l.felt, cz = -e.mz * l.felt; T[0] += cx; T[1] += cy; T[2] += cz; T[3] += cx; T[4] += cy; T[5] += cz; // the places count from the creature: what it moved, they stayed behind
      const keep = Math.pow(1 - l.drag, k60), gust = l.wind * (0.3 + 0.28 * Math.sin(M.t * 1.9 + l.ph * 0.6) + 0.16 * Math.sin(M.t * 5.3 + l.ph)) * dt * e.wk, h = l.len * 9; // short and long things swing alike
      for (let a = 0; a < 3; a++) { const v = (T[a] - T[a + 3]) * keep; T[a + 3] = T[a]; T[a] += v + vb[a] * l.stiff * h * dt * 0.8; } T[0] += e.wx * gust; T[2] += e.wz * gust; T[1] -= l.g * dt;
      vd[0] = T[0] - ox; vd[1] = T[1] - oy; vd[2] = T[2] - oz; unit(vd); const co = clamp(vd[0] * vb[0] + vd[1] * vb[1] + vd[2] * vb[2], -1, 1), cm = Math.cos(l.max);
      if (co < cm) { for (let a = 0; a < 3; a++) vc[a] = vd[a] - vb[a] * co; unit(vc); const sm = Math.sin(l.max); for (let a = 0; a < 3; a++) vd[a] = vb[a] * cm + vc[a] * sm; }
      T[0] = ox + vd[0] * l.len; T[1] = oy + vd[1] * l.len; T[2] = oz + vd[2] * l.len; between(qb, vb, vd); // turn in the world; back into the axes of the creature
      wx[0] = -w[0]; wx[1] = -w[1]; wx[2] = -w[2]; wx[3] = w[3]; mul(qa, 0, wx, 0, qb, 0); mul(qb, 0, qa, 0, w, 0); mul(gq, i * 4, qb, 0, wq, 0);
    }
  }
  function matrices(m) { // for the graphics card: every point of the resting shape to where its bone is now
    for (let i = 0; i < n; i++) {
      const q = i * 4, x = gq[q], y = gq[q + 1], z = gq[q + 2], w = gq[q + 3], s = sc[i], X = P[i * 3], Y = P[i * 3 + 1], Z = P[i * 3 + 2], o = i * 16;
      const a = (1 - 2 * (y * y + z * z)) * s, b = 2 * (x * y + z * w) * s, c = 2 * (x * z - y * w) * s, d = 2 * (x * y - z * w) * s, e = (1 - 2 * (x * x + z * z)) * s, f = 2 * (y * z + x * w) * s, g = 2 * (x * z + y * w) * s, h = 2 * (y * z - x * w) * s, k = (1 - 2 * (x * x + y * y)) * s;
      m[o] = a; m[o + 1] = b; m[o + 2] = c; m[o + 3] = 0; m[o + 4] = d; m[o + 5] = e; m[o + 6] = f; m[o + 7] = 0; m[o + 8] = g; m[o + 9] = h; m[o + 10] = k; m[o + 11] = 0; m[o + 12] = gp[i * 3] - a * X - d * Y - g * Z; m[o + 13] = gp[i * 3 + 1] - b * X - e * Y - h * Z; m[o + 14] = gp[i * 3 + 2] - c * X - f * Y - k * Z; m[o + 15] = 1;
    }
  }
  return Object.assign(M, { step, matrices, dice, feet, legs, gp, gq, reset() { M.fresh = true; carry.fill(0); act.fill(0); for (const f of feet) { f.x = f.z = f.y = f.p = 0; f.sw = -1; } M.v = M.vx = M.vz = M.turn = M.push = M.going = 0; } });
}
