// WOLKENTUIN: somebody in your arms, how it looks. One arm behind the back, one under the knees; an arm round your neck, the head by your shoulder. Set on top of
// the pose of people.js (X.body), so every hero carries the same way whatever they wear, and on the figure of folk.js (P.cradle). Nothing is made while it runs.
//   const H = createHold();   H.take(c, P)   H.body(c, dt)  (X.body)   H.place(dt)  after the hero is drawn   H.k 0..1 how far up in your arms   H.off()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { G, MOVES } from './folk_moves.js';
import { draping } from './drape.js'; import { ROBE } from './tales/men.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = k => k * k * (3 - 2 * k), { sin, cos, min, max, exp, atan2, asin, PI } = Math;
// how somebody lies in your arms, for a hero of 1.7 m (metres, in your own axes: x to your left, z ahead). back: how far the trunk leans back; turn: the chest a little to the front; thigh: out, up, ahead, in the axes of who is carried
export const LIES = { back: 0.86, turn: 0.2, at: [0.05, -0.05, 0.19], thigh: [0.09, -0.42, 0.9], lap: [-0.98, -0.55, -0.76, 0.78, 0.66, 0.72] };
// a skirt in your arms: turn of the front, back and sides, how long they still are, how wide (a wide dress is gathered), and how far the shins point ahead
export const SKIRTS = { tove: [-0.92, -0.72, -0.8, 0.62, 0.6, 0.6, 0.6, 0], eira: [-0.86, -0.72, -0.76, 0.6, 0.56, 0.58, 0.36, 0.3], elowen: [-0.86, -0.7, -0.76, 0.74, 0.68, 0.7, 0.42, 0.25], maud: [-0.86, -0.7, -0.76, 0.74, 0.68, 0.7, 0.42, 0.25], braid: [-0.84, -0.36, -0.6, 0.9, 0.88, 0.9, 0.5, 0.12], orin: ROBE, kael: ROBE, vesperman: ROBE };
const TROUSERS = new Set(['neris', 'juno', 'samira', 'una', 'tove', 'shuo']); // legs that may be seen under an open coat
const RIGHT = 1; // which hand of folk.js is away from you
export const REACH = { behind: [0.28, -0.07, -0.13], under: [0.42, -0.15, 0.14], neck: [-0.06, 0.09, -0.12] }; // where your hands are on the one you carry: up the back and through to the far side, in the bend of the knees; and the other's hand from your neck, in the axes of your shoulders

MOVES.any.carried = (P, g, t, { hand }) => { // hands and face of who is carried
  g[G.sit] = 1; g[G.side] = g[G.roll] = g[G.hy] = 0; g[G.lean] = 0.16 + sin(t * 0.8) * 0.015; hand(g, 0, 0.02, 0.965 + sin(t * 0.8) * 0.006, 0.2, 'lap'); hand(g, 1, -0.18, 1.32, 0.16, 'shy'); P.face = P.look_ === 'shut' ? 'shut' : t % 7 < 4.6 ? 'happy' : 'open'; };

MOVES.any.nod = (P, g, t, { hand }) => { const k = sin(Math.min(1, t / 0.42) * PI); g[G.hp] = 0.3 * k; g[G.lean] = 0.1 * k; P.face = 'happy'; }; // yes, please

// The work on a dress takes a tenth of a second or two: it is done in small steps while you stand beside somebody (H.ready), what is left when you lift
const work = (P, D, I) => { const K = P.K; if (K.drape !== undefined || K.laying) return; const M = D.lot(P.kindKey).meshes, of = (n, ks) => { const part = D.parts[n], all = ks.flatMap(k => M.filter(q => q[1] === k).map(q => ({ g: q[2], own: k === 'dots' }))); return part && all.length ? [{ part, all }] : []; }; K.laying = draping([...of(D.lot(P.kindKey).shape, ['near', 'pen']), ...of(P.kindKey + '~', ['far', 'shade', 'dots'])], THREE, I, K.lap.REST, !TROUSERS.has(P.kind)); }, step_ = K => { const q = K.laying.next(); if (q.done) { K.drape = q.value; K.laying = null; } return q.done; };

export const dressed = (P, D, I) => { // the dress lies round the legs (drape.js), worked out once for everybody; also on an animal (ride_two.js)
  const K = P.K; if (K.drape === undefined) { work(P, D, I); while (!step_(K)); }
  K.worn = P; K.drape.set(P.cradle.up);
};
export function createHold() {
  const p = V(), a = V(), b = V(), q = Q(), q1 = Q(), q2 = Q(), at = V(), lie = Q(), up = V(), fwd = V(), left = V(), m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), rest = Q(), hand = V(), elbow = V(), shoulder = V(), world = V(), turned = Q(), from = V(), fromQ = Q(), was = [Q(), Q(), Q(), Q()], old = V(), rest0 = Q();
  const cradle = { up: 0, leg: [0, -1, 0], r: new Float64Array(9), x: 0, y: 0, z: 0, thigh: LIES.thigh, lap: LIES.lap, slim: 1, hair: 0, swing: [0, 0], grab: [{ x: 0, y: 0, z: 0, k: 0 }, { x: 0, y: 0, z: 0, k: 1 }], head };
  const H = { k: 0, on: false, c: null, P: null, t: 0, glide: 0, depth: 0.12, size: 1, chest: 1, bob: 0, bobV: 0, y: NaN, sw: 0, swV: 0, look: 0, cradle };
  const aim = (bone, child, x, y, z, over) => { a.copy(child.position).normalize(); b.set(x, y, z).normalize(); q.setFromUnitVectors(a, b); bone.quaternion.copy(over).invert().multiply(q); return q; };

  cradle.dress = dressed;
  // the front of your own body: how far it comes, so nobody lies in your belly. Measured once for every hero
  const deep = new Map();
  function measure(c) {
    const B = c.bones; H.chest = B.hips.position.y + B.spine.position.y + B.chest.position.y; H.size = clamp(H.chest / 1.14, 0.72, 1.25); if (deep.has(c.who)) { H.depth = deep.get(c.who); return; }
    let d = 0.12; try { c.model.traverse(o => { if (!o.isSkinnedMesh || !o.geometry.boundingBox && !o.geometry.attributes.skinIndex) return; const g = o.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, l = o.skeleton.bones, ok = l.map(q => q === B.spine || q === B.chest || q === B.hips); if (!P || !J) return; const y0 = H.chest - 0.16 * H.size, y1 = H.chest + 0.12 * H.size; for (let i = 0; i < P.count; i += 2) { const y = P.getY(i); if (y > y0 && y < y1 && Math.abs(P.getX(i)) < 0.13 && ok[J.getX(i)] && W.getX(i) > 0.5) d = max(d, P.getZ(i)); } }); } catch { /* the middle one, then */ }
    d = min(d, 0.24); deep.set(c.who, d); H.depth = d;
  }
  function head(P, R, CI, chest, dt) { // eyes on you, now and then ahead; the head stays more upright than the back
    const r = cradle.r, w = ease(H.k); H.look += ((P.t % 7 < 4.6 ? 1 : 0) - H.look) * min(1, dt * 3);
    e.set(-0.02, 0, 0); // world: the face between where the body points and your face
    fwd.set(r[6], r[7], r[8]); left.copy(world).sub(b.set(cradle.x + r[3] * 0.66, cradle.y + r[4] * 0.66, cradle.z + r[5] * 0.66)).normalize(); fwd.multiplyScalar(1 - 0.6 * H.look).addScaledVector(left, 0.6 * H.look); fwd.y = clamp(fwd.y - (SKIRTS[P.kind] === ROBE ? 0.32 : 0), -0.12, 0.42) /* the men are taller: down to you, not to the sky */; fwd.normalize();
    up.set(r[3], r[4], r[5]).multiplyScalar(0.55); up.y += 0.45; up.addScaledVector(b.copy(left), 0.08 * H.look); /* the head a little towards you */ left.crossVectors(up, fwd).normalize(); up.crossVectors(fwd, left); // the three axes of the head in the world, then into the figure
    const l = [left, up, fwd]; for (let c = 0; c < 3; c++) { const v = l[c], o = c * 3, x = CI[0] * v.x + CI[3] * v.y + CI[6] * v.z, y = CI[1] * v.x + CI[4] * v.y + CI[7] * v.z, z = CI[2] * v.x + CI[5] * v.y + CI[8] * v.z; R[o] += (x - R[o]) * w; R[o + 1] += (y - R[o + 1]) * w; R[o + 2] += (z - R[o + 2]) * w; }
    for (let o = 0; o < 9; o += 3) { const d = Math.hypot(R[o], R[o + 1], R[o + 2]) || 1; R[o] /= d; R[o + 1] /= d; R[o + 2] /= d; }
  }
  // a hand of yours goes to its place, in the axes of your hips
  function hold(c, n, x, y, z, k) {
    const B = c.bones, s = n === 'l' ? 1 : -1, U = B['upperarm_' + n], F = B['forearm_' + n], N = B['hand_' + n], i = s > 0 ? 0 : 2, l1 = F.position.length(), l2 = N.position.length(); was[i].copy(U.quaternion); was[i + 1].copy(F.quaternion); q2.copy(B.hips.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion); B['shoulder_' + n].quaternion.slerp(rest, k);
    shoulder.copy(U.position).applyQuaternion(B['shoulder_' + n].quaternion).add(B['shoulder_' + n].position).applyQuaternion(B.chest.quaternion).add(B.chest.position).applyQuaternion(B.spine.quaternion).add(B.spine.position).applyQuaternion(B.hips.quaternion).add(B.hips.position); hand.set(x, y, z).sub(shoulder); let d = hand.length(); hand.divideScalar(d || 1); d = clamp(d, 0.12, (l1 + l2) * 0.985);
    const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca); elbow.set(s * 0.5, -0.9, -0.25); elbow.addScaledVector(hand, -elbow.dot(hand)).normalize(); shoulder.copy(hand).multiplyScalar(ca * l1).addScaledVector(elbow, sa * l1); q2.multiply(B['shoulder_' + n].quaternion); aim(U, F, shoulder.x, shoulder.y, shoulder.z, q2); q1.copy(q); hand.multiplyScalar(d).sub(shoulder); aim(F, N, hand.x, hand.y, hand.z, q1);
    if (k < 1) { q.copy(U.quaternion); U.quaternion.copy(was[i]).slerp(q, k); q.copy(F.quaternion); F.quaternion.copy(was[i + 1]).slerp(q, k); } N.quaternion.slerp(rest, k);
  }
  const set_ = q => { from.set(q.x, q.y + (H.P?.K?.hip ?? 0.86) * (H.P?.size ?? 1), q.z); fromQ.setFromAxisAngle(a.set(0, 1, 0), q.yaw); };
  const spot = (o, u, f, side) => o.copy(at).addScaledVector(up, u * 1).addScaledVector(fwd, f).addScaledVector(left, side); // a place on who you carry, in your axes
  Object.assign(H, {
    ready(P, ms = 2.5) { const K = P?.K; if (!K || K.drape !== undefined || !P.laid) return true; if (!K.laying) P.laid(work); const end = performance.now() + ms; while (performance.now() < end) if (step_(K)) return true; return false; },
    take(c, P) { // P stands somewhere: from there into your arms
      H.c = c; H.P = P; H.on = true; H.k = 0; H.t = 0; H.y = NaN; H.free = H.falls = false; H.sw = H.swV = H.bob = H.bobV = H.glide = 0; measure(c); const sk = SKIRTS[P.kind === 'princess' ? 'braid' : P.kind]; cradle.lap = sk || LIES.lap; cradle.slim = sk ? sk[6] : 0.9; H.shin = sk ? sk[7] : 0; const h = P.K?.hip ?? 0.86; from.set(P.x, P.y + h * P.size, P.z); fromQ.setFromAxisAngle(up.set(0, 1, 0), P.yaw); P.play('carried');
    },
    body(c, dt) { // after the pose, before hair and cloth: your trunk and your arms. Your legs do what they did
      const B = c.bones; if (!H.on || c !== H.c || !B.hips || !B.upperarm_l) return; if (H.who !== c.who) { H.who = c.who; measure(c); } H.t += dt; const k = ease(clamp(H.k * 1.35, 0, 1)), S = H.size;
      e.set(-0.1 - 0.05 * H.glide, 0, 0); q.setFromEuler(e); B.spine.quaternion.slerp(q, 0.72 * k); e.set(-0.03, 0, 0); q.setFromEuler(e); B.chest.quaternion.slerp(q, 0.8 * k); if (H.k < 1 && H.k > 0) { const w = sin(PI * clamp(H.k * 1.5, 0, 1)) * (H.falls ? 0.25 : 0.45); q.setFromAxisAngle(a.set(1, 0, 0), w); B.spine.quaternion.multiply(q); } // you bend and lift
      c.full = H.k > 0.35; { // now and then you look at each other
        const t = H.t % 6.5, w = ease(clamp(t - 1.2, 0, 1)) * ease(clamp(4.4 - t, 0, 1)) * k * (c.fall ? 0.4 : 1); if (w > 0 && B.head) { e.set(0.12 * w, -0.4 * w, 0.06 * w); q.setFromEuler(e); B.head.quaternion.multiply(q); } }
      // where the hips of the other are: before your belly, softly after your own hips
      const hy = B.hips.position.y; if (Number.isNaN(H.y)) H.y = hy; H.y += (hy - H.y) * (1 - exp(-dt * 13)); const n = min(dt, 1 / 30); H.bobV += ((c.fall || 0) - H.bob) * 160 * n - H.bobV * 15 * n; H.bob += H.bobV * n;
      const L = LIES, th = L.back; at.set(L.at[0] * S, H.y + (H.chest - B.hips.position.y > 0.12 ? 0.1 : 0.06) * S + L.at[1] * S + clamp(H.bob, -0.06, 0.06), H.depth + L.at[2]); at.x += B.hips.position.x * 0.5; if (H.P?.kind === 'princess') { at.x -= 0.06; at.y -= 0.05; } /* a big head: room for both faces */
      lie.setFromAxisAngle(a.set(0, 1, 0), PI / 2 - L.turn); q.setFromAxisAngle(a.set(1, 0, 0), -th + sin(H.t * 1.1) * 0.012); lie.multiply(q); left.set(1, 0, 0).applyQuaternion(lie); up.set(0, 1, 0).applyQuaternion(lie); fwd.set(0, 0, 1).applyQuaternion(lie);
      const Z = REACH.behind, U = REACH.under; spot(p, Z[0], Z[1], Z[2]); hold(c, 'r', p.x, p.y, p.z, k); const t = L.thigh; p.copy(at).addScaledVector(up, t[1] * U[0]).addScaledVector(fwd, t[2] * U[0]).addScaledVector(left, U[2]); p.y += U[1]; hold(c, 'l', p.x, p.y, p.z, k);
    },
    place(dt) { // the one you carry, in the world: call it when your own figure stands
      const c = H.c, P = H.P; if (!H.on || !c || !P) return; const M = c.model.matrixWorld, w = ease(H.falls || H.free ? H.k : clamp((H.k - 0.22) / 0.78, 0, 1)), C = cradle; C.up = w; if (H.free) { world.copy(old); turned.copy(rest0); } else { world.copy(at).applyMatrix4(M); turned.setFromRotationMatrix(m.extractRotation(M)).multiply(lie); old.copy(world); rest0.copy(turned); }
      if (w < 1) { a.copy(from).lerp(world, w); a.y += sin(PI * w) * 0.12; world.copy(a); q.copy(fromQ).slerp(turned, w); turned.copy(q); } m.makeRotationFromQuaternion(turned); const E = m.elements; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C.r[i * 3 + j] = E[i * 4 + j]; C.x = world.x; C.y = world.y; C.z = world.z;
      const N = C.grab[1 - RIGHT], b_ = c.bones; p.setFromMatrixPosition(b_.neck.matrixWorld); { const g_ = REACH.neck; a.set(g_[0] * H.size, g_[1], g_[2]).applyQuaternion(b_.chest.getWorldQuaternion(q)); } N.x = p.x + a.x; N.y = p.y + a.y; N.z = p.z + a.z; N.k = w; const R = C.grab[RIGHT], r = C.r, g = H.glide; R.k = w; const lx = C.x + r[3] * 0.1 + r[6] * 0.17 + r[0] * 0.02, ly = C.y + r[4] * 0.1 + r[7] * 0.17 + r[1] * 0.02, lz = C.z + r[5] * 0.1 + r[8] * 0.17 + r[2] * 0.02; a.set(-0.02, 0.62 * H.size, 0.3).applyQuaternion(c.root.quaternion); R.x = lx + (p.x + a.x - lx) * g; R.y = ly + (p.y + a.y - ly) * g; R.z = lz + (p.z + a.z - lz) * g; // the other hand in the lap, or up at the umbrella
      const v = min(1, Math.hypot(P.vx, P.vz) / 8), s = 0.05 + 0.16 * v; C.hair += (v - C.hair) * min(1, dt * 4); C.swing[0] = H.shin + sin(H.t * (1.3 + 5 * v)) * s; C.swing[1] = H.shin + sin(H.t * (1.3 + 5 * v) + 0.9) * s; { const t0 = LIES.thigh, q_ = C.leg; q_[0] = t0[0]; q_[1] = -1 + (t0[1] + 1) * w; q_[2] = t0[2] * w; const l = Math.hypot(...q_); q_[0] /= l; q_[1] /= l; q_[2] /= l; } P.cradle = w > 0 ? C : null; if (P.cradle) { const q_ = P.at?.(RIGHT ? 'handL' : 'handR'); if (H.glide > 0.3 && !H.free && q_ && P.hip0) (c.lend ||= V()).set(q_.x, q_.y, q_.z).applyMatrix4(m.copy(M).invert()); else c.lend = null; } else c.lend = null; world.setFromMatrixPosition(b_.head.matrixWorld); world.y += 0.08; const yaw = c.root.rotation.y; { const k = Math.min(1, w * 3), bx = from.x + (c.root.position.x + sin(yaw) * 0.3 - from.x) * k, bz = from.z + (c.root.position.z + cos(yaw) * 0.3 - from.z) * k; if (!H.free) { P.vx = (bx - P.x) / (dt || 1); P.vz = (bz - P.z) / (dt || 1); P.x = bx; P.y = c.root.position.y; P.z = bz; } } if (w > 0.3) P.yaw = yaw + PI / 2 - LIES.turn;
    },
    down(q) { set_(q); H.falls = true; }, // back on their own feet at q { x, y, z, yaw }; k goes down again
    loose(q) { set_(q); H.free = true; if (H.c) { H.c.lend = null; H.c.full = false; } }, // the same, but your arms have nothing to do with it any more
    off() { if (H.c) { H.c.lend = null; H.c.full = false; } if (H.P) H.P.cradle = null; H.on = false; H.c = H.P = null; H.k = 0; },
  });
  H.body.arms = true; return H; // for moves.js: with somebody in his arms nobody goes head over heels
}
