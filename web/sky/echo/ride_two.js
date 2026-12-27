// WOLKENTUIN: riding with two. Whoever walks with you (guest.js) sits behind you on your animal: sideways, both legs down its left side, her arms round your
// waist. Where the back has no room there she sits beside you or before you. She sits where YOU sit, a step further along the same back, so the two of you never
// come apart whatever the animal does. How you sit yourself: ride_sit.js. How she is drawn: P.cradle of folk.js, the same as in your arms (carry_pose.js).
//   const two = createTwo();   two.take(c, P, ride)   two.place(dt)  after your figure is drawn   two.k 0..1   two.down(at)   two.off()   two.cradle
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { G, MOVES } from './folk_moves.js';
import { dressed, SKIRTS } from './carry_pose.js';
import { SEAT, SOFT, WAYS } from './ride_fit.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = k => k * k * (3 - 2 * k), { sin, cos, min, max, abs, exp, hypot, PI } = Math, Y = new THREE.Vector3(0, 1, 0);
export const UP = 0.62, DOWN = 0.5; // seconds: up behind you, and down again
// Where she sits, metres from your own seat, looked at one by one: back (behind you), left, high (more or less than the back itself says), turn (how far to the left), me: so far you move up yourself
export const PLACE = { back: 0.33, left: 0.1, high: 0, turn: 1.2 };
export const PLACES = {
  snippo: { high: -0.1 }, mosso: { back: 0.32, high: 0.07 }, trommo: { high: 0.21 }, inkra: { high: -0.12 }, lampio: { left: 0.1 }, geodor: { back: 0.27, high: -0.05 },
  zijdra: { high: 0.14, out: 1.5 }, vliero: { high: 0.03, out: 1.3 }, lotil: { high: 0.04 }, // out: wide wings, her feet lie on them
};
export const placeOf = id => ({ ...PLACE, ...(Object.prototype.hasOwnProperty.call(PLACES, id) ? PLACES[id] : null) });

MOVES.any.pillion = (P, g, t, { hand }) => { // what she does with face and trunk: she looks along the way with you, and in a sprint she bends with you
  const h = P.hug || 0; g[G.sit] = 1; g[G.side] = g[G.hy] = 0; g[G.twist] = -0.62; g[G.lean] = 0.1 + sin(t * 0.8) * 0.012 + h * 0.1; g[G.roll] = 0.06 + h * 0.34; hand(g, 0, 0, 1.05, 0.3, 'fold'); hand(g, 1, 0.02, 1.03, 0.3, 'fold'); P.face = t % 9 < 6.4 || h > 0.4 ? 'happy' : 'open';
};

export function createTwo() {
  const p = V(), a = V(), b = V(), at = V(), from = V(), world = V(), old = V(), left = V(), up = V(), fwd = V(), q = Q(), lie = Q(), back = Q(), fromQ = Q(), turned = Q(), oldQ = Q(), m = new THREE.Matrix4();
  const cradle = { rides: true, up: 0, leg: [0, -1, 0], r: new Float64Array(9), x: 0, y: 0, z: 0, lap: SKIRTS.elowen, slim: 0.5, hair: 0, swing: [0, 0], grab: [{ x: 0, y: 0, z: 0, k: 0 }, { x: 0, y: 0, z: 0, k: 0 }], head, dress: dressed };
  const H = { k: 0, on: false, c: null, P: null, ride: null, t: 0, look: 0, falls: false, place, cradle, lift: 0, at: null };
  let sway = 0, vx = 0, vz = 0;
  function head(P, R, CI, chest, dt) { // along the way over your shoulder, now and then to you, now and then to the side
    const r = cradle.r, w = ease(H.k), t = P.t % 9, to = t < 4.6 ? 0 : t < 6.4 ? 1 : 0; H.look += (to - H.look) * min(1, dt * 2.6); if (!H.c) return;
    fwd.set(0, 0, 1).applyQuaternion(back).multiplyScalar(0.62); a.set(r[6], r[7], r[8]); fwd.addScaledVector(a, 0.55); left.copy(world).sub(b.set(cradle.x + r[3] * 0.62, cradle.y + r[4] * 0.62, cradle.z + r[5] * 0.62)).normalize(); fwd.normalize().multiplyScalar(1 - 0.55 * H.look).addScaledVector(left, 0.55 * H.look); fwd.y = clamp(fwd.y, -0.16, 0.24); fwd.normalize();
    up.set(r[3], r[4], r[5]).multiplyScalar(0.4); up.y += 0.7; up.normalize(); left.crossVectors(up, fwd).normalize(); up.crossVectors(fwd, left);
    const l = [left, up, fwd]; for (let c = 0; c < 3; c++) { const v = l[c], o = c * 3, x = CI[0] * v.x + CI[3] * v.y + CI[6] * v.z, y = CI[1] * v.x + CI[4] * v.y + CI[7] * v.z, z = CI[2] * v.x + CI[5] * v.y + CI[8] * v.z; R[o] += (x - R[o]) * w; R[o + 1] += (y - R[o + 1]) * w; R[o + 2] += (z - R[o + 2]) * w; }
    for (let o = 0; o < 9; o += 3) { const d = hypot(R[o], R[o + 1], R[o + 2]) || 1; R[o] /= d; R[o + 1] /= d; R[o + 2] /= d; }
  }
  // the height of the back where she sits, against the place where you sit: once, when she gets on
  function measure() {
    const f = H.ride.sit.fitted, T = H.ride.sit.tall, W = H.at; H.fit = f; const l = []; for (const x of [-0.12, 0, 0.12]) for (const z of [-0.07, 0.07]) { const y = f.top(f.x + (W.left + x) / T, f.z + (z - W.back) / T); if (y !== null) l.push((y - f.y) * T); } l.sort((x, y) => x - y);
    H.dh = clamp(l.length ? l[l.length >> 1] : 0, -0.3, 0.35) + W.high; H.wide = f.wide(f.y - 0.16 / T, f.z - W.back / T) * T;
  }
  function place(dt) {
    const { c, P } = H, R = H.ride; if (!H.on || !c || !P) return; H.t += dt; const C = cradle, S = R?.sit, w = ease(H.falls ? H.k : clamp(H.k, 0, 1)), B = c.bones;
    if (S?.fitted && !H.falls) {
      if (H.fit !== S.fitted) measure(); const W = H.at, yaw = c.root.rotation.y, size = P.size;
      back.setFromAxisAngle(Y, yaw).multiply(S.lie); H.lift += (S.lift * 0.6 - H.lift) * (1 - exp(-dt * 14)); // up out of the saddle with you, a little later
      p.setFromMatrixPosition(B.hips.matrixWorld); const own = (S.way?.up ?? SEAT) - SOFT + S.lift; a.set(W.left, H.dh - own + WAYS.side.up * size + 0.02 + H.lift, -W.back).applyQuaternion(back); world.copy(p).add(a); if (!(world.lengthSq() >= 0)) return; // the very first picture: nobody has a place yet
      sway += (clamp(S.lean, -0.4, 0.4) - sway) * (1 - exp(-dt * 6)); lie.copy(back).multiply(q.setFromAxisAngle(Y, W.turn)); q.setFromAxisAngle(a.set(1, 0, 0), sin(H.t * 1.7) * 0.012); lie.multiply(q); turned.copy(lie); old.copy(world); oldQ.copy(turned);
    } else { world.copy(old); turned.copy(oldQ); }
    if (w < 1) { a.copy(from).lerp(world, w); a.y += sin(PI * w) * 0.22; world.copy(a); q.copy(fromQ).slerp(turned, w); turned.copy(q); }
    m.makeRotationFromQuaternion(turned); const E = m.elements; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C.r[i * 3 + j] = E[i * 4 + j]; C.x = world.x; C.y = world.y; C.z = world.z; C.up = w; c.behind = w;
    // her arms round your waist: one from behind round your far side, one over your near side to the front
    const N = B.spine.matrixWorld, s = clamp((B.chest.position.y + B.spine.position.y) / 0.24, 0.75, 1.25); hug(C.grab[0], N, -0.15 * s, 0.07 * s, 0.07, w); hug(C.grab[1], N, 0.09 * s, 0.11 * s, 0.17, w);
    const v = min(1, hypot(c.vx || 0, c.vz || 0) / 9), fast = S?.fast || 0, rush = S?.rush || 0; P.hug = rush; C.hair += (max(v, fast) - C.hair) * min(1, dt * 4); const sw = 0.05 + 0.1 * fast; C.swing[0] = H.out + 0.06 - 0.1 * fast + sin(H.t * (1.5 + 3.4 * fast)) * sw; C.swing[1] = H.out + 0.1 - 0.1 * fast + sin(H.t * (1.5 + 3.4 * fast) + 0.8) * sw;
    const L = [0.05, -0.12, 1], g = C.leg; g[0] = L[0]; g[1] = -1 + (L[1] + 1) * w; g[2] = L[2] * w; const n = hypot(...g); g[0] /= n; g[1] /= n; g[2] /= n; P.cradle = w > 0 ? C : null;
    world.setFromMatrixPosition(B.head.matrixWorld); const bx = C.x, bz = C.z; P.vx = clamp((bx - P.x) / (dt || 1), -14, 14); P.vz = clamp((bz - P.z) / (dt || 1), -14, 14); P.x = bx; P.y = C.y - 0.8; P.z = bz; if (w > 0.3) P.yaw = c.root.rotation.y + H.at.turn;
  }
  function hug(o, N, x, y, z, k) { b.set(x, y, z).applyMatrix4(N); o.x = b.x; o.y = b.y; o.z = b.z; o.k = k; }
  const set_ = q => { from.set(q.x, q.y + (H.P?.K?.hip ?? 0.86) * (H.P?.size ?? 1), q.z); fromQ.setFromAxisAngle(Y, q.yaw); };
  return Object.assign(H, {
    take(c, P, ride, kind) { H.c = c; H.P = P; H.ride = ride; H.on = true; H.k = 0; H.t = 0; H.falls = false; H.fit = null; H.lift = 0; H.at = placeOf(kind); H.out = H.at.out || 0; const sk = SKIRTS[P.kind === 'princess' ? 'braid' : P.kind] || SKIRTS.elowen; cradle.lap = sk; cradle.slim = sk[6]; set_(P); P.play('pillion'); return true; },
    down(q) { if (H.falls || !H.on) return; set_(q); H.falls = true; },
    off() { if (H.c) H.c.behind = 0; if (H.P) { H.P.cradle = null; H.P.hug = 0; H.P.play('idle'); /* never left sitting on the ground */ } H.on = false; H.c = H.P = H.ride = null; H.k = 0; },
  });
}
