// TABLE TENNIS: the bodies. One stance for everybody: what the match says about somebody (where he stands, when he strikes, which side) becomes hips, hands and
// feet in metres of the figure (x to its left, y up, z towards the table), as a dance says it (dances.js fresh()). Our own figures wear it through dance_body.js,
// the people of the restaurant through their own goals (crowd_body.js). Nothing of three.js in the upper half.
//   const S = createStance()      S.step(q, dt) -> S.P      q: { x, side, prep 0..1, u s since the stroke (below 0: before it), kind, ball: [x, y, z] in the figure, dive, mood 0|1|-1, moodT, n, toss, wait }
//   S.blade [3] where the bat points, S.face [3] where its rubber looks
import { fresh } from '../dances.js';
const { sin, cos, abs, min, max, PI, hypot, sign } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const unit = v => { const l = hypot(...v) || 1; return v.map(q => q / l); };
// a moment of a stroke: right hand, left hand, chest turned (to its left is plus), leaning, hips down, blade, face
const K = (R, L, tw, tip, y, blade, face, x = 0) => ({ R, L, tw, tip, y, blade: unit(blade), face: unit(face), x });
const READY = K([-0.20, 1.02, 0.30], [0.22, 1.00, 0.28], 0, 0.22, -0.10, [0.25, 0.62, 0.74], [0.35, 0.62, -0.7]);
const POSE = {
  fh: { back: K([-0.44, 0.92, -0.10], [0.12, 1.12, 0.32], -0.75, 0.16, -0.14, [-0.78, 0.1, -0.5], [0.5, 0, 0.85], -0.05), hit: [-0.72, 0.36, 0.42], face: [0.2, -0.1, 0.97], tw: 0.05, end: K([0.10, 1.46, 0.34], [0.30, 0.98, 0.02], 0.62, 0.12, -0.06, [0.42, 0.80, 0.2], [0.6, -0.4, 0.6], 0.05) },
  bh: { back: K([0.17, 0.90, 0.13], [0.30, 0.96, 0.10], 0.42, 0.24, -0.14, [0.70, 0.1, 0.05], [0, 0.2, 0.98], 0.03), hit: [0.60, 0.52, 0.34], face: [0, -0.1, 0.99], tw: 0.08, end: K([-0.36, 1.32, 0.36], [0.30, 0.94, -0.04], -0.30, 0.12, -0.05, [-0.62, 0.62, 0.4], [0.2, -0.3, 0.9], -0.02) },
  sm: { back: K([-0.30, 1.72, -0.18], [0.10, 1.62, 0.30], -0.80, -0.16, -0.05, [-0.1, 0.9, -0.42], [0, 0.4, 0.9], -0.06), hit: [-0.30, 0.86, 0.36], face: [0.05, -0.35, 0.93], tw: 0.15, end: K([0.22, 0.92, 0.40], [0.26, 0.92, -0.10], 0.85, 0.42, -0.14, [0.5, -0.5, 0.6], [0.5, -0.8, 0.2], 0.06) },
};
const HAND = 0.175; // from the wrist to the middle of the rubber
export function createStance(old = false) {
  const P = fresh(), blade = [0, 1, 0], face = [0, 0, 1], S = { P, blade, face, old, x: null, hop: 0 }, f = [{ x: 0.2, z: 0, t: 1, a: 0, b: 0 }, { x: -0.2, z: 0, t: 1, a: 0, b: 0 }], C = K([0, 1, 0], [0, 1, 0], 0, 0, 0, [0, 1, 0], [0, 0, 1]);
  const blend = (a, b, k) => { for (const n of ['R', 'L', 'blade', 'face']) for (let i = 0; i < 3; i++) C[n][i] = mix(a[n][i], b[n][i], k); for (const n of ['tw', 'tip', 'y', 'x']) C[n] = mix(a[n], b[n], k); };
  let head = 0, nod = 0, cold = true;
  S.step = (q, dt, t) => {
    const u = q.u, A = POSE[q.kind] || POSE.fh, b = q.ball || [-0.36, 1, 0.4], at = K([b[0] - A.hit[0] * HAND, b[1] - A.hit[1] * HAND, b[2] - A.hit[2] * HAND], A.end.L, A.tw, 0.2, -0.11, A.hit, A.face, (q.dive || 0) * b[0] * 0.55); at.y -= 0.16 * (q.dive || 0); at.tip += 0.18 * (q.dive || 0);
    let sway = 0, up = 0, lean = 0, turn = 0; head = nod = 0; const quick = u > -0.13 && u < 0.35;
    if (u > -0.12 && u <= 0) blend(A.back, at, soft((u + 0.12) / 0.12)); else if (u > 0 && u < 0.17) blend(at, A.end, soft(u / 0.17)); else if (u >= 0.17 && u < 0.55) blend(A.end, READY, soft((u - 0.2) / 0.35)); else blend(READY, A.back, soft(q.prep || 0));
    if (S.old && u > 0.5 && !(q.prep > 0.1)) { C.L[0] = 0.07; C.L[1] = 1.02; C.L[2] = -0.17; C.tip = 0.06; C.y = -0.02; } // the old master waits with one hand behind his back
    if (q.toss != null) { const k = q.toss; if (k <= 0) { C.R = [-0.30, 1.0, 0.10]; C.L = [0.10, 1.02, 0.34]; C.tw = -0.25; C.tip = 0.24; } else { blend(k < 0.62 ? K([-0.30, 1.0, 0.10], [0.10, 1.02, 0.34], -0.25, 0.24, -0.08, READY.blade, READY.face) : A.back, k < 0.62 ? A.back : at, soft(k < 0.62 ? k / 0.62 : (k - 0.62) / 0.38)); C.L = [0.10, 1.02 + 0.42 * sin(min(1, k * 1.6) * PI * 0.6), 0.34]; nod = -0.18 * sin(k * PI); } }
    const run = min(1, hypot(q.vx || 0, q.vf || 0) / 3.4); if (run > 0.05 && !quick) { lean = (q.vx || 0) * 0.055; C.tip += max(-0.1, (q.vf || 0) * 0.05); C.y -= 0.05 * run; up = 0.03 * run * abs(sin(t * 13)); } // leaning into the run
    if (q.aim && u < 0) { turn = -q.aim * 0.4; C.x -= q.aim * 0.05; } // where he looks and turns, there it goes: who reads it sets off sooner
    if (q.wait) { up = 0.018 * sin(t * 9); sway = 0.03 * sin(t * 4.5); }
    if (q.mood) mood(q.mood, q.moodT, q.n || 0, t);
    const k = cold || dt > 0.12 ? 1 : 1 - Math.exp(-dt * (quick || q.toss > 0.5 ? 52 : 15)); cold = false; for (let i = 0; i < 3; i++) { P.R[i] += (C.R[i] - P.x * 0.8 * (i === 0) - P.y * (i === 1) - P.R[i]) * k; P.L[i] += (C.L[i] - P.x * 0.8 * (i === 0) - P.y * (i === 1) - P.L[i]) * k; blade[i] += (C.blade[i] - blade[i]) * k; face[i] += (C.face[i] - face[i]) * k; }
    const s = 1 - Math.exp(-dt * (quick ? 26 : 12)), g = (a, v) => a + (v - a) * (cold ? 1 : s); P.x = g(P.x, C.x + sway); P.y = g(P.y, C.y + up); P.tip = g(P.tip, C.tip * 0.5); P.chest[0] = g(P.chest[0], C.tip * 0.6); P.turn = g(P.turn, C.tw * 0.45 + turn); P.chest[1] = g(P.chest[1], C.tw * 0.75); P.lean = g(P.lean, -C.x * 0.5 + lean); P.chest[2] = g(P.chest[2], C.x * -0.6 - lean); P.head[1] = g(P.head[1], -C.tw * 0.95 + head); P.head[0] = g(P.head[0], -C.tip * 0.75 + nod); S.lift = up > 0.05 ? up : 0;
    // feet: they stand where they stand on the grass, and step when the body has gone on
    if (S.x === null) { S.x = q.x; S.f = q.f; } const dx = q.x - S.x, dz = S.f - q.f; S.x = q.x; S.f = q.f; if (abs(dx) + abs(dz) > 0.5) { f[0].x = 0.2; f[1].x = -0.2; f[0].z = f[1].z = 0; } else for (const o of f) { o.x += dx; o.z += dz; } // x: to the left of the figure is plus, q.x to the right
    const vx = -(q.vx || 0), vz = q.vf || 0, sp = hypot(vx, vz), T = sp > 1.2 ? 0.15 : 0.13, want = [0.23 + P.x * 0.5 + vx * 0.1, -0.23 + P.x * 0.5 + vx * 0.1], wz = vz * 0.1; if (q.dive > 0 && u > -0.25 && u < 0.4) { const w = sign(b[0]) > 0 ? 0 : 1; want[w] += sign(b[0]) * 0.34 * q.dive; } let busy = f.some(o => o.t < 1), worst = -1, wd = 0.09; f.forEach((o, i) => { const d = hypot(o.x - want[i], o.z - wz); if (o.t >= 1 && d > wd) { wd = d; worst = i; } }); if (worst >= 0 && (!busy || wd > 0.34)) { f[worst].t = 0; f[worst].a = f[worst].x; f[worst].b = f[worst].z; }
    f.forEach((o, i) => { if (o.t < 1) { o.t = min(1, o.t + dt / T); o.a += dx; o.b += dz; o.x = mix(o.a, want[i], soft(o.t)); o.z = mix(o.b, wz, soft(o.t)); } o.x = clamp(o.x, -0.75, 0.75); o.z = clamp(o.z, -0.5, 0.5); const F = i ? P.r : P.l; F[0] = o.x; F[1] = 0.085 + (0.07 + 0.05 * min(1, sp / 3)) * sin(o.t * PI) * (o.t < 1) + max(0, S.lift); F[2] = (i ? -0.07 : 0.07) + o.z + (q.kind === 'fh' ? (i ? -0.05 : 0.05) : 0); F[3] = o.t < 1 ? 0.25 * sin(o.t * PI) : 0; F[4] = i ? -0.3 : 0.3; });
    return P;
    function mood(m, T, n, t) { // short and funny, six of them
      const k = soft(T / 0.18), h = abs(sin(T * 7)); C.blade = [0, 0.9, 0.3]; C.face = [0, 0, 1];
      if (m > 0) { if (S.old) { C.R = [-0.16, 1.02 + 0.02 * h, 0.26]; C.L = [0.05, 1.27 + 0.03 * sin(T * 5), 0.17]; C.tip = -0.04; C.y = 0; nod = 0.12 * sin(T * 5); return; } // strokes his beard
        if (n % 3 === 0) { C.R = [-0.34, 1.72 - 0.10 * h, 0.12]; C.L = [0.34, 1.70 - 0.10 * h, 0.12]; up = 0.20 * h * k; C.tip = -0.06; C.y = -0.04; nod = -0.15; }
        else if (n % 3 === 1) { const p = abs(sin(T * 9)); C.R = [-0.24, 1.30 - 0.16 * p, 0.30]; C.L = [0.22, 1.05, 0.14]; C.y = -0.08 - 0.05 * p; C.tip = 0.12 + 0.10 * p; C.tw = 0.3; nod = 0.12 * p; }
        else { const s = sin(T * 8); C.R = [-0.32 + 0.1 * s, 1.35 + 0.1 * s, 0.22]; C.L = [0.32 + 0.1 * s, 1.35 - 0.1 * s, 0.22]; sway = 0.09 * s; lean = 0.10 * s; C.tw = 0.35 * s; up = 0.03 * h; }
      } else if (n % 3 === 0) { C.R = [-0.20, 0.72, 0.10]; C.L = [0.20, 0.72, 0.10]; C.tip = 0.34 * k; C.y = -0.07; nod = 0.45 * k; C.blade = [0, -0.9, 0.3]; head = 0.16 * sin(T * 3); }
      else if (n % 3 === 1) { C.R = [-0.17, 1.44, 0.10]; C.L = [0.17, 1.44, 0.10]; C.tip = -0.10 * k; lean = 0.07 * sin(T * 4); nod = -0.35 * k; C.y = -0.03; C.blade = [-0.3, 0.9, -0.2]; }
      else { C.R = [-0.06, 1.18, 0.34]; C.L = [0.05, 1.16 + 0.05 * h, 0.36]; nod = 0.30; head = 0.14 * sin(T * 6); C.tip = 0.12; C.blade = [0.1, 0.95, 0.1]; } // looks at the bat: was it you?
    }
  };
  S.reset = () => { cold = true; S.x = null; };
  return S;
}
// how high the ball is met and on which side decides which stroke it is
export const strokeKind = (h, side, smash) => (smash ? 'sm' : side > 0 ? 'fh' : 'bh');

// ============================================================ on the people of the restaurant
export const GRIP = [0, 0, 1, 0, 1, 0, 1.12, 0.22]; // of the hand with the bat: filled in every picture (fingers along the blade, palm along the rubber)
export function wear(S, B, G, { calm, smile, eyes, mood = 0 }) { // B: one of crowd_body.js
  const P = S.P, g = B.g, s = B.size; calm(B); B.quick = 4.2; B.calm = 3; B.wide = 0.09; g[G.hx] = P.x; g[G.hy] = P.y / s + max(0, S.lift); g[G.lean] = P.tip + P.chest[0]; g[G.twist] = P.chest[1]; g[G.ht] = P.turn; g[G.side] = P.chest[2]; g[G.down] = P.head[0] + P.tip + P.chest[0]; g[G.yaw] = P.head[1] + P.chest[1] + P.turn; B.lift = max(0, S.lift);
  for (let i = 0; i < 3; i++) { GRIP[i] = S.blade[i]; GRIP[3 + i] = S.face[i]; } B.hand('R', -(P.R[0] + P.x * 0.8), P.R[1] + P.y, P.R[2], 'pong'); B.hand('L', P.L[0] + P.x * 0.8, P.L[1] + P.y, P.L[2], 'palm'); eyes(B); if (mood > 0) smile(B, 1.6); else if (mood < 0) { g[G.sy] = 0.55; g[G.brow] = 1; } else smile(B, 0.6);
}
