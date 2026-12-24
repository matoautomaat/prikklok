// CHEN'S GARDEN: what you can do there. Sit down and eat what is brought, jump on the trampoline, swing, slide, play
// table tennis against a server, throw at the basket, ring the bell, take a warm box, stroke the elephants, feed the koi.
// Everything works the same: walk up to it, press the one quiet button. Then the jump button does it (tap, or hold and let
// go), and the quiet button is the way out. Two rings show when: tap when the big one has become as small as the little one.
//
//   const play = createRestoPlay({ W, C, w, cam, look, fx, audio, ui, me, p, X, you, input, at, plan, yard, inn, garden, house, crowd, store, pack, t })
//   play.near        what you could do right here: { id, kind, d, x, y, z, icon, label, use() } or null; while you do something: the way out
//   play.busy        '' or what you are doing. Then your runner stands still beside it and only the figure plays:
//   play.hands(r)      every step of the rules: what the thumb does (input.read())
//   play.pose(at, X)   every picture, before people.pose: where the figure is and how it sits, hangs or jumps
//   play.update(dt, night)  every picture;  play.use(), play.stop(), play.view { dist, up } | null, play.dispose()
// The rules (timing, scores) are the plain functions at the top: no picture, so they run in a test.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createRestoSound } from './resto_sound.js';
import { createSeats } from './resto_seat.js';
import { createSitter } from './resto_sit.js';
import { createEater } from './resto_eat.js';
import { createWay, groundOf, GATE, BOX } from './crowd_way.js';

const { sin, cos, abs, min, max, PI, hypot, sqrt, sign, atan2 } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const wrap = a => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };

// ============================================================ the rules
// ---- eating: a beat, and a bite for every tap. On the beat the bite is bigger; nobody can do it wrong
export const BEAT = 0.85, PLATE = 9;
export const newMeal = kind => ({ kind, left: PLATE, t: 0, last: -9, good: 0 });
export const onBeat = t => { const f = t / BEAT; return abs(f - Math.round(f)) * BEAT; }; // seconds from the nearest beat
export function bite(m) { if (m.left <= 0 || m.t - m.last < 0.32) return 0; m.last = m.t; const n = onBeat(m.t) < 0.15 ? 2 : 1; if (n > 1) m.good++; m.left = max(0, m.left - n); return n; }

// ---- trampoline: tap when you land and you go higher; without a tap you slowly come to rest
export const MAT = { G: 12, low: 0.4, high: 2.7, touch: 0.26, good: 0.24, best: 0.1 };
export const newBounce = () => ({ y: 0, v: sqrt(2 * MAT.G * 0.6), h: 0.6, air: true, t: 0, c: 0, tap: -9, row: 0, end: false });
export const tapBounce = b => { b.tap = b.t; };
function fly(b, dt) { b.y += b.v * dt - MAT.G * dt * dt * 0.5; b.v -= MAT.G * dt; }
export function stepBounce(b, dt) { // -> null | 'land' | 'soft' | 'good' | 'best' (you leave the mat again) | 'end'
  // Keep the part of a frame after contact or take-off, even at low frame rates.
  b.t += dt; const landing = b.air;
  if (b.air) {
    const until = toMat(b);
    if (until > dt) { fly(b, dt); return null; }
    b.air = false; b.c = dt - until; b.v = 0;
  } else b.c += dt;
  const deep = 0.1 + 0.07 * b.h; b.y = -deep * sin(min(1, b.c / MAT.touch) * PI);
  if (b.c < MAT.touch) return landing ? 'land' : null;
  const left = b.c - MAT.touch, e = abs(b.t - left - b.tap - MAT.touch * 0.75), k = e <= MAT.best ? 'best' : e <= MAT.good ? 'good' : 'soft'; b.y = 0; b.tap = -9;
  if (b.end) return 'end'; b.h = clamp(k === 'best' ? b.h + 0.5 : k === 'good' ? b.h + 0.22 : b.h * 0.78, MAT.low, MAT.high); b.row = k === 'soft' ? 0 : b.row + 1; b.v = sqrt(2 * MAT.G * b.h); b.air = true; fly(b, left); return k;
}
export const toMat = b => (b.air ? (b.v + sqrt(max(0, b.v * b.v + 2 * MAT.G * b.y))) / MAT.G : 0); // seconds until you touch it

// ---- swing: a pendulum. a: how far forward (rad), w: how fast. A push helps when it goes along with the swing
export const ROPE = { g: 9.8, most: 0.86 };
export const newSwing = () => ({ a: 0.12, w: 0 });
export function pushSwing(s) { const q = 1 - abs(s.a) / 0.5; if (q <= 0) return 0; s.w += (s.w < 0 ? -1 : 1) * (0.2 + 0.42 * q); return q > 0.6 ? 2 : 1; }
export function stepSwing(s, dt, L, push = 0) {
  const steps = max(1, Math.ceil(dt * 120)), h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const help = push && (sign(push) === sign(s.w) || abs(s.w) < 0.12) ? push * 0.75 : 0, over = max(0, abs(s.a) - ROPE.most);
    s.w += (-ROPE.g / L * sin(s.a) - s.w * (0.05 + over * 14) + help) * h; s.a += s.w * h;
  }
  return s;
}
export const letGo = (s, L) => ({ f: s.w * L * cos(s.a), up: max(1.5, s.w * L * sin(s.a) + 2.4) }); // how fast you fly on: forward and up, m/s

// ---- table tennis: first to five. The ball comes in T seconds; tap within WIN of that and it goes back
export const PONG = { to: 5, win: 0.2, best: 0.075 };
export const newPong = () => ({ a: 0, b: 0, phase: 'wait', t: 0, T: 1, rally: 0, rest: 0, fast: false, u: 0 });
export function stepPong(g, dt, tap, roll = Math.random) { // a: you, b: the server. -> null | 'serve' | 'hit' | 'smash' | 'air' (hit nothing) | 'back' | 'point' | 'lost' | 'won' | 'over'
  if (g.phase === 'end') return null; g.t += dt; g.rest = max(0, g.rest - dt);
  if (g.phase === 'wait') { g.u = 0; if (g.t < 1) return null; g.phase = 'here'; g.t = 0; g.T = 1.15; g.rally = 0; g.fast = false; return 'serve'; }
  const point = mine => { g[mine ? 'a' : 'b']++; g.t = 0; g.phase = max(g.a, g.b) >= PONG.to ? 'end' : 'wait'; return g.phase === 'end' ? (mine ? 'won' : 'over') : mine ? 'point' : 'lost'; };
  g.u = g.t / g.T;
  if (g.phase === 'here') {
    if (tap && !g.rest) { const e = abs(g.t - g.T); if (e <= PONG.win) { g.fast = e <= PONG.best; g.rally++; g.phase = 'there'; g.u = g.t = 0; g.T = g.fast ? 0.6 : 0.85; return g.fast ? 'smash' : 'hit'; } if (g.t > g.T * 0.45) { g.rest = 0.4; return 'air'; } }
    return g.t > g.T + PONG.win ? point(false) : null;
  }
  if (g.t < g.T) return null;
  const back = 0.92 - (g.fast ? 0.36 : 0) - g.rally * 0.035 - max(0, g.b - g.a) * 0.09; if (roll() > back) return point(true); // who is behind gets it a little easier
  g.phase = 'here'; g.u = g.t = 0; g.T = max(0.72, 1.12 - g.rally * 0.045); return 'back';
}

// ---- basket: hold, the ring closes and opens again, let go at the right moment
export const HOOP = { round: 1.15, best: 0.09, ring: 0.2 };
export const reachOf = t => { const f = (t / HOOP.round) % 2; return f > 1 ? 2 - f : f; }; // 0..1 and back; 1 = now
export function shot(k, roll = Math.random) { const e = 1 - k; return e <= HOOP.best ? { in: true, clean: true, off: 0 } : e <= HOOP.ring ? { in: roll() < 0.6, clean: false, off: 0.2 } : { in: false, clean: false, off: 0.24 + min(0.5, e * 0.7) }; }

// ============================================================ the figure: an arm that reaches for a point
const Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), QX = new THREE.Quaternion(), V0 = new THREE.Vector3(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), POLE = new THREE.Vector3(), AX = new THREE.Vector3(1, 0, 0);
const DOWN = { l: new THREE.Vector3(cos(0.8727), -sin(0.8727), 0), r: new THREE.Vector3(-cos(0.8727), -sin(0.8727), 0) }, UP_ = 0.222, FORE = 0.265; // rest pose of the arms (art/sky/rig.py), and their lengths to the middle of the palm
const CHAIN = { l: ['hips', 'spine', 'chest', 'shoulder_l'], r: ['hips', 'spine', 'chest', 'shoulder_r'] };
function reach(by, s, T, k, tilt, grip = 0.9) { // T: a point in the axes of the figure (x to its left, z ahead), k: how much
  const up = by['upperarm_' + s], fore = by['forearm_' + s], hand = by['hand_' + s]; if (k <= 0.01 || !up) return;
  V0.set(0, 0, 0); Q0.identity(); for (const n of CHAIN[s]) { V0.add(V1.copy(by[n].position).applyQuaternion(Q0)); Q0.multiply(by[n].quaternion); } V0.add(V1.copy(up.position).applyQuaternion(Q0));
  V1.set(T[0], T[1], T[2]); if (tilt) V1.applyQuaternion(QX); V1.sub(V0); const d = clamp(V1.length(), 0.1, UP_ + FORE - 0.004); V1.normalize();
  const c = (UP_ * UP_ + d * d - FORE * FORE) / (2 * UP_ * d), h = sqrt(max(0, 1 - c * c)); POLE.set(s === 'l' ? 0.7 : -0.7, -1, -0.35); POLE.addScaledVector(V1, -POLE.dot(V1)).normalize(); // the elbow hangs down and out
  V2.copy(V1).multiplyScalar(c).addScaledVector(POLE, h); V3.copy(V1).multiplyScalar(d).addScaledVector(V2, -UP_).normalize();
  Q1.setFromUnitVectors(DOWN[s], V2); Q2.setFromUnitVectors(DOWN[s], V3); fore.quaternion.slerp(V4q.copy(Q1).invert().multiply(Q2), k); up.quaternion.slerp(Q0.invert().multiply(Q1), k); hand.quaternion.slerp(Q2.identity(), k);
  const f = by['fingers_' + s]; if (f && grip) f.quaternion.slerp(Q2.setFromAxisAngle(V3.set(0, 0, 1), (s === 'l' ? -1 : 1) * grip), k);
}
const V4q = new THREE.Quaternion();
function bendTo(F) { return by => { // on top of the clip, for this picture
  if (F.k <= 0.01) return; QX.setFromAxisAngle(AX, F.tilt * F.k); const turn = (n, a) => { if (a && by[n]) by[n].quaternion.multiply(Q2.setFromAxisAngle(AX, a * F.k)); };
  if (F.tilt) { by.hips.position.applyQuaternion(QX); by.hips.quaternion.premultiply(QX); }
  turn('shin_l', F.knee); turn('shin_r', F.knee); turn('spine', F.lean); turn('head', F.nod);
  if (F.l) reach(by, 'l', F.l, F.k * F.lk, F.tilt); if (F.r) reach(by, 'r', F.r, F.k * F.rk, F.tilt);
}; }

// ============================================================ the place
export const DISHES = { noodles: ['Bami', '炒面'], curry: ['Curry', '咖喱'], rice: ['Nasi', '炒饭'], babi: ['Babi pangang', '脆皮烤肉'], scampi: ['Scampi', '大虾'], dumplings: ['Dumplings', '饺子'], soup: ['Soep', '热汤'], duck: ['Pekingeend', '烤鸭'], rolls: ['Loempia', '春卷'] };
const FOOD = Object.keys(DISHES), SIT = 0.42; // SIT: how high the edge is in the clip 'sit'

export function createRestoPlay(env) {
  const { C, w, cam = null, look, fx, ui, me, p, X, you, input = null, at, plan, yard, inn = null, garden = null, crowd = null, store = null, pack = null, t } = env;
  const word = (k, o, icon) => ui.say(t('resto.' + k, o), { icon, ms: 2600 }), told = new Set(), once = (k, icon) => { if (!told.has(k)) { told.add(k); word(k, null, icon); } };
  const S = env.sound || createRestoSound(() => env.audio, { plan, yard }), P = { ...yard.PLAY, pingpong: yard.PLAY.pingpong && { at: [yard.PLAY.pingpong.at[0], yard.PLAY.pingpong.at[1], yard.PLAY.pingpong.at[2] + PI / 2] } }, co = cos(at.yaw), si = sin(at.yaw), R = Math.random;
  const world = (x, y, z, o = {}) => { o.x = at.x + x * co + z * si; o.y = at.y + y; o.z = at.z - x * si + z * co; return o; }, site = { x: 0, y: 0, z: 0 };
  const here = () => { const x = me.x - at.x, z = me.z - at.z; site.x = x * co - z * si; site.z = x * si + z * co; site.y = me.y - at.y; return site; };
  const ahead = (q, f, s = 0) => [q[0] + sin(q[2]) * f + cos(q[2]) * s, q[1] + cos(q[2]) * f - sin(q[2]) * s]; // f metres before it, s to its left

  // ---- where you can do what. r: how near, plus: how much it wants to be chosen
  const spots = [], spot = (kind, id, x, y, z, r, icon, o = {}) => { const s = { kind, id, sx: x, sy: y, sz: z, r, plus: 0, ...o, ...world(o.to?.[0] ?? x, y, o.to?.[2] ?? z), icon, d: 0, label: t('resto.' + kind), use: () => go(s) }; spots.push(s); return s; };
  function build() {
    spots.length = 0;
    for (const s of [...(inn?.seats || plan.SEATS), ...(garden?.seats || [])]) spot('sit', s.id, s.x, s.y, s.z, 1.15, 'sit', { seat: s, plus: -0.35 });
    const T = P.trampoline, W = P.swing, G = P.slide, N = P.pingpong, B = P.basket;
    if (T) spot('tramp', 'tramp', T.at[0], 0, T.at[1], T.r + 1, 'jump', { plus: T.r });
    if (W) for (let i = 0; i < (W.seats || 2); i++) { const [x, z] = ahead(W.at, 0, (i ? 1 : -1) * (W.half ?? 0.62)); spot('swing', 'swing' + i, x, 0, z, 1.5, 'swing', { i }); }
    if (G) { const [x, z] = ahead(G.at, -(G.back ?? 0.9)); spot('slide', 'slide', x, 0, z, 1.7, 'slide'); }
    if (N) { const [x, z] = ahead(N.at, -1.95); spot('pong', 'pong', x, 0, z, 1.9, 'bat', { plus: 0.4 }); }
    if (B) { const [x, z] = ahead(B.at, (B.out ?? 0.6) + 3.1); spot('hoop', 'hoop', x, 0, z, 2, 'ball', { plus: 0.4 }); }
    const b = plan.THINGS.bell; if (b) spot('bell', 'bell', b[0] + 0.85, plan.FLOOR, b[1], 1.1, 'bell', { plus: 0.7, to: [b[0], plan.FLOOR + plan.BAR.h + 0.08, b[1]] });
    const m = yard.SIGNS.machines; if (m) { const [x, z] = ahead(m, 0.95), [u, v] = ahead(m, 0.35); spot('box', 'box', x, 0, z, 1.4, 'bowl', { plus: 0.4, to: [u, 0.7, v] }); }
    (yard.ELEPHANTS || []).forEach((e, i) => { const [x, z] = ahead(e, 0.75); spot('eleph', 'eleph' + i, x, 0, z, 1.25, 'hand', { plus: 0.3, to: [e[0] + sin(e[2]) * 0.2, 0.88, e[1] + cos(e[2]) * 0.2] }); });
    if (yard.POND) spot('koi', 'koi', 0, 0, 0, 1.3, 'fish', { pond: yard.POND.box });
  }
  build();

  // ---- small things: made at first use, one stroke each
  const own = [], col = new THREE.Color();
  const paint = (g, c) => { col.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const thing = (parts, shade = true) => { const g = THREE.mergeGeometries(parts.map(([h, c]) => paint(h.index ? h.toNonIndexed() : h, c))), m = new THREE.Mesh(g, look.toon({ kind: 'plain', color: '#ffffff', vertexColors: true })); for (const [h] of parts) h.dispose(); own.push(g); m.castShadow = shade; m.receiveShadow = true; m.visible = false; w.scene.add(m); return m; };
  const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), ball = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
  const MAKE = {
    dish: () => thing([[cyl(0.13, 0.08, 0.03, 20).translate(0, 0.015, 0), '#f6f1e6'], [cyl(0.105, 0.1, 0.012, 20).translate(0, 0.034, 0), '#e6ddcb'], [ball(0.085, 14, 8).scale(1, 0.55, 1).translate(0, 0.036, 0), '#e2a24c'], [ball(0.03, 8, 6).translate(0.03, 0.085, 0.02), '#c4552d'], [ball(0.022, 8, 6).translate(-0.035, 0.08, -0.01), '#6f9a45']]),
    bat: () => thing([[cyl(0.082, 0.082, 0.007, 22).rotateX(PI / 2).translate(0, 0.13, 0.005), '#b8322b'], [cyl(0.082, 0.082, 0.007, 22).rotateX(PI / 2).translate(0, 0.13, -0.005), '#2a2624'], [box(0.026, 0.1, 0.02), '#d8a868']]),
    bat2: () => thing([[cyl(0.082, 0.082, 0.007, 22).rotateX(PI / 2).translate(0, 0.13, 0.005), '#2f6fa8'], [cyl(0.082, 0.082, 0.007, 22).rotateX(PI / 2).translate(0, 0.13, -0.005), '#2a2624'], [box(0.026, 0.1, 0.02), '#d8a868']]),
    pong: () => thing([[ball(0.024, 10, 8), '#fff7e8']]),
    hoop: () => { const r = [[ball(0.12, 22, 16), '#d9762f']]; for (const q of [g => g, g => g.rotateY(PI / 2), g => g.rotateX(PI / 2)]) r.push([q(new THREE.TorusGeometry(0.1202, 0.0028, 4, 28)), '#3b2418']); return thing(r); },
    box: () => thing([[box(0.2, 0.07, 0.15).translate(0, 0.035, 0), '#c8433a'], [box(0.206, 0.014, 0.156).translate(0, 0.075, 0), '#f4ead6'], [box(0.03, 0.088, 0.16).translate(0, 0.042, 0), '#e3b65a']]),
  }, made = {}, prop = k => made[k] ||= MAKE[k](), hide = k => { if (made[k]) { made[k].visible = false; if (made[k].parent !== w.scene) w.scene.add(made[k]); } };
  const inHand = (k, s = 'r', rx = 0, ry = 0, rz = 0) => { const m = prop(k), h = you.bones['hand_' + s]; if (m.parent !== h) h.add(m); m.position.set((s === 'r' ? -1 : 1) * 0.045, -0.052, 0.012); m.rotation.set(rx, ry, rz); m.visible = true; return m; };

  // the two rings: tap when the big one meets the small one
  const rings = new THREE.Group(), ringG = new THREE.RingGeometry(0.9, 1, 48), ringM = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: '#fff4d6', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false })), ring = ringM.map(m => { const o = new THREE.Mesh(ringG, m); o.renderOrder = 7; rings.add(o); return o; }); own.push(ringG, ...ringM); rings.visible = false; w.scene.add(rings);
  let ringA = 0, ringGlow = 0;
  function cue(x, y, z, r, far, on = 1) { // site metres; far 0..1: how long to go
    ringA = on; world(x, y, z, rings.position); rings.quaternion.copy(w.camera.quaternion); ring[0].scale.setScalar(r); ring[1].scale.setScalar(r * (1 + clamp(far) * 1.5)); const now = far < 0.12;
    ringM[0].opacity = 0.5 * on + ringGlow * 0.4; ringM[1].opacity = on * (1 - clamp(far)) * 0.95; ringM[0].color.set(ringGlow > 0.05 ? '#ffd76a' : '#fff4d6'); ringM[1].color.set(now ? '#ffd76a' : '#fff4d6'); rings.visible = on > 0.02;
  }
  const noCue = () => { ringA = 0; rings.visible = false; };

  // ============================================================ doing something
  let A = null, near = null, lookT = 0, boxed = false, lastDish = '', night = 0; const H = { tap: false, hold: false, up: false, x: 0, z: 0, held: false };
  const F = { x: 0, y: 0, z: 0, yaw: 0, anim: null, face: undefined, tilt: 0, knee: 0, lean: 0, nod: 0, l: null, r: null, lk: 1, rk: 1, k: 0 }, bend = bendTo(F), L3 = [0, 0, 0], R3 = [0, 0, 0], O = { x: 0, y: 0, z: 0 };
  const left = (x, y, z, k = 1) => { L3[0] = x; L3[1] = y; L3[2] = z; F.l = L3; F.lk = k; }, right = (x, y, z, k = 1) => { R3[0] = x; R3[1] = y; R3[2] = z; F.r = R3; F.rk = k; };
  const hearts = (x, y, z) => { world(x, y, z, O); fx.burst?.('hearts', O.x, O.y, O.z); }, burst = (k, x, y, z, o) => { world(x, y, z, O); fx.burst?.(k, O.x, O.y, O.z, o); }, buzz = n => input?.tick?.(n);
  const side = (v, pitch) => { if (!cam) return; const yaw = wrap(v + at.yaw), turn = abs(wrap(yaw - cam.yaw)); if (turn > 0.45) cam.glide?.(0.26 + 0.36 * turn / PI); cam.yaw = yaw; if (pitch != null) cam.pitch = pitch; cam.hands = 0.6; };

  function go(s) {
    if (A || !DO[s.kind]) return; A = { s, kind: s.kind, t: 0, k: 0, out: false, fromYaw: me.yaw }; Object.assign(F, { anim: null, face: undefined, tilt: 0, knee: 0, lean: 0, nod: 0, l: null, r: null, k: 0 }); H.tap = H.up = H.hold = false; H.held = true; H.x = H.z = 0;
    p.vx = p.vz = 0; DO[s.kind].go(A, s); input?.show?.(DO[s.kind].art || 'jump', 'back', true); near = null; exit();
  }
  // the way out, on the quiet button
  const OUT = { id: 'out', kind: 'out', d: 0, x: 0, y: 0, z: 0, icon: 'back', label: '', use: () => leave() }; let outKey = '';
  function exit(k = DO[A.kind].exit || 'stop') { if (DO[A.kind].quick) { near = null; return; } if (k !== outKey) { outKey = k; OUT.id = 'out.' + k; OUT.label = t('resto.' + k); } near = OUT; }
  function leave() { if (!A || A.out) return; if (DO[A.kind].leave?.(A) === false) return; out(); }
  function out() { if (!A || A.out) return; A.out = true; A.k = min(A.k, 1); noCue(); F.face = undefined; }
  function done() { pend = null; const a = A; A = null; outKey = ''; noCue(); DO[a.kind].end?.(a); dine.end(); for (const k of ['bat', 'bat2', 'pong', 'hoop', 'box']) hide(k); X.anim = null; X.bend = null; X.fade = X.stepx = X.stepz = undefined; X.face = undefined; near = null; lookT = 0; }
  let pend = null; const stand = (x, z, yaw, v, then, y) => { pend = { x, z, yaw, v, then, y }; }; // your runner goes on from there: set within a step of the rules, so nothing flickers
  function land() { const { x, z, yaw, v, then, y } = pend; pend = null; world(x, v ? v.y : y ?? 0.03, z, O); p.x = O.x; p.y = O.y; p.z = O.z; p.yaw = wrap(yaw + at.yaw); p.vx = p.vy = p.vz = 0; p.ground = null; if (v) { p.vx = sin(p.yaw) * v.f; p.vz = cos(p.yaw) * v.f; p.vy = v.up; p.jumps = 1; p.kick = 0.9; } then(); }

  // ---- a chair: the same curve as the guests have (resto_seat.js); your own figure follows it (resto_sit.js)
  let seats_ = null; const seating = () => crowd?.seating || (seats_ ||= (() => { const l = [...(inn?.seats || plan.SEATS), ...(garden?.seats || [])], solids = groundOf(plan, yard, inn, garden); return createSeats({ seats: l, plan, inn, solids, way: createWay({ solids, seats: l, plan, box: BOX, start: GATE }) }); })()), ways = () => crowd?.way || null, sitter = createSitter();
  const inWay = s => { const p = seating().points(s); return p.shut || p.via.some(o => crowd?.taken?.(o.id)); }; // nobody gets past who sits there already
  const sat = by => { sitter.bend(by); const l = F.lean, n = F.nod; F.lean = 0; bend(by); F.lean = l; F.nod = n; dine.bend(by); }, dine = createEater({ thing, reach });
  function room4(on, c) { // who walks with you gives the chair room, sits down near you and looks; at the end it comes along again
    const N = typeof pack === 'function' ? pack() : pack, nav = N?.nav; if (!nav || !N.calm) return; if (on) { if (nav.song) return; const q = world(c.x, c.y, c.z, {}); nav.song = room4.mine = { x: q.x, y: q.y, z: q.z, good: (x, z) => hypot(x - q.x, z - q.z) > 1.25 }; N.calm(true); } else if (room4.mine) { if (nav.song === room4.mine) { nav.song = null; N.calm(false); } room4.mine = null; }
  }
  function look2(c) { // one slow turn of the camera, from where it is to the nearest side from which you see the table and who sits there
    if (!cam) return; const rel = wrap(cam.yaw - at.yaw - c.yaw), m = rel < 0 ? -1 : 1, yaw = clamp(abs(rel), 0.72, 2.6) * m, turn = abs(yaw - rel), pitch = clamp(cam.pitch ?? 0.3, 0.26, 0.42); cam.glide?.(clamp(turn * 3.2, 1.4, 2.6)); cam.yaw = wrap(yaw + c.yaw + at.yaw); cam.pitch = pitch; cam.hands = 0.6;
  }

  const DO = {
    // ---------------------------------------------------------- a chair, and what comes to the table
    sit: {
      exit: 'up', art: 'bowl', own: true, view: { dist: 3.4 },
      go(a, s) {
        const c = s.seat, T = seating(), pts = T.points(c); crowd?.hold?.(c.id, true); T.hold(c.id, 'me'); a.meal = null; a.wait = 0.25; if (c.table && !c.soft) { a.dish = FOOD.filter(k => k !== lastDish)[Math.floor(R() * (FOOD.length - 1))]; lastDish = a.dish; }
        here(); a.pts = pts; a.T = 0; a.step = 'walk'; a.v = min(1.4, hypot(p.vx, p.vz)); a.y = c.y; const w = ways(), q = [site.x, site.z], l = w?.way?.(q[0], q[1], ...pts.out); a.path = l?.length ? [...l] : [...q, ...pts.out]; if (hypot(a.path[0] - q[0], a.path[1] - q[1]) < 0.35) a.path.splice(0, 2); a.path.push(...pts.out);
        Object.assign(F, { x: q[0], z: q[1], y: site.y, yaw: wrap(p.yaw - at.yaw), k: 1 }); sitter.start(); room4(true, c);
      },
      walk(a, dt) { // to beside the chair, slowly at the end, and turn to it
        const [tx, tz] = a.path, l = a.path, n = l.length, dx = tx - F.x, dz = tz - F.z, d = hypot(dx, dz), last = n <= 2; let far = d; for (let i = 2; i < n; i += 2) far += hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]);
        const want = min(1.35, 0.22 + far * 2.2); a.v += clamp(want - a.v, -dt * 4, dt * 3.5); if (d < (last ? 0.012 : 0.10)) { if (last) { F.x = tx; F.z = tz; } l.splice(0, 2); if (!l.length) a.v = 0; return; }
        const go_ = min(d, a.v * dt), goal = far > 0.30 ? atan2(dx, dz) : a.pts.yaw0; F.x += dx / d * go_; F.z += dz / d * go_; F.vx = dx / d * a.v; F.vz = dz / d * a.v; F.yaw = wrap(F.yaw + clamp(wrap(goal - F.yaw) * min(1, dt * 9), -5 * dt, 5 * dt));
      },
      serve(a) { // somebody brings it; nobody there, or too slow: it is simply there
        const id = a.s.seat.id, there = () => { if (A !== a || a.meal || a.out || a.up) return; a.meal = newMeal(a.dish); a.meal.t = -0.6; S.play('plate', a.s); once('eat', 'bowl'); plate(a, 1); }; a.late = 14;
        const q = crowd?.order ? crowd.order(id, a.dish) : crowd?.serve?.(id, a.dish); if (q?.then) q.then(there, () => (a.late = 0)); else a.late = 0.5; a.there = there;
      },
      free(a) { // on your own feet beside the chair: walk on at once, the chair goes home by itself
        if (pend) return; a.C?.end(); seating().free(a.s.seat.id, 'me'); const q = ways(), ok = !q || q.free(F.x, F.z), [x, z] = ok ? [F.x, F.z] : a.pts.out; F.vx = F.vz = 0; stand(x, z, F.yaw, null, () => { cam?.glide?.(0.8); done(); }, a.s.seat.y + 0.03);
      },
      leave(a) { // up: from the chair, or halfway
        if (a.up) return false; a.up = true; a.stick = 0; near = null; noCue(); dine.end(); F.face = undefined; if (!a.C) { a.out_ = true; return false; } a.C.up(); if (a.meal) { a.gone = true; plate(a, 0, true); } if (a.C.q < 5) a.C.hurry(); return false;
      },
      tick(a, dt) {
        const c = a.s.seat, m = a.meal, push = hypot(H.x, H.z) > 0.6; F.l = F.r = null; F.nod = F.lean = F.knee = 0; F.vx = F.vz = 0; F.anim = null; F.k = 1; if (pend) return; near = a.up ? null : OUT;
        F.y += (a.y - F.y) * min(1, dt * 10); a.stick = push ? (a.stick || 0) + dt : 0; if (!push) a.idle = true; // the thumb that brought you here does not take you away again
        if (!a.C) { if (a.out_ || a.idle && a.stick > 0.12) { a.up = true; return DO.sit.free(a); } if (a.path.length && a.t < 7) return DO.sit.walk(a, dt); a.C = seating().begin(c, 'me'); a.off = [F.x - a.C.now.x, F.z - a.C.now.z, wrap(F.yaw - a.C.now.yaw)]; S.play('chair', a.s); crowd?.call?.(c.id); look2(c); a.look = true; }
        if (a.idle && a.stick > (a.C.done ? 0.22 : 0.12) && !a.up) DO.sit.leave(a); else if (a.up && push && !a.fast) { a.fast = true; a.C.hurry(); }
        const C = a.C, was = C.q, sitting = C.done === 'down', o = sitting ? C.now : C.step(dt), e = Math.exp(-dt * 6), f = a.off; f[0] *= e; f[1] *= e; f[2] *= e; const vx = (o.x + f[0] - F.x) / max(dt, 0.004), vz = (o.z + f[1] - F.z) / max(dt, 0.004);
        F.x = o.x + f[0]; F.z = o.z + f[1]; F.yaw = wrap(o.yaw + f[2]); if (C.q < 2) { F.vx = vx; F.vz = vz; } F.y = a.y + max(0, (c.h ?? (c.soft ? 0.44 : plan.SEAT_H)) - SIT) * ease((C.q - 2) / 1); F.anim = C.q > (a.up ? 3 : 2.35) ? 'sit' : null; F.fade = 0.65; sitter.set(o, a.pts, F, F.y); if (was < 3 && C.q >= 3 || was > 3.9 && C.q <= 3.9 && a.up) S.play('chair', a.s, { vol: 0.5 });
        if (!sitting || a.up) { const to = (h, fn) => { if (h.k > 0.01) { const dx = h.x - F.x, dz = h.z - F.z, s = sin(F.yaw), k = cos(F.yaw); fn(dx * k - dz * s, h.y - F.y + 0.02, dx * s + dz * k, h.k); } }; to(o.L, left); to(o.R, right); if (a.up && (C.done === 'up' || push && C.q <= 1)) DO.sit.free(a); return; }
        if (c.soft || !c.table) { left(0.16, 0.60, 0.22, 0.8); right(-0.16, 0.60, 0.22, 0.8); } else { left(0.17, 0.76, 0.34, 1); right(-0.17, 0.76, 0.34, 1); }
        if (!a.dish) return; if (a.wait > 0) { if ((a.wait -= dt) <= 0) DO.sit.serve(a); return; } if (!m) { if (a.late > 0 && (a.late -= dt) <= 0) a.there(); left(0.17, 0.75, 0.3, 0.8); right(-0.17, 0.75, 0.3, 0.8); return; }
        m.t += dt; const u = m.t - m.last, full = m.left > 0; left(0.17, 0.76, 0.3); F.lean = 0.12;
        if (!dine.on && !a.done_) dine.begin(m.kind, [0, (c.top ?? plan.TABLE_H) + 0.035 + c.y - F.y, 0.47]); if (dine.on) { const q = dine.tick(dt); F.l = null; F.lean = q.lean; F.nod = q.nod; F.face = q.face; if (!full && u > 2.4) dine.lay(); } // the tool, the arm and the mouth: resto_eat.js
        if (full) { const f = ((m.t / BEAT) % 1 + 1) % 1; if (m.t > 0) plateAt(a, O3 => cue(O3[0], O3[1] + 0.1, O3[2], 0.17, 1 - f)); const n = H.tap ? bite(m) : 0; if (n) { S.play(m.kind === 'soup' || m.kind === 'noodles' ? 'slurp' : 'bite', a.s); buzz(8); if (n > 1) { ringGlow = 1; plateAt(a, q => burst('glow', q[0], q[1] + 0.1, q[2], { scale: 0.3 })); } const k = m.left / PLATE; dine.bite(() => { if (A === a && !a.up) plate(a, k); }); if (m.left <= 0) { noCue(); a.fin = 1.4; } } }
        else if (a.fin > 0 && (a.fin -= dt) <= 0) { word('yum', null, 'heart'); S.play('yum', a.s); hearts(c.x, c.y + 1.5, c.z); if (m.good >= 3) burst('petals', c.x, c.y + 1.7, c.z, { n: 12 }); a.clear = 3; }
        else if (a.clear > 0 && (a.clear -= dt) <= 0) { a.done_ = true; dine.end(); F.face = undefined; plate(a, 0, true); }
      },
      end(a) { room4(false); a.C?.end(); seating().free(a.s.seat.id, 'me'); crowd?.done?.(a.s.seat.id); crowd?.hold?.(a.s.seat.id, false); if (a.meal && !a.gone) plate(a, 0, true); F.vx = F.vz = 0; F.fade = undefined; },
    },
    // ---------------------------------------------------------- up and down
    tramp: {
      art: 'jump',
      go(a, s) { a.b = newBounce(); a.y0 = P.trampoline.y ?? 0.62; a.flip = 0; a.best = 0; S.play('hop', s); once('jump', 'jump'); side(me.yaw - at.yaw); },
      tick(a, dt) {
        const b = a.b, [x, z] = P.trampoline.at; F.x = x; F.z = z; F.yaw = a.fromYaw - at.yaw; if (a.k < 1) { F.anim = 'rise'; F.y = a.y0 + 0.5 * a.k; b.v = sqrt(2 * MAT.G * b.h) * 0.3; b.y = 0.5 * a.k; return; }
        if (H.tap) tapBounce(b); const e = stepBounce(b, dt); if (e === 'land') { S.play('spring', a.s, { pitch: 1.12 - b.h * 0.1, vol: 0.4 + b.h * 0.25 }); buzz(10); }
        else if (e === 'end') { S.play('mat', a.s); return out(); } else if (e) { a.flip = 0; if (e !== 'soft') { ringGlow = 1; if (e === 'best') { S.play('good', a.s, { n: b.row }); burst('stars', x, a.y0 + 0.2, z, { n: 6, scale: 0.7 }); } if (b.row && b.row % 5 === 0) word('high', { n: b.row }, 'jump'); } a.do = b.h > 1.7 && e === 'best' ? 1 : 0; }
        F.y = a.y0 + b.y; sink(min(0, b.y)); const T = toMat(b);
        if (b.air) { if (a.do && b.v < 3.2) { a.do = 0; a.flip = 0.5; } if (a.flip > 0) a.flip -= dt; F.anim = a.flip > 0 ? 'flip' : b.v > 1.6 ? 'rise' : b.v > -1.6 ? 'apex' : 'fall'; F.face = b.h > 1.4 ? 'happy' : undefined; } else F.anim = 'land_soft';
        if (!b.end) cue(x, a.y0 + 0.06, z, 0.55, b.air ? T / 0.75 : 0, b.air ? 1 : 0.9);
      },
      leave(a) { if (a.b.end || a.k < 1) return a.k < 1 ? undefined : false; a.b.end = true; noCue(); near = null; return false; }, // first a gentle landing
      end() { sink(0); },
    },
    swing: {
      art: 'hand', exit: 'up',
      go(a, s) { const W = P.swing; a.w = newSwing(); a.h = (W.top ?? 2.25) - 0.05; a.L = a.h - 0.48; a.out0 = 0; S.play('creak', s); once('push', 'swing'); side(W.at[2] - 1.15); },
      tick(a, dt) {
        const W = P.swing, y = W.at[2], q = a.w, was = q.w; let push = 0; if (cam) { const f = wrap(cam.yaw - at.yaw - y); push = clamp(-H.z * cos(f) + H.x * sin(f), -1, 1); if (hypot(H.x, H.z) < 0.3) push = 0; else if (abs(push) < 0.4) push = -H.z; } // the stick helps the way it points
        if (a.k >= 1 && H.tap && !a.out) { const n = pushSwing(q); if (n) { S.play('push', a.s, { vol: 0.5 + n * 0.2 }); buzz(8); if (n > 1) ringGlow = 1; } } stepSwing(q, dt, a.L, a.out ? 0 : push); if (sign(was) !== sign(q.w) && abs(q.a) > 0.15) S.play('creak', a.s, { vol: min(1, abs(q.a) * 1.4), pitch: q.a > 0 ? 1.08 : 0.94 });
        const f = a.L * sin(q.a), tilt = -q.a; F.anim = 'sit'; F.yaw = y; F.tilt = tilt; F.x = a.s.sx + sin(y) * (f + sin(-tilt) * SIT * 1); F.z = a.s.sz + cos(y) * (f + sin(-tilt) * SIT * 1); F.y = a.h - a.L * cos(q.a) - cos(tilt) * SIT;
        F.knee = -0.95 * clamp(q.w * 0.5, -0.5, 1); F.lean = -0.3 * clamp(q.w * 0.5, -0.5, 1); left(0.24, 0.98, 0.03); right(-0.24, 0.98, 0.03); F.face = abs(q.a) > 0.55 ? 'happy' : undefined; hang(a.s.i, q.a);
        const big = q.w * q.w * a.L / 19.6 + 1 - cos(q.a) > 0.12; a.big = big; exit(big ? 'tramp' : 'up'); // fast enough: letting go is a jump
        if (a.k >= 1) cue(a.s.sx, a.h - a.L - 0.02, a.s.sz, 0.3, abs(q.a) / max(0.25, sqrt(q.a * q.a + q.w * q.w * a.L / 9.8)), 0.9);
      },
      fly(a) { const v = letGo(a.w, a.L), y = P.swing.at[2]; S.play('hop', a.s); stand(F.x, F.z, y, { y: F.y + 0.1, f: v.f, up: v.up }, () => { if (A === a) done(); }); },
      leave(a) { // Leave at the point of release, carrying the swing's actual momentum.
        if (!a.big || a.k < 1) return;
        if (!pend) DO.swing.fly(a);
        near = null; noCue(); return false;
      },
      end(a) { loose = { i: a.s.i, a: a.w.a, w: a.w.w * 0.8, L: a.L }; },
    },
    slide: {
      quick: true,
      go(a) { a.g = P.slide; a.h = a.g.h ?? 1.5; a.run = a.g.run ?? 2.7; side(a.g.at[2] + 2.2); },
      tick(a, dt) {
        const g = a.g.at, y = g[2], T = a.t - 0.3, up = clamp(T / 1.05), over = clamp((T - 1.05) / 0.4), go_ = max(0, T - 1.6), D = 0.95, u = min(1, (go_ / D) ** 1.6), put = (f, h) => { [F.x, F.z] = ahead(g, f); F.y = h; }; F.yaw = y; F.l = F.r = null; F.tilt = F.knee = 0;
        if (T < 1.05) { F.anim = 'climb'; put(mix(-(a.g.back ?? 0.62), -0.4, up), a.h * ease(up)); if (floor2(T / 0.26) !== a.step) { a.step = floor2(T / 0.26); S.play('step', a.s); } return; }
        F.anim = 'sit'; const s = 1.15 * a.h / a.run; if (go_ <= 0) { put(mix(-0.4, 0, ease(over)), a.h - SIT * mix(0.2, 1, over)); return; } if (!a.whee) { a.whee = true; S.play('whee', a.s); }
        const k = u * u * (3 - 2 * u) * 0.35 + u * 0.65, slope = atan2(a.h - 0.35, a.run) * clamp(u * 6) * clamp((1 - u) * 5); F.tilt = slope * 0.75; F.knee = -0.9; F.face = 'happy'; const e = [0, SIT * cos(F.tilt), SIT * sin(F.tilt)]; put(a.run * u - e[2], mix(a.h, 0.35, k) - e[1]); left(0.34, 1.25, 0.1); right(-0.34, 1.25, 0.1);
        if (go_ >= D && !a.off) { const [x, z] = ahead(g, a.run + 0.45); S.play('mat', a.s); burst('dust', x, 0, z, { n: 5, floor: 'grass' }); a.off = true; stand(x, z, y, null, () => { if (A === a) { a.k = 0.7; out(); } }); }
      },
    },
    // ---------------------------------------------------------- balls
    pong: {
      art: 'bat', view: { dist: 4.4 },
      go(a) { a.g = newPong(); a.x = 0; a.to = 0; a.from = 0; a.sw = 9; a.sb = 9; a.bx = 0; const [x, z] = ahead(P.pingpong.at, 1.95); crowd?.rival?.(true, { x, y: 0, z, yaw: wrap(P.pingpong.at[2] + PI) }); once('hit', 'bat'); side(P.pingpong.at[2] + 0.16, 0.5); },
      tick(a, dt) {
        const g = a.g, q = P.pingpong.at, was = g.u, ph = g.phase, e = a.k >= 1 && !a.out ? stepPong(g, dt, H.tap) : null, aim = () => { a.from = a.to; a.to = (R() - 0.5) * 1.05; }; a.sw += dt; a.sb += dt;
        if (H.tap && a.k >= 1 && g.phase !== 'end' && a.sw > 0.3) a.sw = 0;
        if (e === 'serve' || e === 'back') { aim(); a.sb = 0; crowd?.swing?.(); S.play('pong', a.s, { pitch: 0.92 }); } else if (e === 'hit' || e === 'smash') { aim(); S.play('pong', a.s, { pitch: e === 'smash' ? 1.12 : 1, vol: e === 'smash' ? 1.2 : 0.9 }); buzz(e === 'smash' ? 16 : 9); if (e === 'smash') ringGlow = 1; }
        else if (e) { if (e === 'point' || e === 'won') { S.play('good', a.s, { n: g.a }); F.face = 'happy'; } else if (e !== 'air') S.play('soft', a.s); if (e === 'won' || e === 'over') { a.fin = 2.2; word(e === 'won' ? 'won' : 'lost', { a: g.a, b: g.b }, e === 'won' ? 'heart' : 'bat'); if (e === 'won') { const [x, z] = ahead(q, -1.9); burst('petals', x, 2, z, { n: 20 }); S.play('yum', a.s); } } else if (e !== 'air') word('score', { a: g.a, b: g.b }, 'bat'); }
        if (g.phase === ph && was < 0.6 && g.u >= 0.6 && ph !== 'wait' && ph !== 'end') S.play('tock', a.s); if (e === 'serve' || e === 'back') F.face = undefined;
        const come = g.phase === 'here', u = clamp(g.u, 0, 1.25), fly = g.phase === 'here' || g.phase === 'there', B = prop('pong'), f0 = come ? 1.62 : -1.62, f = f0 * (1 - 2 * u), sx = mix(a.from, a.to, u); // f: along the table, sx: across
        B.visible = fly && a.k > 0.5; if (fly) { const v = u < 0.6 ? u / 0.6 : (u - 0.6) / 0.4, y = u < 0.6 ? mix(1, 0.785, v) + (g.fast ? 0.2 : 0.5) * v * (1 - v) : 0.785 + 0.42 * v - 0.2 * v * v, [x, z] = ahead(q, f, sx); world(x, y, z, B.position); if (come) cue(x, y, z, 0.13, (g.T - g.t) / 0.8, g.t > 0.12 ? 1 : 0); else noCue(); } else noCue();
        const goal = come ? mix(a.from, a.to, 1) : a.x * 0.5; a.x += (goal * 0.9 + 0.22 - a.x) * min(1, dt * 7); a.bx += ((come ? a.bx * 0.4 : a.to) - a.bx) * min(1, dt * 7); [F.x, F.z] = ahead(q, -1.98, a.x); F.y = 0; F.yaw = q[2]; F.anim = g.phase === 'end' ? (g.a > g.b ? 'cheer' : 'wave') : null; F.lean = 0.14; F.knee = 0;
        const s = a.sw < 0.32 ? sin(a.sw / 0.32 * PI) : 0; if (g.phase !== 'end') { right(-0.26 + 0.34 * s, 0.98 + 0.16 * s, 0.3 + 0.16 * s); left(0.24, 0.98, 0.22, 0.8); } else F.l = F.r = null; inHand('bat', 'r', 0.3 - s * 0.5, 0, -0.7);
        const o = prop('bat2'); o.visible = !crowd?.rival && a.k > 0.5; const [x, z] = ahead(q, 1.72 - (a.sb < 0.3 ? 0.2 * sin(a.sb / 0.3 * PI) : 0), a.bx); world(x, 0.96 + 0.015 * sin(a.t * 3), z, o.position); o.rotation.set(0, q[2] + at.yaw + PI, 0.5);
        if (a.fin > 0 && (a.fin -= dt) <= 0) out();
      },
      end() { crowd?.rival?.(false); },
    },
    hoop: {
      art: 'ball', view: { dist: 5.6 },
      go(a) { a.st = 'hold'; a.pw = 0; a.row = 0; a.b = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0 }; a.u = 0; once('aim', 'ball'); side(P.basket.at[2] + PI + 0.42, 0.08); },
      tick(a, dt) {
        const q = P.basket.at, B = prop('hoop'), b = a.b, ry = P.basket.ring ?? 2.6, far = (P.basket.out ?? 0.6), [rx, rz] = ahead(q, far); [F.x, F.z] = ahead(q, far + 3.1); F.y = 0; F.yaw = wrap(q[2] + PI); F.anim = null; F.knee = 0; B.visible = a.k > 0.4;
        const hand = h => { const [x, z] = ahead(q, far + 3.1 - 0.24); b.x = x; b.y = h; b.z = z; };
        if (a.st === 'hold') { const h = H.hold && a.k >= 1 && !a.out; if (h) a.pw += dt; const k = a.pw > 0 ? reachOf(a.pw) : 0, e = ease(a.pw / 0.25), y = mix(0.98, 1.42, e); hand(y + 0.02); left(0.1, y, 0.24); right(-0.1, y, 0.22); F.lean = 0.1 * e; F.nod = -0.2 * e; F.y = -0.0; b.r += dt * 0.6;
          if (h) cue(rx, ry, rz, 0.27, 1 - k); else if (!a.pw) noCue(); if (H.up && a.pw > 0.05) { const s = a.shot = shot(k); a.st = 'fly'; a.u = 0; a.pw = 0; S.play('hop', a.s, { vol: 0.4 }); noCue(); a.b0 = [b.x, b.y + 0.35, b.z]; const [x, z] = ahead(q, far + (R() < 0.5 && !s.clean && !s.in ? -1 : 1) * s.off); a.b1 = [x, ry + 0.06, z]; buzz(8); } }
        else { a.u += dt; const T = 0.95, u = a.u / T, s = a.shot; b.r += dt * 7; const f = 1 - clamp((a.u - 0.25) / 0.4); left(0.12, 1.62, 0.26, f); right(-0.12, 1.66, 0.28, f); F.nod = -0.2;
          if (a.st === 'fly') { if (u < 1) { b.x = mix(a.b0[0], a.b1[0], u); b.z = mix(a.b0[2], a.b1[2], u); b.y = mix(a.b0[1], a.b1[1], u) + 4.9 * T * T * u * (1 - u); }
            else { a.st = 'fall'; a.u = 0; const [ox, oz] = [sin(q[2]), cos(q[2])]; if (s.in) { S.play(s.clean ? 'swish' : 'rim', a.s, { at: a.b1 }); if (!s.clean) S.play('swish', a.s, { at: a.b1 }); b.x = rx; b.z = rz; b.vx = ox * 0.35; b.vz = oz * 0.35; b.vy = -2.2; a.row++; burst('stars', rx, ry, rz, { n: 8 }); S.play('good', a.s, { n: a.row }); F.face = 'happy'; ringGlow = 1; if (a.row > 1) word('row', { n: a.row }, 'ball'); } else { S.play('rim', a.s, { at: a.b1 }); b.vx = ox * 1.7 + (R() - 0.5); b.vz = oz * 1.7 + (R() - 0.5); b.vy = 2.2; a.row = 0; F.face = undefined; } } }
          else { b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.12 && b.vy < 0) { b.y = 0.12; const v = -b.vy; b.vy = v * 0.62; if (v > 1) S.play('dribble', a.s, { at: [b.x, 0, b.z], vol: min(1, v / 5) }); const [hx, hz] = [F.x - b.x, F.z - b.z], d = hypot(hx, hz) || 1; b.vx = hx / d * min(2.6, d * 1.6); b.vz = hz / d * min(2.6, d * 1.6); } if (a.u > 1.75) { a.st = 'back'; a.b0 = [b.x, b.y, b.z]; a.u = 0; } if (a.st === 'back') a.bk = 0; }
          if (a.st === 'back') { a.bk += dt / 0.25; const [x, z] = ahead(q, far + 2.86), k = ease(a.bk); b.x = mix(a.b0[0], x, k); b.y = mix(a.b0[1], 1, k); b.z = mix(a.b0[2], z, k); if (a.bk >= 1) { a.st = 'hold'; a.pw = 0; F.face = undefined; } } }
        world(b.x, b.y, b.z, B.position); B.rotation.set(-b.r, F.yaw + at.yaw, 0, 'YXZ');
      },
    },
    // ---------------------------------------------------------- a moment: your hand goes there and something happens
    bell: { quick: true, go: a => (a.T = 1), tick(a) { touch(a, a.t < 0.55 ? 1 : 0); if (!a.hit && a.t > 0.42) { a.hit = 1; S.play('bell', a.s); buzz(10); burst('glow', ...a.s.to, { scale: 0.5 }); crowd?.greet?.(); } } },
    eleph: { quick: true, go: a => (a.T = 2.6), tick(a) { const u = a.t < 2.1 ? 1 : 0; touch(a, u, 0.07 * sin(a.t * 5), 0.05 * cos(a.t * 5)); F.face = 'happy'; if (sin(a.t * 5) > 0.95 !== !!a.rub) { a.rub = !a.rub; if (a.rub) S.play('stone', a.s); } if (!a.hit && a.t > 1.1) { a.hit = 1; S.play('good', a.s, { n: 2 }); hearts(a.s.to[0], a.s.to[1] + 0.5, a.s.to[2]); } } },
    koi: {
      quick: true, go(a) { a.T = 1.9; const b = a.s.pond, c = here(); a.c = [clamp(c.x, b[0] + 1, b[2] - 1), clamp(c.z, b[1] + 1, b[3] - 1)]; a.s.to = [a.c[0], 0.9, a.c[1]]; a.n = 0; side(atan2(a.c[0] - c.x, a.c[1] - c.z) + 0.5, 0.5); },
      tick(a) { const u = a.t % 0.62 / 0.62; if (a.t < 1.8) right(-0.14 + 0.05 * sin(u * 6), 0.95 + 0.25 * sin(u * PI), 0.28 + 0.2 * sin(u * PI)); if (a.n < 3 && a.t > 0.35 + a.n * 0.55) { a.n++; const x = a.c[0] + (R() - 0.5) * 1.1, z = a.c[1] + (R() - 0.5) * 1.1, y = yard.POND.y ?? 0.18; burst('water', x, y + 0.05, z, { scale: 0.35 }); S.play('plop', a.s, { at: [x, y, z] }); if (a.n === 1) garden?.fish?.feed?.(a.c[0], a.c[1]); if (a.n === 3) S.play('splash', a.s, { at: [x, y, z] }); } },
    },
    box: { // a warm box, for the ones who walk with you
      quick: true, go(a) { a.dish = FOOD[Math.floor(R() * FOOD.length)]; if (boxed) { a.T = 0.7; word('later', null, 'bowl'); return; } a.T = 5; S.play('hum', a.s); },
      tick(a) {
        if (boxed && !a.mine) return touch(a, a.t < 0.4 ? 1 : 0); if (a.t < 0.6) return touch(a, 1); boxed = a.mine = true; if (a.t < 1.7) return;
        const B = prop('box'), k = ease((a.t - 1.9) / 0.6), q = a.s.to; if (!a.hit) { a.hit = 1; S.play('thunk', a.s); buzz(14); } B.visible = true; const y = F.yaw, hx = F.x + sin(y) * 0.3, hz = F.z + cos(y) * 0.3; world(mix(q[0], hx, k), mix(0.5, 1.0, k), mix(q[2], hz, k), B.position); B.rotation.set(0, y + at.yaw, 0);
        left(0.13, 1.0, 0.29, a.t > 1.8 ? 1 : 0); right(-0.13, 1.0, 0.29, a.t > 1.8 ? 1 : 0); F.face = a.t > 2.4 ? 'happy' : undefined; F.nod = 0.2;
        if (!a.give && a.t > 2.7) { a.give = 1; const n = t.of(DISHES[a.dish]); word('dish', { n }, 'bowl'); S.play('yum', a.s); burst('glow', hx, 1.05, hz, { scale: 0.8 }); gift(); }
      },
    },
  };
  let loose = null; const floor2 = Math.floor;
  const sink = y => garden?.mat?.(-y);
  const hang = (i, a) => garden?.swings?.[i]?.set(a);
  function touch(a, u, dx = 0, dy = 0) { // the right hand to a.s.to
    const q = a.s.to, y = F.yaw, x = q[0] - F.x, z = q[2] - F.z, f = x * sin(y) + z * cos(y), s = x * cos(y) - z * sin(y); a.arm = mix(a.arm || 0, u, 0.2); right(s + dx, q[1] - F.y + dy, min(f, 0.5), a.arm); F.lean = 0.16 * a.arm; F.k = max(F.k, 0.02);
  }
  const plateAt = (a, f) => { const c = a.s.seat; O2[0] = c.x + sin(c.yaw) * 0.47; O2[1] = c.y + (c.top ?? plan.TABLE_H) + 0.02; O2[2] = c.z + cos(c.yaw) * 0.47; return f(O2); }, O2 = [0, 0, 0];
  function plate(a, k, gone = false) { // how much is left; whoever draws the food in this room, or a plate of my own
    const seat = a.s.seat, out = seat.room === 'garden', f = out && garden?.food || inn?.food; if (f) return f(out ? seat : seat.id, gone ? null : a.meal.kind, k);
    const m = prop('dish'); m.visible = !gone; if (gone) return; plateAt(a, q => world(q[0], q[1], q[2], m.position)); m.scale.set(1, max(0.35, k), 1);
  }
  function gift() { // hearts for who walks with you; a dumpling when the world has one for this place (only what the server knows already)
    const s = store?.state, B = typeof pack === 'function' ? pack() : pack; for (const id of s?.team?.walk || []) { const b = B?.at?.(id); if (b) { b.do?.('eat', { then: () => b.do?.('happy') }); fx.burst?.('hearts', b.root.position.x, b.root.position.y + (b.h || 0.8), b.root.position.z); } store.do('pet', { id }).catch(() => {}); }
    const m = spots.find(q => q.kind === 'box'), f = (C?.finds || []).find(q => q.area === 'resto' && q.kind === 'dumpling' && hypot(q.x - m.x, q.z - m.z) < 4); if (f && !((s?.back?.[f.id] || 0) > store.now())) store.do('gather', { ids: [f.id] }).catch(() => {});
  }

  // ============================================================ what is here
  function seek() {
    here(); let b = null, bd = 9; const free = p.ground && !(p.dead > 0) && !p.swim && hypot(p.vx, p.vz) < 7; if (!free) return null;
    if (site.x < plan.SITE.x0 - 4 || site.x > plan.SITE.x1 + 4 || site.z < plan.SITE.z0 - 4 || site.z > plan.SITE.z1 + 4) return null; const room = plan.inRoom(site.x, site.z);
    for (const s of spots) {
      let d; if (s.pond) { const q = s.pond; if (room) continue; d = hypot(max(q[0] - site.x, 0, site.x - q[2]), max(q[1] - site.z, 0, site.z - q[3])); world(clamp(site.x, q[0], q[2]), 0, clamp(site.z, q[1], q[3]), s); }
      else { d = hypot(s.sx - site.x, s.sz - site.z); if (abs(s.sy - site.y) > 1.3 || s.seat && (s.seat.room === 'garden' ? !!room : !room) && d > 0.6) continue; }
      const deep = s.seat && s.seat.room !== 'garden' && seating().points(s.seat).via.length > 0, look = s.seat ? 0.3 * (1 - (sin(p.yaw - at.yaw) * (s.sx - site.x) + cos(p.yaw - at.yaw) * (s.sz - site.z)) / max(d, 0.3)) : 0, q = d - s.plus + (deep ? -0.15 : 0) + look; // the chair you look at goes first: so you also get the one behind it, at the window
      if (d > s.r + (deep ? 0.35 : 0) || q >= bd || s.seat && (crowd?.taken?.(s.seat.id) || inWay(s.seat))) continue; b = s; bd = q; b.d = max(0.1, d - s.plus);
    }
    return b;
  }

  const api = {
    get near() { return near; }, get busy() { return A ? A.kind : ''; }, get seating() { return seating(); }, get view() { return A && (A.kind !== 'sit' || A.look) ? DO[A.kind].view || null : null; }, spots, sound: S, dine, get state() { return A; },
    hands(r) { if (pend) land(); const j = !!r.jump; if (j && !H.held) H.tap = true; if (!j && H.hold) H.up = true; H.hold = j && !(H.held && !H.hold); H.held = j; H.x = r.x; H.z = r.z; },
    update(dt, n = night) {
      night = n; here(); S.update?.(dt, site, plan.inRoom(site.x, site.z), night, cam ? cam.yaw - at.yaw : 0); ringGlow = max(0, ringGlow - dt * 3.5);
      if (loose) { const q = loose; stepSwing(q, dt, q.L); q.w *= 1 - dt * 0.5; if (A?.kind === 'swing' && A.s.i === q.i || abs(q.a) + abs(q.w) < 0.02) { if (A?.kind !== 'swing') hang(q.i, 0); loose = null; } else hang(q.i, q.a); }
      if (A && hypot(p.x - A.s.x, p.z - A.s.z) > 9) done(); // carried off to somewhere else
      if (!A && seats_) seats_.update(dt); if (!A) { if ((lookT -= dt) < 0) { lookT = 0.12; near = seek(); } return; }
      const a = A, D = DO[a.kind]; a.t += dt; if (D.quick && a.kind !== 'slide') { // stand where your hand can reach it
        const x = p.x - at.x, z = p.z - at.z, q = a.s.to; F.x = x * co - z * si; F.z = x * si + z * co; F.y = p.y - at.y; F.yaw = p.yaw - at.yaw; if (q) { const dx = q[0] - F.x, dz = q[2] - F.z, l = hypot(dx, dz) || 1, go = max(0, l - 0.56); F.yaw = atan2(dx, dz); if (!a.s.pond && l < 1.6) { F.x += dx / l * go; F.z += dz / l * go; } } }
      if (D.own) { a.k = 1; D.tick(a, dt); if (seats_) seats_.update(dt); H.tap = H.up = false; return; }
      if (a.out) { a.k -= dt / 0.32; if (a.kind === 'swing') D.tick(a, dt); if (a.k <= 0) return done(); } else { a.k = min(1, a.k + dt / (a.kind === 'tramp' ? 0.4 : 0.32)); D.tick(a, dt); if (A === a && a.T && a.t > a.T) out(); } F.k = A ? ease(a.k) : 0; H.tap = H.up = false;
    },
    pose(o, x) { // between where your runner stands and where you play
      if (!A) return false; const k = F.k, y = F.yaw + at.yaw; world(F.x, F.y, F.z, O); const hop = A.kind === 'tramp' || A.kind === 'swing' ? 0.35 * sin(k * PI) : 0; o.x = mix(o.x, O.x, k); o.y = mix(o.y, O.y, k) + (k < 1 ? hop : 0); o.z = mix(o.z, O.z, k); o.yaw = wrap(o.yaw + wrap(y - o.yaw) * k); o.vx = o.vz = o.vy = 0; o.moving = false;
      x.x = o.x; x.y = o.y; x.z = o.z; x.yaw = o.yaw; x.anim = k > 0.3 ? F.anim : null; x.face = F.face; x.bend = A.kind === 'sit' ? sat : bend; x.fade = A.kind === 'sit' ? F.fade : undefined; if (A.kind === 'sit' && (F.vx || F.vz)) { const s = sin(at.yaw), c = cos(at.yaw); x.gx = -(F.vx * c + F.vz * s); x.gz = -(-F.vx * s + F.vz * c); } x.stepx = A.kind === 'sit' ? -(x.gx || 0) : undefined; x.stepz = A.kind === 'sit' ? -(x.gz || 0) : undefined; // stepx, stepz: friends.js sends them, so a colleague sees you walk to the chair const m = you.motion; if (m && !m.bent) { const f = m.update; m.update = (q, dt, tt, e) => { f(q, dt, tt, e); e?.bend?.(you.bones); }; m.bent = true; } return true; // bend: after the clip, before the clothes swing
    },
    use() { if (A) leave(); else near?.use(); }, stop() { pend = null; if (A) done(); }, again: build, tap() { H.tap = true; },
    dispose() { api.stop(); dine.dispose(); S.dispose?.(); for (const k in made) made[k].removeFromParent(); rings.removeFromParent(); for (const o of own) o.dispose(); },
  };
  return api;
}
