// CHEN'S GARDEN: you at the table, and your friend beside you. The same body does the same things for both (as table.js for the guests): walk to the chair, draw it
// out, step in front of it, sit down over your own feet, in to the table; then a real piece from the plate with every bite, a sip now and then, the napkin when the
// plate is empty, telling each other something and laughing about it; and up again, the chair in its place, back to where you came from.
//   const D = createDiner({ scene, mat, plan, world, spotOf(seat) -> { a, f, side, p, tight, f0 }, pull(id, m), morsel(id), plate(seat) -> [x, y, z], sound(name) })
//   D.start(seat, { x, z, yaw })  D.serve(kind, left)  D.bite(left)  D.act('sip' | 'tell' | 'laugh' | 'wipe')  D.leave()  D.step(dt, who)  who: [x, y, z] of who sits near, or null
//   D.root { x, y, z, yaw }  D.low 0 standing .. 1 on the chair  D.state '' 'in' 'sits' 'out' 'done'  D.face  D.body(c, dt) for people.pose  D.stop()  D.dispose()
// What a friend hears: one word (mates_say.js): seat.f2.1 you sit there, seat.f2.1.noodles.7 with seven bites left, seat.f2.1.up you stand up. An older page sees you sit.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { pose, hold } from './dance_body.js';
import { fresh } from './dances.js';
import { things } from './crowd_things.js';
import { biteOf, spoons } from './table_food.js';
const { sin, cos, PI, min, max, abs, hypot, atan2, sign } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, bump = k => sin(clamp(k) * PI), wrap = a => a - PI * 2 * Math.round(a / (PI * 2));
export const sayOf = (id, kind = '', left = 0) => 'seat.' + id + (kind ? '.' + kind + (kind === 'up' ? '' : '.' + clamp(Math.round(left), 0, 9)) : '');
export function heardOf(w) { const m = /^seat\.([a-z]+\d*\.\d{1,2})(?:\.([a-z]+)(?:\.(\d))?)?$/.exec(w || ''); return m ? { id: m[1], up: m[2] === 'up', kind: m[2] && m[2] !== 'up' ? m[2] : '', left: +(m[3] || 0) } : null; }
// how long the parts take: to the chair, chair out, before it, down, in; and back. Quicker than the guests: you do not want to wait
export const IN = [0.40, 0.38, 0.55, 0.62, 0.42], UP = [0.30, 0.55, 0.52, 0.36, 0.40], ACTS = { bite: 0.80, sip: 2.3, wipe: 1.7, tell: 2.6, laugh: 1.7 };
const HIPS = 0.865, SEAT = 0.13, ANKLE = 0.09, STICK = 0.16, V = () => new THREE.Vector3(), a = V(), b = V(), d = V(), e = V(), palm = V(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), GRIP = { l: [0.045, -0.052, 0.012], r: [-0.045, -0.052, 0.012] };

export function createDiner({ scene, mat, plan, world, spotOf, pull = () => false, morsel = () => null, plate, sound = () => {} }) {
  const P = fresh(), root = { x: 0, y: 0, z: 0, yaw: 0 }, O = { x: 0, y: 0, z: 0 }, foot = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, k: 1, x0: 0, z0: 0, w0: 0, x1: 0, z1: 0, w1: 0, up: 0 })), L = [0.2, 0.8, 0.1], R = [-0.2, 0.8, 0.1], own = [], made = {};
  let s = null, o = null, from = null, stage = 0, u = 0, w = 0, low = 0, q0 = 0, glued = false, state = '', age = 0, hurry = 1, kind = '', left = 0, act = '', at = 0, piece = null, level = 1, look_ = null, lookY = 0, lookX = 0, face, start = { x: 0, z: 0, yaw: 0 }, handOn = null;
  // ---- things in your hands: the same shapes as the guests have, made at first use
  function prop(n) {
    let m = made[n]; if (m) return m; let g;
    if (n === 'sticks') { g = THREE.mergeGeometries([[0.004, 0], [-0.004, 0.05]].map(([x, r]) => { const c = new THREE.CylinderGeometry(0.0042, 0.0026, 0.25, 6).translate(0, 0.125, 0).rotateZ(-r).translate(x, 0, 0), col = new THREE.Color('#8c3a26'), k = new Float32Array(c.attributes.position.count * 3); for (let i = 0; i < k.length; i += 3) { k[i] = col.r; k[i + 1] = col.g; k[i + 2] = col.b; } c.setAttribute('color', new THREE.BufferAttribute(k, 3)); c.deleteAttribute('uv'); return c; })); }
    else { const t = things(n), n4 = t.P.length / 3, w4 = t.C.length / n4, c = new Float32Array(n4 * 3); for (let i = 0; i < n4; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = t.C[i * w4 + j] ** (n === 'juice' ? 0.45 : 0.85); g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(t.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(t.N, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(t.I, 1)); }
    m = made[n] = new THREE.Mesh(g, mat()); own.push(g); m.castShadow = n === 'juice'; m.visible = false; scene.add(m); return m;
  }
  const hide = (...l) => { for (const n of l.length ? l : Object.keys(made)) if (made[n]) made[n].visible = false; }, BITS = ['bite', 'shrimp', 'dumpling', 'slice', 'rice', 'broth', 'strand'];
  // ---- places: a to the left of who sits there, f towards the table
  const onto = (x, f) => [s.x + cos(s.yaw) * x + sin(s.yaw) * f, s.z - sin(s.yaw) * x + cos(s.yaw) * f], put = (x, f) => { [root.x, root.z] = onto(x, f); }, chair = () => s.y + (s.h ?? (s.sofa ? 0.44 : plan.SEAT_H));
  const mine = (x, y, z) => { const dx = x - root.x, dz = z - root.z, c = cos(root.yaw), n = sin(root.yaw); return [dx * c - dz * n, y - root.y, dx * n + dz * c]; }, site = (l, x, y, z) => { const c = cos(root.yaw), n = sin(root.yaw); l.x = root.x + x * c + z * n; l.y = root.y + y; l.z = root.z - x * n + z * c; return l; };
  const go = (n = 0) => { stage = n; u = 0; start.x = root.x; start.z = root.z; start.yaw = root.yaw; };

  const back = () => { const [x, z] = onto(o.side * 0.165, -0.245 - q0); return mine(x, s.y + 0.955 + (chair() - s.y - 0.5), z); }; // the top of the chair, where your hand is
  function inWay(k) { // one part of sitting down; k 0..1
    const n = stage; handOn = null;
    if (n === 0) { const [x, z] = o.front ? onto(0, 0.50) : onto(o.a, o.f), v = ease(k); root.x = mix(start.x, x, v); root.z = mix(start.z, z, v); const far = hypot(x - start.x, z - start.z), way = far > 0.25 ? atan2(x - start.x, z - start.z) : start.yaw, end = s.yaw - o.side * (o.front ? 0 : 0.7); root.yaw = start.yaw + wrap(mix(0, wrap(way - start.yaw), ease(k * 2.4)) + wrap(end - way) * ease(k * 2 - 1)); if (k > 0.55 && o.p) handOn = back(); }
    else if (n === 1) { if (!o.p) return; const was = q0; q0 = o.p * ease(k); pull(s.id, q0); root.x -= sin(s.yaw) * (q0 - was) * 0.45; root.z -= cos(s.yaw) * (q0 - was) * 0.45; handOn = back(); }
    else if (n === 2) { if (o.front) { root.yaw = start.yaw + wrap(s.yaw - start.yaw) * ease(k); return; } const v = ease(k), [mx, mz] = onto(o.side * (o.tight ? 0.33 : 0.40), o.f0), [x, z] = onto(0, o.f0), A = (1 - v) * (1 - v), M = 2 * v * (1 - v), E = v * v; root.x = start.x * A + mx * M + x * E; root.z = start.z * A + mz * M + z * E; root.yaw = start.yaw + wrap(s.yaw - (o.tight ? o.side * bump(k) : 0) - start.yaw) * ease(k / 0.85); if (k < 0.3 && o.p) handOn = back(); }
    else if (n === 3) { glued = true; root.yaw = s.yaw; const f0 = o.front ? 0.50 : o.f0; put(0, mix(f0, -q0 - 0.02, ease((k - 0.05) / 0.65))); low = ease((k - 0.18) / 0.66); }
    else { glued = false; const h = k * 2 % 1, m = k >= 1 ? 1 : ((k < 0.5 ? 0 : 1) + ease(h / 0.75)) / 2, was = o.p * (1 - m); q0 = was; pull(s.id, q0); put(0, -q0 - 0.02); low = 1; }
  }
  function outWay(k) {
    const n = stage; handOn = null;
    if (n === 0) { q0 = o.p * ease(k); pull(s.id, q0); put(0, -q0 - 0.02); low = 1; root.yaw = s.yaw; }
    else if (n === 1) { glued = k > 0.26; const f0 = o.front ? 0.50 : o.f0; low = 1 - ease((k - 0.28) / 0.6); put(0, mix(-q0 - 0.02, f0, ease((k - 0.3) / 0.65))); }
    else if (n === 2) { glued = false; low = 0; if (o.front) return; const v = ease(k), [mx, mz] = onto(o.side * (o.tight ? 0.33 : 0.40), o.f0), [x, z] = onto(o.a, o.f), A = (1 - v) * (1 - v), M = 2 * v * (1 - v), E = v * v; root.x = start.x * A + mx * M + x * E; root.z = start.z * A + mz * M + z * E; root.yaw = s.yaw - o.side * (o.tight ? bump(k) + 0.7 * ease(k * 2 - 1) : 0.7 * ease(k * 1.4 - 0.4)); if (k > 0.6 && o.p) handOn = back(); }
    else if (n === 3) { if (!o.p) return; q0 = o.p * (1 - ease((k - 0.1) / 0.8)); pull(s.id, q0); handOn = back(); }
    else { const v = ease(k), far = hypot(from.x - start.x, from.z - start.z); root.x = mix(start.x, from.x, v); root.z = mix(start.z, from.z, v); root.yaw = start.yaw + (far > 0.25 ? wrap(atan2(from.x - start.x, from.z - start.z) - start.yaw) * ease(k * 1.5) : 0); } // and that is how you look then
  }
  // the feet stay where they stand until the body has gone too far from them; then one of them steps
  const home = i => { const x = (i ? -1 : 1) * mix(0.095, 0.115, low), z = 0.02 + (state === 'out' ? 0.17 : 0.39) * low /* before you stand up they come under you */, c = cos(root.yaw), n = sin(root.yaw); return [root.x + x * c + z * n, root.z - x * n + z * c]; };
  function feet(dt, still = false) {
    let busy = false; for (const f of foot) if (f.k < 1) { busy = true; f.k = min(1, f.k + dt / 0.17); const v = ease(f.k); f.x = mix(f.x0, f.x1, v); f.z = mix(f.z0, f.z1, v); f.yaw = f.w0 + wrap(f.w1 - f.w0) * v; f.up = 0.055 * bump(f.k) * (1 - 0.6 * low); } else f.up = 0;
    if (glued || busy && !still) return; let best = -1, far = still ? -1 : 0.055; foot.forEach((f, i) => { const [x, z] = home(i), m = hypot(x - f.x, z - f.z) + 0.10 * abs(wrap(root.yaw - f.yaw)); if (still) { f.x = x; f.z = z; f.yaw = root.yaw; f.k = 1; f.up = 0; } else if (m > far) { far = m; best = i; } });
    if (best >= 0) { const f = foot[best], [x, z] = home(best), lead = 0.5; f.k = 0; f.x0 = f.x; f.z0 = f.z; f.w0 = f.yaw; f.w1 = root.yaw; f.x1 = x + clamp((x - f.x) * lead, -0.14, 0.14); f.z1 = z + clamp((z - f.z) * lead, -0.14, 0.14); if (low > 0.5) { f.x1 = x; f.z1 = z; } }
  }

  const tableY = () => (s.top ?? plan.TABLE_H), dishAt = () => { const p = plate(s); return mine(p[0], p[1], p[2]); }, glassAt = () => { const p = dishAt(); return [0.21, p[1] + 0.005, p[2] + 0.06]; };
  function next() { const m = morsel(s.id); if (m) return mine(...m); const p = dishAt(); return [p[0], p[1] + 0.035, p[2]]; }
  const near = (l, x, y, z, dt, v = 16) => { const k = 1 - Math.exp(-dt * v); l[0] += (x - l[0]) * k; l[1] += (y - l[1]) * k; l[2] += (z - l[2]) * k; };

  function step(dt, who = null) {
    if (!s || state === 'done') return; age += dt; look_ = who; w = state === 'out' && stage === UP.length - 1 ? min(w, clamp((1 - u) * UP[stage] / 0.16)) : min(1, w + dt / 0.18); face = undefined;
    let rest = dt; for (let i = 0; i < 6 && (state === 'in' || state === 'out') && rest > 0; i++) { // a slow picture does more than one part, and never skips the end of one
      const T = (state === 'in' ? IN : UP)[stage] / hurry, skip = !o.p && (state === 'in' ? stage === 1 || stage === 4 : stage === 0 || stage === 3), need = skip ? 0 : (1 - u) * T, d_ = min(rest, need); u = skip ? 1 : u + d_ / T; rest -= d_; if (u > 0.9999) u = 1; (state === 'in' ? inWay : outWay)(u);
      if (u >= 1) { if (stage + 1 < (state === 'in' ? IN : UP).length) go(stage + 1); else if (state === 'in') { state = 'sits'; low = 1; q0 = 0; glued = false; pull(s.id, 0); act = ''; } else { state = 'done'; w = 0; pull(s.id, 0); hide(); } }
    }
    feet(dt); if (act) { at += dt; if (at >= ACTS[act]) { act = ''; piece = null; } }
  }

  // ---- the body, after its own clip
  function body(c, dt = 1 / 60) {
    if (!s || w <= 0.001) return; const B = c.bones, sits = state === 'sits', t = age, wet = spoons(kind), eats = sits && kind && left > 0 && !plan.upright /* there you sit straight between two bites */ || act === 'bite', T = tableY() - (root.y - s.y), k = act ? at / ACTS[act] : 0;
    P.x = P.z = P.turn = P.spin = 0; P.y = mix(-0.008, chair() - s.y + SEAT - HIPS, low) + (low < 0.5 ? -0.02 * bump(max(foot[0].up, foot[1].up) / 0.055) : 0) + sin(t * 1.5) * 0.004; P.tip = 0; P.elbow = -0.8; P.knee = 0.2 * low;
    let lean = 0.03, turnY = 0, turnX = 0.04 + 0.03 * low, side = 0, laugh = 0, m = state === 'in' && stage === 3 || state === 'out' && stage === 1 ? 0.55 * bump(state === 'in' ? u * 1.05 : u) : 0; lean += m;
    if (state === 'in' && stage === 4 || state === 'out' && stage === 0) lean += 0.12 * bump(u * 2 % 1); if (eats) { lean += 0.12; turnX += 0.16; }
    const other = look_ && low > 0.8 ? mine(...look_) : null, see = other && (act === 'tell' || act === 'laugh' || act === 'sip' || !eats); if (see) { turnY = clamp(atan2(other[0], other[2]), -1.15, 1.15); turnX = clamp(-atan2(other[1] - 1.22, hypot(other[0], other[2])), -0.3, 0.35); } else if (sits && !eats) turnY = 0.28 * sin(t * 0.37) * ease(abs(sin(t * 0.19)) * 2 - 0.6);
    if (act === 'tell') { lean += 0.06; side = 0.05 * sin(t * 2.1); turnX += 0.06 * sin(at * 9.5); face = k < 0.85 ? 'happy' : undefined; } if (act === 'laugh') { laugh = bump(k * 0.9 + 0.05); lean -= 0.07 * laugh; turnX -= 0.20 * laugh; face = 'happy'; } if (act === 'bite') { turnX += 0.05 - 0.14 * bump((at - 0.18) / 0.4); lean += 0.07 * bump((at - 0.12) / 0.5); if (at > 0.44) face = 'happy'; } if (act === 'sip') { turnX = mix(turnX, -0.10 * bump((k - 0.25) / 0.5), ease(k * 4) * ease((1 - k) * 4)); turnY *= 1 - ease(k * 5) * ease((0.85 - k) * 6); } if (act === 'wipe') face = 'happy';
    if (handOn) turnY = clamp(atan2(handOn[0], handOn[2]), -0.8, 0.8), turnX = 0.25; const h = 1 - Math.exp(-dt * 9); lookY += (turnY - lookY) * h; lookX += (turnX - lookX) * h;
    const sh = laugh * sin(at * 20) * 0.02; P.chest[0] = lean + sh; P.chest[1] = lookY * 0.28; P.chest[2] = side; P.head[0] = lookX - lean * 0.55 + sh; P.head[1] = lookY * 0.72; P.head[2] = side * 0.8 + 0.06 * laugh;
    for (const [n, f] of [['l', foot[0]], ['r', foot[1]]]) { const [x, , z] = mine(f.x, 0, f.z), g = P[n]; g[0] = x; g[1] = ANKLE + f.up; g[2] = z; g[3] = f.up * 2.2; g[4] = wrap(f.yaw - root.yaw); }
    P.L[0] = 0.24; P.L[1] = 0.8 - P.y; P.L[2] = 0.06; P.R[0] = -0.24; P.R[1] = 0.8 - P.y; P.R[2] = 0.06; pose(c, '', 0, w, P);
    // where the mouth is now, in the axes of the figure
    const model = B.hips.parent; model.updateWorldMatrix(true, false); B.head.updateWorldMatrix(true, false); a.set(0, 0.055, 0.135).applyMatrix4(B.head.matrixWorld); model.worldToLocal(a); const M = [a.x, a.y, a.z];
    arms(B, M, T, k, eats, sits, wet, dt, laugh); hold(c, 'l', L, w); hold(c, 'r', R, w); hands(B, M, c.root.visible !== false, eats, wet);
  }
  let tip = null, up = [0, 1, 0], cup = 0, cloth = 0, gripL = 0, gripR = 0, easy = 0;
  function arms(B, M, T, k, eats, sits, wet, dt, laugh) {
    const lap = low > 0.7, edge = 0.23, g = kind && low > 0.9 ? glassAt() : null; let l = lap ? [0.15, eats ? T + 0.05 : T - 0.10, eats ? edge + 0.03 : 0.20] : [0.235, 0.80, 0.05], r = lap ? [-0.15, T - 0.10, 0.20] : [-0.235, 0.80, 0.05], vl = 12, vr = 14; tip = null; cup = 0; cloth = 0; gripL = 0.25; gripR = 0.25;
    if (state === 'in' && stage === 3 || state === 'out' && stage < 2) { const on = state === 'in' ? 1 - ease(u * 2 - 0.5) : 1 - ease(u * 1.6 - 0.7) * (stage === 1 ? 1 : 0), y = mix(chair() - s.y + 0.06, T + 0.05, on), z = mix(0.05, clamp((s.far || 0.30) - (root.x - s.x) * sin(s.yaw) - (root.z - s.z) * cos(s.yaw), 0.18, 0.42), on); l = [0.19, y, z]; r = [-0.19, y, z]; }
    if (handOn) { const h = o.side > 0 ? r : l; h[0] = handOn[0]; h[1] = handOn[1] + 0.03; h[2] = handOn[2]; if (o.side > 0) gripR = 0.9; else gripL = 0.9; vl = vr = 18; }
    if (eats) { // the sticks or the spoon: over the piece, down, up to the mouth, and back
      const N = piece || next(), v = act === 'bite' ? at : -1, over = 0.045 + 0.008 * sin(age * 2.2), m = v < 0 ? 0 : ease((v - 0.12) / 0.24) * (1 - ease((v - 0.50) / 0.26)), down = v < 0 ? 0 : bump(v / 0.24); up = [mix(-0.34, -0.72, m), mix(0.86, wet ? 0.12 : -0.05, m), mix(-0.38, 0.69, m)]; tip = [mix(N[0], M[0] - 0.006, m), mix(N[1] + over * (1 - down), M[1] - 0.004, m) + 0.05 * bump(m) * (wet ? 0.3 : 1), mix(N[2], M[2] + 0.012, m)]; const len = wet ? 0.115 : STICK;
      easy += ((v < 0 ? 1 : 0) - easy) * min(1, dt * (v < 0 ? 2.2 : 14)); // between two bites the hand comes nearer and the arm rests
      if (easy > 0.01) { tip = [mix(tip[0], -0.07, easy), mix(tip[1], T + 0.055 + 0.004 * sin(age * 2.2), easy), mix(tip[2], edge + 0.13, easy)]; up = [mix(up[0], -0.52, easy), mix(up[1], 0.60, easy), mix(up[2], -0.61, easy)]; }
      r = [tip[0] + up[0] * len + 0.03 * (1 - m), tip[1] + up[1] * len + 0.045, tip[2] + up[2] * len - 0.055 * (1 - m)]; vr = 26; gripR = 1.0;
    }
    if (act === 'tell') { const f = ease(k * 6) * ease((1 - k) * 6), y = 0.035 * sin(at * 8.5), x = Math.floor(at / 1.3) % 2; l = [mix(l[0], x ? 0.27 : 0.20, f), mix(l[1], T + 0.17 + y, f), mix(l[2], 0.24, f)]; if (!eats) r = [mix(r[0], x ? -0.18 : -0.25, f), mix(r[1], T + 0.15 - y, f), mix(r[2], 0.24, f)]; gripL = 0; }
    if (laugh && !eats) { l[1] += 0.03 * laugh; r = [mix(r[0], -0.05, laugh), mix(r[1], 0.98, laugh), mix(r[2], 0.17, laugh)]; }
    if (act === 'sip' && g) { const x = at, y = ease((x - 0.35) / 0.45) * (1 - ease((x - 1.55) / 0.4)), hand = [g[0] + 0.045, g[1] + 0.045, g[2] - 0.055]; cup = x > 0.33 && x < 1.98 ? 1 : 0; l = [mix(hand[0], M[0] + 0.055, y), mix(hand[1], M[1] - 0.065, y), mix(hand[2], M[2] + 0.045, y)]; vl = 18; gripL = 0.7; if (y > 0.9) level = max(0.08, level - dt * 0.28); }
    if (act === 'wipe') { const y = ease((at - 0.25) / 0.3) * (1 - ease((at - 1.25) / 0.35)); cloth = 1; l = [mix(0.10, 0.035 + 0.022 * sin(at * 11), y), mix(T - 0.09, M[1] - 0.045, y), mix(0.20, M[2] + 0.035, y)]; vl = 18; gripL = 0.6; }
    near(L, ...l, dt, vl); near(R, ...r, dt, vr);
  }
  const showAt = (n, v, sx = 1, sy = 1) => { const m = prop(n); m.position.copy(v); m.scale.set(sx, sy, sx); m.visible = true; return m; }, set = l => { const v = site(O, ...l); return world(v.x, v.y, v.z, e); };
  function hands(B, M, seen, eats, wet) { // the fingers close, and what they hold goes along
    for (const [x, v] of [['l', gripL], ['r', gripR]]) { const f = B[`fingers_${x}`], t = B[`thumb_${x}`], m = x === 'l' ? -1 : 1; if (f) f.quaternion.slerp(q.setFromAxisAngle(Z, m * (0.1 + v)), w); if (t && v > 0.5) t.quaternion.slerp(q.setFromAxisAngle(Z, m * 0.4 * v), w); }
    hide(); if (!seen || w < 0.3) return; B.hand_r.updateWorldMatrix(true, false); B.hand_l.updateWorldMatrix(true, false); const turn = root.yaw + world.yaw, g = kind && low > 0.9 && (state === 'sits' || act) ? glassAt() : null;
    if (tip) { palm.set(...GRIP.r).applyMatrix4(B.hand_r.matrixWorld); set(tip); d.copy(palm).sub(e).normalize(); const len = wet ? 0.105 : STICK; a.copy(palm).addScaledVector(d, -len); const m = showAt(wet ? 'spoon' : 'sticks', a); m.quaternion.setFromUnitVectors(Y, d); if (wet) m.quaternion.multiply(q.setFromAxisAngle(Y, turn)); // the end of it, 16 cm out of the hand
      const v = act === 'bite' ? at : -1; if (v > 0.10 && v < 0.47) { let n = biteOf(kind); const f = showAt(n, b.copy(a), 1.25, n === 'strand' ? 1.25 * (v > 0.36 ? max(0.1, (0.47 - v) / 0.11) : min(1, (v - 0.05) / 0.15)) : 1.25); f.rotation.set(0, turn, 0); } }
    if (g) { if (cup) { palm.set(...GRIP.l).applyMatrix4(B.hand_l.matrixWorld); const y = clamp(M[1] - 0.10 - L[1], -0.1, 0.2), full = ease(1 - y / 0.09) * 0.75; d.set(-sin(turn) * full, 1, -cos(turn) * full).normalize(); q.setFromUnitVectors(Y, d); a.copy(palm).addScaledVector(d, -0.055); a.x -= cos(turn) * 0.035; a.z += sin(turn) * 0.035; for (const n of ['juice', 'fillred']) showAt(n, a, 1, n === 'juice' ? 1 : level).quaternion.copy(q); } else for (const n of ['juice', 'fillred']) showAt(n, set(g), 1, n === 'juice' ? 1 : level).rotation.set(0, turn, 0); }
    if (cloth) { palm.set(...GRIP.l).applyMatrix4(B.hand_l.matrixWorld); const m = showAt('napkin', palm, 0.8, 0.9); m.rotation.set(at > 0.4 && at < 1.4 ? 1.2 : 0.2, turn, 0, 'YXZ'); }
  }

  const D = { root, get low() { return low; }, get w() { return w; }, get state() { return state; }, get face() { return face; }, get seat() { return s; }, get kind() { return kind; }, get left() { return left; }, get doing() { return act; }, get level() { return level; }, feet: foot, body,
    start(seat, p) { D.stop(); s = seat; o = { ...spotOf(seat) }; if (!seat.table || seat.sofa) o.front = true; if (o.front) o.p = 0; from = { x: p.x, z: p.z, yaw: p.yaw }; Object.assign(root, { x: p.x, y: seat.y, z: p.z, yaw: p.yaw }); state = 'in'; low = w = q0 = age = 0; hurry = 1; kind = act = ''; left = 0; level = 1; look_ = null; lookX = lookY = 0; glued = false; L[0] = 0.235; R[0] = -0.235; L[1] = R[1] = 0.8; L[2] = R[2] = 0.05; go(0); feet(0, true); },
    serve(k, n) { kind = k; left = n; }, bite(n) { if (!kind) return; const was = act === 'bite' && at < 0.5; piece = next(); left = n; act = 'bite'; at = was ? 0.08 : 0; }, act(n) { if (state !== 'sits' || act || !ACTS[n] || n === 'sip' && (!kind || level < 0.15)) return false; act = n; at = 0; return true; },
    leave(fast = false) { if (fast) hurry = 1.5; if (state !== 'sits' && state !== 'in') return; act = ''; tip = null; kind = ''; const n = state === 'in' ? stage : 9; state = 'out'; go(n === 9 || n === 4 ? 0 : n === 3 ? 1 : n === 2 ? 2 : n === 1 ? 3 : 4); }, // half way in: turn round where you are
    step, stop() { if (s) pull(s.id, 0); hide(); s = null; state = ''; act = ''; w = low = 0; handOn = null; }, dispose() { D.stop(); for (const n in made) made[n].removeFromParent(); for (const g of own) g.dispose(); } };
  return D;
}

// Everybody who sits here by hand: you (api.me) and your friends. Two at one table tell each other something and laugh about it, on the clock, so both phones see the same.
//   const T = createTablemates({ …createDiner's, seats() -> list, food(seat, kind | null, left 0..1), hold(id, on), folk() -> who else is there })
//   T.me  T.who(D) -> [x, y, z] | null  T.idle(D, dt)  T.mate(F, V, dt)  T.word  T.dispose()
export function createTablemates(env) {
  const make = () => createDiner(env), me = make(), all = new Map(), rows = () => [me, ...[...all.values()].map(q => q.D)].filter(D => D.seat && D.state !== 'done'), { world } = env, hi = [0, 0, 0]; let slot = -1, told = false;
  const beside = D => rows().find(q => q !== D && q.state === 'sits' && q.seat.table && q.seat.table === D.seat?.table) || null;
  const who = D => { if (!D.seat) return null; const m = beside(D); let b = null, bd = 1.9; if (m) return hi[0] = m.root.x, hi[1] = m.root.y + 1.2, hi[2] = m.root.z, hi; for (const f of env.folk?.() || []) { if (!f.sit) continue; const l = hypot(f.x - D.root.x, f.z - D.root.z); if (l < bd && l > 0.3) { bd = l; b = f; } } return b ? (hi[0] = b.x, hi[1] = b.y + (b.h || 1.3) - 0.15, hi[2] = b.z, hi) : null; };
  const BEAT = 8000; function idle(D) { // what you do when you do not eat just now
    if (D.state !== 'sits' || D.doing) return; const now = Date.now(), n = Math.floor(now / BEAT), u = now % BEAT / 1000, m = beside(D), key = `${n}.${u < 3.2 ? 0 : u < 5 ? 1 : 2}`; if (D.key === key) return; D.key = key;
    if (m) { const mine = (D.seat.id < m.seat.id ? 0 : 1) === n % 2; if (u < 3.2) { if (mine) D.act('tell'); } else if (u < 5) { if (n % 3) D.act('laugh'); } else if (n % 2 === (mine ? 0 : 1)) D.act('sip'); }
    else if (u > 5 && n % 2) D.act('sip'); else if (u < 3.2 && n % 3 === 1 && who(D)) D.act('tell');
  }
  const doing = F => { const P = F.P; return P?.doing?.what || ''; };
  function mate(F, V, dt, wordOf = doing) {
    const H = heardOf(wordOf(F)), id = F.P.id; let q = all.get(id); if (!q && !H) return; if (!q) all.set(id, q = { D: make(), id: '', gone: 0 }); const D = q.D, seat = H && env.seats().find(s => s.id === H.id); q.seen = true;
    if (seat && !H.up && q.id !== H.id && !(me.seat?.id === H.id)) { if (D.seat) free(q); q.id = H.id; const [x, z, yaw] = env.site(F.o.x, F.o.z, F.o.yaw || 0); D.start(seat, { x, z, yaw }); env.hold?.(H.id, true); }
    if (!q.id) return; if ((!seat || H.up || H.id !== q.id) && D.state !== 'out' && D.state !== 'done') D.leave(true);
    if (H && !H.up && H.id === q.id && H.kind && D.state === 'sits') { if (H.kind !== D.kind || H.left > D.left) { D.serve(H.kind, H.left); q.had = [H.kind, H.left / 9]; env.food(D.seat, H.kind, H.left / 9); } else if (H.left < D.left) { D.bite(H.left); q.had = [H.kind, H.left / 9]; env.food(D.seat, H.kind, H.left / 9); if (!H.left) q.wipe = 1.2; } }
    if (q.wipe > 0 && (q.wipe -= dt) <= 0) D.act('wipe'); if (!q.wipe || q.wipe <= 0) idle(D); D.step(dt, who(D)); if (D.state === 'done') { free(q); return; }
    const at = world(D.root.x, D.root.y, D.root.z, {}); (V.put = [at.x, at.y, at.z]); V.yaw = D.root.yaw + world.yaw; V.anim = 'idle'; V.look = undefined; if (D.face) V.face = D.face; V.body = q.body ||= (c, h) => D.body(c, h);
  }
  function free(q) { if (q.D.seat) { if (!q.had || !env.leaves?.(q.D.seat.id, ...q.had)) env.food(q.D.seat, null, 0); /* his plate stays until somebody fetches it */ q.had = null; env.hold?.(q.D.seat.id, false); } q.D.stop(); q.id = ''; q.D.key = ''; }
  return { me, who, idle, mate, rows, taken: id => [...all.values()].some(q => q.id === id), update() { for (const [id, q] of all) { if (q.seen) { q.seen = false; q.gone = 0; } else if (++q.gone > 20) { free(q); q.D.dispose(); all.delete(id); } } }, /* a friend who went away in the middle of his meal */ dispose() { me.dispose(); for (const q of all.values()) q.D.dispose(); all.clear(); } };
}
