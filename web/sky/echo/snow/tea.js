// WOLKENTUIN, the palace of ice: tea with her. A low table in the great hall; you sit down, pour, warm your hands, blow and sip, as long as you like, and one tap stands you up.
// She comes over, sits opposite you and drinks with you; Tuantuan sits beside with his own cup. A friend takes the third or the fourth seat.
//   const T = createTea(K, { point(name), take(who) -> { B, there(), give() } | null, song() })       fetched by run.js when you are in or before the hall
//   T.near (the button)  T.busy  T.view  T.word  T.update(dt)  T.pose(at, X)  T.hands(r)  T.mate(F, V, dt)  T.stop(now)  T.dispose()
// Sitting down and getting up is the real code of the restaurant (table_me.js); the hands here are led by where the palms really are, so the cup is always between them.
// What a friend hears is the word of the restaurant too: seat.tea.2. Nothing is saved, nothing is given.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createDiner, heardOf, sayOf } from '../table_me.js';
import { hold } from '../dance_body.js';
import { MOVES, G as M } from '../folk_moves.js';
import { createTeaThings, SEATS, STOOL, SIT, TOP, FAR, TABLE, CUP, HIGH, POT } from './tea_things.js';
const { sin, cos, min, max, hypot, atan2, PI, abs } = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, wrap = a => a - TAU * Math.round(a / TAU), V3 = () => new THREE.Vector3();
export const PLACE = { x: -3.4, z: 2.3, y: 4.225 }, HERS = 1, YOURS = [0, 2, 3], LONG = 15.5, POUR = 4.6, VERSE = [12, 32.2], REST = 13, LENS = [PI + .82, 0, PI + .82, 2.94] /* where the lens looks from each seat: from the open side, with nobody before somebody else */; // where the table stands, local; one round of drinking and the pouring in seconds; the verse of her song, and how long it is still after it
// how one round goes: [second, how far the hands are at the cup, how far it is lifted, how near the mouth, how far it is tipped]
const ROUND = [[0, 0, 0, 0, 0], [.7, 1, 0, 0, 0], [1.6, 1, 1, 0, 0], [3.3, 1, 1, 0, 0], [4.1, 1, 1, .72, 0], [5.9, 1, 1, .72, 0], [6.5, 1, 1, 1, 0], [7.0, 1, 1, 1, 1], [8.3, 1, 1, 1, 1], [8.8, 1, 1, 1, 0], [9.7, 1, 1, 0, 0], [13.2, 1, 1, 0, 0], [14.1, 1, 0, 0, 0], [14.7, 0, 0, 0, 0], [LONG, 0, 0, 0, 0]];
export function roundAt(t, o = {}) { t = ((t % LONG) + LONG) % LONG; let i = 1; while (ROUND[i][0] < t) i++; const a = ROUND[i - 1], b = ROUND[i], k = soft((t - a[0]) / (b[0] - a[0] || 1)); o.on = mix(a[1], b[1], k); o.up = mix(a[2], b[2], k); o.near = mix(a[3], b[3], k); o.tip = mix(a[4], b[4], k); o.blow = t > 4.1 && t < 5.9 ? sin((t - 4.1) / 1.8 * PI) : 0; o.sip = t > 6.9 && t < 8.5; return o; }
const TIP = .62, foot = (tip, out) => { const c = cos(tip * TIP), s = sin(tip * TIP); return [HIGH * c - CUP * s, HIGH * s + CUP * c + out]; }; // so far under and before the lips stands the foot of a cup whose rim touches them
const PLAN = { SEAT_H: SIT, TABLE_H: TOP }, SAYS = ['tea_1', 'tea_2', 'tea_3', 'tea_4', 'tea_5'];

export function createTea(K, { point, take, song }) {
  const { X, w, me } = K, H = K.places.H, at = { x: H.x + PLACE.x, y: PLACE.y, z: H.z + PLACE.z }, G = createTeaThings(K, at), p = X.p, cam = X.cam, world = Object.assign((x, y, z, o) => { o.x = x; o.y = y; o.z = z; return o; }, { yaw: 0 }), solid = K.solids.add([{ kind: 'cyl', name: 'tea', x: at.x, y: at.y + TOP, z: at.z, r: TABLE + .02, h: TOP }, ...[...SEATS, STOOL].map((s, i) => ({ kind: 'cyl', name: 'tea seat', x: at.x + s.x, y: at.y + (s.h || SIT), z: at.z + s.z, r: i === 4 ? .22 : .26, h: s.h || SIT }))]) /* and no pet walks through a cushion */;
  const seats = SEATS.map(s => ({ ...s, x: at.x + s.x, z: at.z + s.z, y: at.y, h: SIT, top: TOP, far: .3, table: true })), sound = (n, o) => X.audio?.play?.(n, o), W = new THREE.MeshBasicMaterial({ visible: false }), a = V3(), b = V3(), d = V3(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  const spotOf = s => { const [x, z] = side(s, s.side ?? 1); return { a: x, f: z, side: s.side ?? 1, p: 0, tight: false, f0: .35 }; }, side = (s, k) => [k * .50, .06];
  const local = v => [v.x - at.x, v.y - at.y, v.z - at.z];
  let my = null, near = null, gone = false, T = 0, pull = 0, talked = 0, lines = 0, verse = -1, hushed = false, tries = 0; const guests = new Map();

  // ------------------------------------------------------------ somebody of the game's own shape: you, or a friend
  function drinker(i, pours) {
    const D = createDiner({ scene: w.scene, mat: () => W, plan: PLAN, world, spotOf, plate: s => { const r = G.rest(i); return [at.x + r[0], at.y + TOP, at.z + r[2]]; } }), R = {}, err = { l: V3(), r: V3() }, want = { l: V3(), r: V3() }, palm = { l: V3(), r: V3() }, mouth = V3(), c0 = V3(), hand = V3(); let t = pours ? -POUR : 2 + i * 2.3, leaned = 0, full = pours ? 0 : 1, was = 0, seen = null, gap = 0, touch = 9;
    const S = { D, i, R, get t() { return t; }, get full() { return full; }, get gap() { return gap; }, get lip() { return touch; }, pouring: 0, cup: V3(),
      step(dt, who) { D.step(dt, who); if (D.state !== 'sits') { G.cup(i, undefined, null, full); if (pours) { S.pouring = 0; pot(null); } return; } const o = t; t += dt; roundAt(max(0, t), R); if (t < 0) R.on = R.up = R.near = R.tip = 0; if (o < 0 !== t < 0 || floor(o) !== floor(t)) { R.next = true; }
        if (pours) { S.pouring = t < 0 ? t + POUR : 0; if (S.pouring > 1.9 && S.pouring < 3.2) full = min(1, full + dt / 1.2); } if (R.sip) { full = max(.12, full - dt * .20); } was = R.sip; if (t > 0 && !R.on && full < .4) { if (pours) t = -POUR; else full = 1; } },
      body(c, dt) { // after the body of the diner: the back a little forward, and the two hands
        D.body(c, dt); const B = c.bones, root = c.root.visible !== false; if (D.state !== 'sits') { leaned = 0; return; } const L = D.root, co = cos(L.yaw), si = sin(L.yaw), model = B.hips.parent, u = S.pouring, grab = u ? soft((u - .2) / .7) * (1 - soft((u - 3.9) / .6)) : 0, lift = u ? soft((u - .9) / .6) * (1 - soft((u - 3.3) / .6)) : 0, tilt = u ? soft((u - 1.5) / .5) * (1 - soft((u - 3.0) / .4)) : 0;
        const lean = grab * .36 + R.on * (1 - R.up) * .34 + .03; leaned += (lean - leaned) * min(1, dt * 7); B.spine.quaternion.multiply(q.setFromAxisAngle(X1, leaned)); B.head.quaternion.multiply(q.setFromAxisAngle(X1, -leaned * .5 - R.tip * .16 + R.blow * .05));
        const goal = (v, x, y, z) => v.set(x * co + z * si + L.x, y + L.y, -x * si + z * co + L.z); // of who sits there: x to the left, z ahead, into the world
        model.updateWorldMatrix(true, false); B.head.updateWorldMatrix(true, true); mouth.set(0, .046, .128).applyMatrix4(B.head.matrixWorld); const r = G.rest(i), rx = at.x + r[0], rz = at.z + r[2];
        c0.set(rx, at.y + TOP, rz); goal(a, 0, .74 + .006 * sin(T * 1.5), .30); c0.lerp(a, R.up); b.copy(mouth); { const [fy, fz] = foot(R.tip, .055 * (1 - clamp((R.near - .72) / .28))); b.y -= fy; b.x += si * fz; b.z += co * fz; } if (R.near < .72) b.y -= .02 * (1 - R.near / .72); c0.lerp(b, R.near < .72 ? R.near / .72 : 1); // on the table, before you, at your lips
        const lap = R.on, g = grab; for (const [x, m] of [['l', 1], ['r', -1]]) { goal(a, m * .13, .50, .17); const v = want[x]; b.copy(c0); b.x += co * m * (CUP + .012); b.z -= si * m * (CUP + .012); b.y += .024; v.lerpVectors(a, b, lap); if (x === 'r' && g > 0) { potAt(lift, tilt); hand.set(...POT.handle).applyQuaternion(G.pot.quaternion).add(G.pot.position).add(G.root.position); v.lerp(hand, g); } if (x === 'l' && g > 0) { b.set(rx, at.y + TOP + .03, rz); b.x += co * (CUP + .014); b.z -= si * (CUP + .014); v.lerp(b, g * .9); } }
        for (let k = 0, off = 1; k < 8 && (k < 3 || off > .006); k++) for (const x of ['l', 'r']) { if (x === 'l') off = 0; // where the palm is, not where the wrist is: three small steps bring it there, and on a slow phone, where the arm goes further in one picture, a few more
          if (!k) err[x].multiplyScalar(.9); a.copy(want[x]).add(err[x]); b.copy(a); model.worldToLocal(b); hold(c, x, [b.x, b.y, b.z], 1); const h = B[`hand_${x}`]; h.updateWorldMatrix(true, false); palm[x].set(x === 'l' ? -.012 : .012, -.070, .006).applyMatrix4(h.matrixWorld); err[x].add(d.copy(want[x]).sub(palm[x])); off = max(off, d.length()); if (err[x].length() > .4) err[x].setLength(.4); }
        for (const [x, m] of [['l', -1], ['r', 1]]) { const f = B[`fingers_${x}`], h = B[`thumb_${x}`], k = max(R.on * .55, x === 'r' ? grab * 1.2 : grab * .4); if (f) f.quaternion.slerp(q.setFromAxisAngle(Z1, m * (.12 + k)), 1); if (h && k > .3) h.quaternion.slerp(q.setFromAxisAngle(Z1, m * .4 * k), 1); }
        S.gl = palm.l.distanceTo(want.l); S.gr = palm.r.distanceTo(want.r); gap = max(S.gl, S.gr); if (R.on > .98) { S.cup.addVectors(palm.l, palm.r).multiplyScalar(.5); S.cup.y -= .024; q.setFromAxisAngle(d.set(co, 0, -si), -R.tip * TIP); G.cup(i, local(S.cup), q, full); a.set(-si * CUP, HIGH, -co * CUP).applyQuaternion(q).add(S.cup); touch = a.distanceTo(mouth); } else G.cup(i, undefined, null, full);
        if (pours) { pot(grab > .97 ? palm.r : null, lift, tilt); if (tilt > .85) { a.set(...POT.spout).applyQuaternion(G.pot.quaternion).add(G.pot.position); G.stream([a.x, a.y, a.z], [r[0], TOP + .012 + .03 * full, r[2]]); } else G.stream(null); }
      },
      steam(dt) { S.wait = (S.wait || 0) - dt; if (S.wait > 0 || full < .15) return; S.wait = R.blow > .3 ? .10 : .34; const v = D.state === 'sits' && R.on > .98 ? local(S.cup) : G.rest(i), L = D.root; G.puff(v[0], v[1] + HIGH, v[2], R.blow * .55 * sin(L.yaw), R.blow * .55 * cos(L.yaw), R.blow > .3 ? .6 : 1); },
    };
    // the pot stands to the right of who pours, its spout to the cup; in the hand it hangs from the palm
    const potYaw = () => { const s = seats[i]; return s.yaw + PI / 2 - .12; };
    function potRest() { const s = seats[i], co = cos(s.yaw), si = sin(s.yaw), r = G.rest(i), x = -.235, z = -.05; return [r[0] + x * co + z * si, TOP, r[2] - x * si + z * co]; }
    function potAt(lift, tilt) { const r = potRest(); G.pot.position.set(r[0], r[1] + .135 * lift, r[2]); const yaw = potYaw(); a.set(sin(yaw), 0, cos(yaw)); G.pot.position.addScaledVector(a, .05 * lift); G.pot.quaternion.setFromAxisAngle(d.set(cos(yaw), 0, -sin(yaw)), tilt * .62).multiply(q.setFromAxisAngle(Y, yaw)); }
    function pot(palm, lift = 0, tilt = 0) { potAt(lift, tilt); if (palm) { a.set(...POT.handle).applyQuaternion(G.pot.quaternion); G.pot.position.set(palm.x - at.x - a.x, palm.y - at.y - a.y, palm.z - at.z - a.z); } else G.stream(null); }
    S.pot = pot; return S;
  }

  // ------------------------------------------------------------ she and the little one
  const E = { who: 'e', S: null, stage: '', t: 0, x: 0, z: 0, y: 0, yaw: 0, way: [], low: 0, off: [[0, 0, 0], [0, 0, 0]], cup: V3(), R: {}, full: 1, lip: 9 }, S = { who: 'b', S: null, stage: '', x: 0, z: 0, yaw: 0, way: [] };
  const door = z => (z > 5 ? [[H.x + .8, H.z + 7.3], [H.x + 1.3, H.z + 4.9], [H.x + 1.3, H.z + 1.6]] : []);
  function comes(o) { const c = take(o.who); if (!c) return false; o.S = c; const v = c.B.root.position; o.x = v.x; o.y = v.y; o.z = v.z; o.yaw = c.B.root.rotation.y; o.stage = 'go'; o.t = 0; const inn = door(o.z - H.z); o.way = o === E ? [...inn, [at.x + 1.05, at.z - 1.25], [at.x + .66, at.z - .78], [at.x, at.z - .60]] : [...inn.map(([x, z]) => [x - .5, z]), [at.x + .2, at.z - 1.75], [at.x - 1.25, at.z - 1.45], [at.x + STOOL.x, at.z + STOOL.z]]; return true; }
  function walk(o, dt, v) { const [x, z] = o.way[0] || [o.x, o.z], dx = x - o.x, dz = z - o.z, l = hypot(dx, dz), last = o.way.length < 2; if (l < (last ? .03 : .25)) { o.way.shift(); return !o.way.length; } const s = min(l, v * dt * (last ? clamp(l * 2.2, .3, 1) : 1)); o.x += dx / l * s; o.z += dz / l * s; o.yaw += wrap(atan2(dx, dz) - o.yaw) * min(1, dt * 7); return false; }
  const face = (o, yaw, dt) => { const k = wrap(yaw - o.yaw); o.yaw += k * min(1, dt * 6); return abs(k) < .12; };
  function leaves(o, now) { if (!o.S) return; const B = o.S.B; if (now || !o.S.there()) { if (o === E && B.P) { B.P.seat = .46; if (o.S.there()) B.P.play('idle'); } else if (o.S.there()) B.stop?.(); const s = o.S; o.S = null; o.stage = ''; E.low = o === E ? 0 : E.low; if (o === E) G.cup(HERS); s.give(); return; } if (o.stage === 'go') home(o); else if (o.stage === 'sits') { o.stage = 'up'; o.t = 0; if (o === S) B.stop(); } }
  function home(o) { if (o === E && o.S.guest) return leaves(o, true); const q = point(o === E ? 'eira' : 'pal'); if (!q) return leaves(o, true); o.stage = 'home'; const k = o === E ? 0 : -.5; o.way = [...(o === E ? [[at.x + .62, at.z - .70], [at.x + 1.05, at.z - 1.25]] : [[at.x - 1.25, at.z - 1.45], [at.x + .2, at.z - 1.75]]), [H.x + 1.3 + k, H.z + 1.6], [H.x + 1.3 + k, H.z + 4.9], [H.x + .8 + k, H.z + 7.3], [q.x, q.z]]; }
  const X1 = new THREE.Vector3(1, 0, 0), Z1 = new THREE.Vector3(0, 0, 1), floor = Math.floor;
  function her(dt) {
    if (!E.S) return; if (!E.S.there()) return leaves(E, true); const B = E.S.B, P = B.P; E.t += dt; E.dt = dt; const s = seats[HERS];
    if (E.stage === 'go') { if (walk(E, dt, 1.35)) { E.stage = 'turn'; } } else if (E.stage === 'turn') { if (face(E, s.yaw, dt)) { E.stage = 'down'; E.t = 0; if (P.sips === undefined) P.sips = 0; P.tea = E; MOVES.eira ||= { ...MOVES.any }; MOVES.eira.tea = teaMove; P.play('tea'); } }
    else if (E.stage === 'down') { face(E, s.yaw, dt); E.low = min(1, E.low + dt / 1.1); if (E.low >= 1) { E.stage = 'sits'; E.t = -1.4; } } else if (E.stage === 'sits') face(E, s.yaw, dt);
    else if (E.stage === 'up') { if (roundAt(max(0, E.t0 || 0)).on < .05 || E.t > 1.2) E.low = max(0, E.low - dt / .9); if (!E.low) { P.play('idle'); P.seat = .46; home(E); if (!E.S) return; } } else if (E.stage === 'home') { if (walk(E, dt, 1.45)) return leaves(E, true); }
    const k = soft(E.low), z = mix(at.z - .60, s.z + .02, soft(clamp(E.low * 1.25))); if (E.low > 0) { E.x = at.x; E.z = z; } P.seat = SIT + .01; E.y += (at.y - E.y) * min(1, dt * 8); B.place(E.x, E.y, E.z, E.yaw);
    if (my || E.stage === 'sits') { const h = my ? my.D.root : me; B.lookAt(h.x, (my ? at.y + .78 : me.y + 1.4) + .02, h.z); }
    if (E.stage === 'sits') { roundAt(max(0, E.t), E.R); if (E.R.sip) E.full = max(.15, E.full - dt * .16); else if (!E.R.on && E.full < .4) E.full = 1; } else roundAt(0, E.R); cupOfHers(B, P); E.wait = (E.wait || 0) - dt; if (E.wait <= 0 && E.low > .5) { E.wait = E.R.blow > .3 ? .1 : .36; const v = E.R.on > .98 ? local(E.cup) : G.rest(HERS); G.puff(v[0], v[1] + HIGH, v[2], 0, E.R.blow * .5); }
  }
  // her hands: the folk ask for places, their springs bring them there; what is missing between the palm and where it should be is added, so they really hold the cup
  const palmOf = (P, i) => { const h = P.at(i ? 'handL' : 'handR'), o = i ? M.L : M.R, k = P.c, s = P.size, l = hypot(k[o + 3], k[o + 4], k[o + 5]) || 1, n = hypot(k[o + 6], k[o + 7], k[o + 8]) || 1, x = k[o + 3] / l * .072 + k[o + 6] / n * .014, y = k[o + 4] / l * .072 + k[o + 7] / n * .014, z = k[o + 5] / l * .072 + k[o + 8] / n * .014; return { x: h.x + s * (P.co * x + P.si * z), y: h.y + s * y, z: h.z + s * (-P.si * x + P.co * z) }; };
  const lips = P => { const h = P.at('head'), f = { x: P.x + sin(P.yaw) * 0, z: P.z }, s = P.size; return { x: h.x + P.si * .118 * s, y: h.y - .345 * s * (P.K?.up || 1), z: h.z + P.co * .118 * s }; };
  function teaMove(P, g, t, { hand }) {
    const o = P.tea, R = o.R, dt = o.dt || 1 / 60, L = [0, 0, 0], r = G.rest(HERS), m = lips(P), inn = (x, y, z) => { const dx = x - P.x, dz = z - P.z; L[0] = (dx * P.co - dz * P.si) / P.size; L[1] = (y - P.y) / P.size; L[2] = (dx * P.si + dz * P.co) / P.size; return L; };
    g[M.sit] = soft(o.low); g[M.up] = 0; g[M.lean] = .05 + .16 * (R.on || 0) * (1 - (R.up || 0)); g[M.hp] = .04 - .14 * (R.tip || 0) + .06 * (R.blow || 0); g[M.free] = 1; P.quick = 1.6; P.face = R.sip ? 'shut' : R.blow > .25 ? 'wow' : 'happy';
    const [x0, y0, z0] = inn(at.x + r[0], at.y + TOP, at.z + r[2]).slice(), [mx, my_, mz] = inn(m.x, m.y, m.z), n = R.near < .72 ? R.near / .72 : 1, [fy, away] = foot(R.tip || 0, .055 * (1 - clamp((R.near - .72) / .28))).map(v => v / P.size); let x = mix(x0, 0, R.up || 0), y = mix(y0, .70, R.up || 0), z = mix(z0, .29, R.up || 0); if (R.near > 0) { x = mix(x, mx, n); y = mix(y, my_ - fy, n); z = mix(z, mz + away, n); }
    for (const i of [0, 1]) { const s = i ? 1 : -1, e = o.off[i], on = R.on || 0; if (o.low > .9 && on > 0) { const q = palmOf(P, i), [px, py, pz] = inn(q.x, q.y, q.z), k = min(1, dt * 9); e[0] += (x + s * (CUP + .010) - px) * k; e[1] += (y + .024 - py) * k; e[2] += (z - pz) * k; for (let j = 0; j < 3; j++) e[j] = clamp(e[j], -.5, .5); }
      const cx = (x + s * (CUP + .03) + e[0]) * -s * -1, wx = -s * (x + s * (CUP + .03) + e[0]), lapx = -.06; hand(g, i, mix(lapx, wx, on), mix(.93, y + .43 + e[1], on), mix(.26, z - .05 + e[2], on), on > .4 ? 'cup' : 'fold', mix(.3, .55, on)); }
  }
  function cupOfHers(B, P) { const R = E.R; if (!(R.on > .98) || E.stage !== 'sits') { G.cup(HERS, undefined, null, E.full); return; } const l = palmOf(P, 1), r = palmOf(P, 0); E.cup.set((l.x + r.x) / 2, (l.y + r.y) / 2 - .024, (l.z + r.z) / 2); q.setFromAxisAngle(d.set(P.co, 0, -P.si), -R.tip * TIP); G.cup(HERS, local(E.cup), q, E.full); const m = lips(P); a.set(-P.si * CUP, HIGH, -P.co * CUP).applyQuaternion(q).add(E.cup); E.lip = hypot(a.x - m.x, a.y - m.y, a.z - m.z); E.wide = hypot(l.x - r.x, l.y - r.y, l.z - r.z); }
  function him(dt) { if (!S.S) return; if (!S.S.there()) return leaves(S, true); const B = S.S.B; S.t += dt; let y = at.y; if (S.stage === 'go') { if (walk(S, dt, 1.7)) S.stage = 'turn'; } else if (S.stage === 'turn') { if (face(S, STOOL.yaw, dt)) { S.stage = 'sits'; S.t = 0; B.do('teatime'); } } else if (S.stage === 'up') { S.stage = 'home'; home(S); if (!S.S) return; } else if (S.stage === 'home' && walk(S, dt, 1.7)) return leaves(S, true);
    const d_ = hypot(S.x - at.x - STOOL.x, S.z - at.z - STOOL.z); y += STOOL.h * soft(1 - d_ / .45); B.place(S.x, y, S.z, S.yaw); if (S.stage === 'sits') B.lookAt(my ? my.D.root.x : me.x, at.y + .9, my ? my.D.root.z : me.z); }

  // ------------------------------------------------------------ you
  const taken = i => i === HERS || [...guests.values()].some(g => g.i === i && g.S.D.state && g.S.D.state !== 'done');
  function free() { let k = null; for (const i of YOURS) { if (taken(i)) continue; const s = seats[i], e = hypot(s.x - me.x, s.z - me.z) + (i ? .8 : 0); if (!k || e < k.e) k = { i, e }; } return k?.i ?? null; }
  function sit(i) {
    if (my) return; const s = seats[i], dx = p.x - s.x, dz = p.z - s.z; s.side = dx * cos(s.yaw) - dz * sin(s.yaw) < 0 ? -1 : 1; my = drinker(i, true); G.level[i] = 0; my.D.start(s, { x: p.x, z: p.z, yaw: p.yaw }); p.vx = p.vy = p.vz = 0; talked = 0; lines = 0; verse = -1; pull = 0; X.feel?.tick?.(12); E.full = 1; if (!E.S) comes(E); if (!S.S) comes(S);
    cam.glide?.(1.4); my.lens = { yaw: cam.yaw, pitch: cam.pitch }; cam.yaw = LENS[i]; cam.pitch = .16; cam.hands = 1; // once, at the start: both of you from the open side of the hall. After that the lens is yours, and it goes round the table
  }
  function up(fast) { if (!my || my.D.state === 'out') return; my.D.leave(fast); my.pot(null); sound('tap', { vol: .3 }); leaves(E); leaves(S); quietEnd(); }
  function over() { if (!my) return; const q = my.D.root; if (X.X.body === my.body) X.X.body = null; X.X.face = undefined; X.X.anim = null; my.pot(null); my.D.stop(); my.D.dispose(); G.cup(my.i, undefined, null, 1); my = null; quietEnd(); }
  function stop(now = true) { if (!my && !E.S && !S.S) return; if (now) { over(); leaves(E, true); leaves(S, true); } else up(true); }
  function music(dt) { // one quiet verse of her song, then only the hall for a while
    if (!my || my.D.state !== 'sits' || !E.S || E.stage !== 'sits') return; verse += dt; const s = song(); if (!s) { verse = -1; return; } const l = VERSE[1] - VERSE[0], u = ((verse % (l + REST)) + l + REST) % (l + REST); if (verse >= 0 && u < l) { const k = min(1, u / 1.5, (l - u) / 2.5); if (!s.far(30 + 58 * (1 - k), 'friend', VERSE[0] + u) && u < .5) verse = 0; }
    if (verse < 0) s.far(80, 'friend', VERSE[0]); else if (!hushed) { hushed = true; K.hush(true, 'tea'); }
  }
  function chat(dt) { if (!my || E.stage !== 'sits' || !(E.t > 0)) return; talked -= dt; if (talked > 0 || E.R.near > .1) return; talked = lines < SAYS.length ? 11 : 38; K.say(E.S.B, SAYS[lines++ % SAYS.length]); }
  function quietEnd() { if (hushed) { hushed = false; K.hush(false, 'tea'); } }
  function beside(F) { // a friend who only stands at the table: his pets keep to his own side of it, their way back would lead over the cups
    const x = F.x - at.x, z = F.z - at.z, l = hypot(x, z); if (l < 3.2 && abs((F.o?.y ?? 0) - at.y) < 1) { const k = 1.3 / (l || 1); F.pal = [F.x + x * k, at.y, F.z + z * k]; F.byTea = true; } else if (F.byTea) { F.pal = null; F.byTea = false; }
  }
  const N = {}, tell = (id, o) => Object.assign(N, { id, d: 0, x: at.x, y: at.y + .5, z: at.z, icon: 'hand', name: '' }, o), T_ = {
    G, seats, get my() { return my; }, her: E, him: S, get near() { return near; }, get busy() { return !!my; }, get word() { return my && my.D.state !== 'done' ? sayOf(seats[my.i].id, my.D.state === 'out' ? 'up' : 'tea', 9) : null; }, get playing() { return !!my && my.D.state === 'sits'; },
    get view() { // the lens looks at the middle of all of you, not at you: with the seat you took, the turn and the picture it moves so that both of you and the table stay whole in it
      if (!my || my.D.state === 'out') return null; const tall = w.camera.aspect < 1, o = my.D.root, dx = (at.x - o.x) * (my.i === 3 ? .7 : 1), dz = at.z - .1 - o.z, a = sin(cam.yaw), b = cos(cam.yaw); return { dist: (tall ? 4 : 3.2) - dx * a - dz * b, up: .92, slide: dz * a - dx * b };
    },
    offer(add) { if (my) return; near = null; const i = free(), e = hypot(me.x - at.x, me.z - at.z); if (i === null || e > 2.3 || abs(me.y - at.y) > 1) return; add('tea', { x: at.x, y: at.y, z: at.z }, 2.4, 'sit', K.t('b_tea'), '', () => sit(i)); },
    update(dt) {
      if (gone) return; T += dt; dt = min(dt, .1); if (my) { const h = E.S && E.stage !== 'go' ? [E.x, at.y + 1.05, E.z] : null; my.step(dt, h); my.steam(dt); if (my.D.state === 'done') { p.vx = p.vz = 0; cam.pitch = max(.18, my.lens.pitch); over(); } }
      if (my && my.D.state === 'sits' && (tries -= dt) < 0) { tries = 1; if (!E.S) comes(E); if (!S.S) comes(S); } /* she was still on her way beside you */ her(dt); him(dt); for (const [id, g] of guests) { if (g.seen) { g.seen = false; g.away = 0; } else if (++g.away > 20) { g.S.D.dispose(); G.cup(g.i); guests.delete(id); continue; } } near = my ? tell('up', { label: X.t('resto.up'), use: () => up() }) : null;
      if (my && my.pouring) { const u = my.pouring; if (u > 1.95 && !my.said) { my.said = 1; sound('st_water', { vol: .35, pitch: 1.35 }); } else if (u > 2.5 && my.said === 1) { my.said = 2; sound('st_water', { vol: .28, pitch: 1.55 }); } else if (u > 3.9 && my.said === 2) { my.said = 3; sound('tap', { vol: .22, pitch: 1.5 }); } } else if (my) { my.said = 0; if (my.R.sip && !my.sipped) { my.sipped = true; sound('breath', { vol: .2 }); } else if (!my.R.on && my.sipped) { my.sipped = false; sound('tap', { vol: .18, pitch: 1.6 }); } }
      if ((T_.idle = (T_.idle || 0) - dt) <= 0) { T_.idle = .5; const s = [.158 * sin(G.pot.rotation.y), 0, .158 * cos(G.pot.rotation.y)]; if (!my?.pouring) G.puff(G.pot.position.x + s[0], TOP + .125, G.pot.position.z + s[2], 0, 0, .9); } music(dt); chat(dt); G.update(dt);
    },
    pose(to, x) { if (!my) return; const L = my.D.root; to.x = L.x; to.y = at.y; to.z = L.z; to.yaw = L.yaw; to.vx = to.vy = to.vz = 0; x.x = to.x; x.y = to.y; x.z = to.z; x.yaw = to.yaw; x.anim = 'idle'; x.body = my.body; x.face = my.R.sip ? 'happy' : my.D.state === 'sits' ? my.D.face || 'happy' : undefined; },
    hands(r) { pull = hypot(r.x, r.z) > .45 ? pull + 1 / 60 : 0; if (my && my.D.state !== 'out' && my.D.state !== 'done' && (pull > .2 || r.jump)) { pull = 0; up(true); } },
    mate(F, V, dt) { // a friend in the same hall
      const h = heardOf(F.P.doing?.what || ''), id = F.P.id, i = h && h.id.startsWith('tea.') ? +h.id.slice(4) : -1; let g = guests.get(id); if (!g) beside(F); if (!g && (!YOURS.includes(i) || h.up || my?.i === i || taken(i))) return; if (!g) { g = { i, S: drinker(i, false), seen: true, away: 0 }; g.body = (c, k) => g.S.body(c, k); guests.set(id, g); g.S.D.start({ ...seats[i], side: 1 }, { x: F.o?.x ?? seats[i].x, z: F.o?.z ?? seats[i].z, yaw: F.o?.yaw || 0 }); } g.seen = true;
      const D = g.S.D; if ((i !== g.i || h.up) && D.state !== 'out' && D.state !== 'done') D.leave(true); g.S.step(dt, E.S && E.stage === 'sits' ? [E.x, at.y + 1.05, E.z] : my ? [my.D.root.x, at.y + 1.05, my.D.root.z] : null); g.S.steam(dt); if (D.state === 'done') { D.stop(); D.dispose(); G.cup(g.i); guests.delete(id); return; }
      const st = seats[g.i]; F.pal = [st.x - 1.5 * sin(st.yaw) - 1.0 * cos(st.yaw), at.y, st.z - 1.5 * cos(st.yaw) + 1.0 * sin(st.yaw)]; F.byTea = true; g.F = F; /* his pets wait behind him, not on the table */ V.put = [D.root.x, at.y, D.root.z]; V.yaw = D.root.yaw; V.anim = 'idle'; V.look = undefined; V.body = g.body;
    },
    stop, dispose() { if (gone) return; stop(true); gone = true; for (const g of guests.values()) { g.S.D.dispose(); if (g.F) { g.F.pal = null; g.F.byTea = false; } } guests.clear(); K.solids.drop(solid); W.dispose(); G.dispose(); },
  };
  return T_;
}
