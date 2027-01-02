// WOLKENTUIN: the people of the village, the temples and the restaurant in your arms. They are built in another way than folk.js (village_body.js, crowd_body.js), so here they get the same handles:
//   const a = bodyOf(P, B, site)     a.x a.y a.z a.yaw (metres of the world)   a.set  a.play  a.look  a.fade  a.again  a.at   as a figure of folk.js, for carry.js and carry_pose.js
// While you have them (a.lend() .. a.free()) their own land goes on with a shadow: it may walk, sit and pour tea as it likes, nobody sees it. So no story stops and nobody jumps: afterwards they walk to where the shadow is.
// borne() and hung() are asked by the two body makers themselves, in the middle of their sums. Nothing is made while it runs.
const { hypot, sin, cos, atan2, min, max, PI } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = a => a - PI * 2 * Math.round(a / (PI * 2));
const SWAP = ['x', 'y', 'z', 'yaw', 'g', 'on', 'hidden', 'veil', 'dangle', 'quick', 'calm', 'weight', 'asleep', 'foot', 'knees', 'toes', 'room', 'glow', 'wide', 'lift', 'air', 'cradle', 'reach']; // what belongs to who you see, and not to the shadow

// one bone of somebody in your arms: everything hangs on the hips, and those are where the cradle says. k: the turn with its size, t: the place, h: the hips, in the metres of the body
export function borne(M, o, C, s, h, k0, k1, k2, k3, k4, k5, k6, k7, k8, tx, ty, tz, w) {
  const q = C.r; tx -= h[0]; ty -= h[1]; tz -= h[2];
  for (let i = 0; i < 3; i++) { const a = q[i] * s, b = q[3 + i] * s, c = q[6 + i] * s; M[o + i] = a * k0 + b * k1 + c * k2; M[o + 4 + i] = a * k3 + b * k4 + c * k5; M[o + 8 + i] = a * k6 + b * k7 + c * k8; M[o + 12 + i] = a * tx + b * ty + c * tz; }
  M[o + 12] += C.x; M[o + 13] += C.y; M[o + 14] += C.z; M[o + 15] = w;
}
// a leg over an arm: the knee up, the shin straight down. J: the hip joint -> V: where the ankle is, and which way the knee points
const V = new Float64Array(6);
export function hung(C, a, l, J) { const t = C.leg, r = C.r, w = C.swing[a], m = l.m, wx = w * r[6], wz = w * r[8]; let x = wx * r[0] - r[1] + wz * r[2], y = wx * r[3] - r[4] + wz * r[5], z = wx * r[6] - r[7] + wz * r[8]; const d = hypot(x, y, z) || 1; V[0] = J[0] + t[0] * m * l.l1 + x / d * l.l2; V[1] = J[1] + t[1] * l.l1 + y / d * l.l2; V[2] = J[2] + t[2] * l.l1 + z / d * l.l2; V[3] = t[0] * m; V[4] = t[1]; V[5] = t[2]; return V; }

// around the picture of all people of one land: whoever you lifted is seen where they are, not where their work is
export function lifted(B, dt, draw) { B.turns = (B.turns | 0) + 1; if (!B.lent?.size) return draw(); const l = [...B.lent]; for (const o of l) { o.in(); o.pose(dt); } draw(); for (const o of l) o.out(); }

const inHand = at => typeof at === 'string' || at?.[0] === 'on';
export function bodyOf(P, B, site = null) { // site: { at, c, s }: the house counts in metres of its own
  if (P.arm) return P.arm; const G = B.G, c = site?.c ?? 1, s = site?.s ?? 0, at = site?.at || { x: 0, y: 0, z: 0, yaw: 0 }, S = {}, own = {}, turn = at.yaw || 0; let lent = false, seen = -1, snap = null, T = 0, move = 'idle', eye = null, shown = 1, plant = false, home = null;
  const wx = () => (lent && !inside ? S.x : P.x), wz = () => (lent && !inside ? S.z : P.z); let inside = false;
  const C = { r: new Float64Array(9), x: 0, y: 0, z: 0, leg: null, swing: null, head: null, up: 0 }, CI = new Float64Array(9), eyes = [0, 0, 0];
  const flat = C0 => { const r = C0.r; for (let j = 0; j < 9; j += 3) { const x = r[j], z = r[j + 2]; C.r[j] = x * c - z * s; C.r[j + 1] = r[j + 1]; C.r[j + 2] = x * s + z * c; } const x = C0.x - at.x, z = C0.z - at.z; C.x = x * c - z * s; C.y = C0.y - (at.y || 0); C.z = x * s + z * c; C.leg = C0.leg; C.swing = C0.swing; C.up = C0.up; };
  const own_ = { r: null }; // what head() of carry_pose.js wants: the axes of the world
  C.head = (R, chest, dt) => { const r = own_.r.r; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) CI[i * 3 + j] = r[j * 3 + i]; own_.r.head(A, R, CI, chest, dt); };

  // how they stand, nod, lie in your arms and walk
  function mien(dt) {
    A.t = T += dt; const g = P.g; P.goals(); P.quick = P.calm = 1; P.dangle = false; P.weight = 0; if (P.foot) P.foot[0] = P.foot[1] = null; g[G.brow] = 0.5; g[G.sx] = 1.3; g[G.sy] = 1.12;
    if (A.cradle) { g[G.sit] = 1; g[G.lean] = 0.12 + 0.015 * sin(T * 0.8); g[G.joy] = T % 7 < 4.6 ? 1 : 0; P.quick = 2.4; const h = P.hip0 + P.c[G.hy]; // one hand in the lap, one from behind your neck
      for (const [i, side] of [[0, 'R'], [1, 'L']]) { const q = own_.r.grab[i], m = i ? 1 : -1; if (!(q.k > 0.25)) continue; const r = own_.r.r, x = q.x - own_.r.x, y = q.y - own_.r.y, z = q.z - own_.r.z, z_ = P.size; P.hand(side, m * (P.c[G.hx] + (x * r[0] + y * r[1] + z * r[2]) / z_), h + (x * r[3] + y * r[4] + z * r[5]) / z_, P.c[G.hz] + (x * r[6] + y * r[7] + z * r[8]) / z_, i ? 'lap' : 'fold'); }
    } else {
      if (move === 'nod' && T < 0.42) { const k = sin(T / 0.42 * PI); g[G.down] = 0.34 * k; g[G.lean] = 0.1 * k; g[G.joy] = 1; }
      if (eye) { const dx = eye[0] - A.x, dz = eye[2] - A.z, q = clamp(wrap(atan2(dx, dz) - A.yaw), -1.1, 1.1); g[G.yaw] = q; g[G.twist] = q * 0.2; g[G.down] += clamp(-atan2(eye[1] - (A.y + 1.4 * P.size), max(0.3, hypot(dx, dz))), -0.45, 0.6); }
    }
    if (A.says) { g[G.joy] = 0; g[G.tx] = 0.8; g[G.ty] = max(0, 0.45 + 0.4 * sin(T * 13)) * (sin(T * 4.1) > -0.6 ? 1 : 0); }
  }
  // who you see goes in, and the shadow comes back after it
  const hold = { in() { if (inside) return; inside = true; for (const k of SWAP) { own[k] = P[k]; P[k] = S[k]; } }, out() { if (!inside) return; inside = false; for (const k of SWAP) { S[k] = P[k]; P[k] = own[k]; } } };
  const A = P.arm = {
    P, kind: 'body', size: P.size, K: { hip: P.hip0 }, height: 1.68 * P.size, hip0: null, cradle_: null, vx: 0, vz: 0, t: 0, says: false, taken: false, shadow: null,
    get on() { return (lent || P.on) && !!B.group.parent; }, lie: 0, get stage() { return null; },
    get x() { return at.x + wx() * c + wz() * s; }, get z() { return at.z - wx() * s + wz() * c; }, get y() { return (at.y || 0) + (lent && !inside ? S.y : P.y); }, get yaw() { return turn + (lent && !inside ? S.yaw : P.yaw); },
    set x(v) { A.set(v, A.y, A.z); }, set z(v) { A.set(A.x, A.y, v); }, set y(v) { if (lent) S.y = v - (at.y || 0); }, set yaw(v) { if (lent) S.yaw = v - turn; },
    get cradle() { return A.cradle_; }, set cradle(C0) { if (!C0 && A.cradle_) plant = true; A.cradle_ = C0; if (lent) S.cradle = C0 ? C : null; if (C0) { own_.r = C0; flat(C0); } },
    set(x, y, z, yaw) { if (!lent) return A; const dx = x - at.x, dz = z - at.z, nx = dx * c - dz * s, nz = dx * s + dz * c; if (!A.cradle_ && hypot(nx - S.x, nz - S.z) > 1.2) plant = true; S.x = nx; S.z = nz; S.y = y - (at.y || 0); if (yaw !== undefined) S.yaw = yaw - turn; return A; },
    play(m) { move = m; T = 0; return A; }, mood() { return A; }, look(x, y, z) { eye = x === null || x === undefined ? null : (eyes[0] = x, eyes[1] = y, eyes[2] = z, eyes); return A; }, fade(k) { shown = k; return A; }, get shown() { return lent ? shown : 1; }, show() { return A; }, talk(on = true) { A.says = !!on; return A; },
    at(n) { if (n !== 'head') return null; const q = A.cradle_, h = 0.62 * P.size; return q ? { x: q.x + q.r[3] * h, y: q.y + q.r[4] * h + 0.12, z: q.z + q.r[5] * h } : { x: A.x, y: A.y + 1.62 * P.size, z: A.z }; },
    // -> where the shadow is now, in metres of the world: that is home, also when it walks on
    lend() {
      if (lent) return home; for (const k of SWAP) S[k] = P[k]; S.g = P.g.slice(); S.on = true; S.hidden = false; S.veil = 1; S.glow = 0; S.air = 0; S.lift = 0; S.asleep = false; if (P.foot) S.foot = [null, null]; S.cradle = null; lent = true; shown = 1; eye = null; snap = P.snap; P.snap = () => {}; (B.lent ||= new Set()).add(hold); hold.pose = dt => { if (!A.cradle_) mien(dt); };
      home ||= { get x() { return at.x + P.x * c + P.z * s; }, get y() { return (at.y || 0) + P.y; }, get z() { return at.z - P.x * s + P.z * c; }, get yaw() { return turn + P.yaw; }, get gone() { return !P.on || P.hidden && !site; } }; seen = B.turns; return home;
    },
    free() { if (!lent) return; hold.out(); lent = false; A.cradle_ = null; B.lent.delete(hold); P.snap = snap; P.cradle = null; for (const e of P.own) if (e.mine) { P.bare(e.name, false); e.mine = false; } B.lose(P, false); },
    again(dt) { if (!lent) return; for (const e of P.own) { const v = inHand(e.at); if (v !== !!e.mine) { e.mine = v; P.bare(e.name, v); } } hold.in(); P.seen = true; mien(dt); if (plant && !P.cradle) { plant = false; B.plant(P); P.pace = 0; } B.pose(P, min(dt, 0.1)); hold.out(); }, // in your arms, after you were drawn yourself
    // last of all in a picture. When their own land did not draw its people this time (you are far from it), it is done here
    late(dt, eye_, indoors) { if (!lent) return; S.room += ((site ? indoors : 0) - S.room) * min(1, dt * 3); if (!A.cradle_ && B.turns === seen || !B.group.visible) { B.group.visible = true; const x = eye_.x - at.x, z = eye_.z - at.z; eyeIn.x = x * c - z * s; eyeIn.y = eye_.y - (at.y || 0); eyeIn.z = x * s + z * c; B.update(dt, eyeIn, () => true); } seen = B.turns; B.lose(P, shown < 0.35); B.now(); },
    get lent() { return lent; },
  }; const eyeIn = { x: 0, y: 0, z: 0 }; return A;
}
