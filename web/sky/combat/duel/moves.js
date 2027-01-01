// SIVARRE MOVES: which row of poses belongs to this moment of the fight, the curve through them, and the feet. The body itself: rig.js; every number: table.js.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { BLOWS, BREATH, CLIPS, FLINCH, MOVES, POSE, STEP, SWAY } from './table.js';
import { CH, IX, N, aim } from './rig.js';
const { sin, cos, min, max, abs, hypot, PI, exp, atan2, round } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), soft = x => { x = clamp(x); return x * x * (3 - 2 * x); }, turn = a => atan2(sin(a), cos(a)), RAD = PI / 180;
const WRAP = [IX.ga, IX.ba, IX.la];
const row = o => { const r = new Float64Array(N).fill(NaN); for (const k in o) r[IX[k]] = o[k]; return r; };

// A curve through the rows: even at the turning points (nothing shoots over), flowing where it goes on the same way. It begins at the pose and the speed the body has now.
export function createCurve() {
  const c = { t: [], p: [], m: [], n: 0 };
  c.begin = (now, speed, keys, t0) => { // keys: [[t, {..}]...], all later than t0
    const list = keys.filter(k => k[0] > t0 + .012); c.t = [t0, ...list.map(k => k[0])]; c.p = [Float64Array.from(now)]; let last = c.p[0];
    for (const [, o] of list) { const r = row(o); for (let i = 0; i < N; i++) if (Number.isNaN(r[i])) r[i] = last[i]; for (const i of WRAP) if (o[CH[i]] !== undefined) { const d = r[i] - last[i]; if (abs(d) > 200) r[i] -= 360 * round(d / 360); } c.p.push(r); last = r; }
    const n = c.n = c.t.length; c.m = c.p.map(() => new Float64Array(N)); if (n < 2) return; const d = []; for (let j = 0; j < n - 1; j++) { const h = c.t[j + 1] - c.t[j]; d.push(c.p[j].map((v, i) => (c.p[j + 1][i] - v) / h)); }
    for (let i = 0; i < N; i++) { const first = speed[i], most = 3 * abs(d[0][i]) + 40; c.m[0][i] = clamp(first, -most, most); for (let j = 1; j < n - 1; j++) { const a = d[j - 1][i], b = d[j][i]; c.m[j][i] = a * b <= 0 ? 0 : 3 * (c.t[j + 1] - c.t[j - 1]) / ((2 * (c.t[j + 1] - c.t[j]) + c.t[j] - c.t[j - 1]) / a + (c.t[j + 1] - c.t[j] + 2 * (c.t[j] - c.t[j - 1])) / b); } }
  };
  c.at = (t, out) => { const { n } = c; if (n < 2 || t <= c.t[0]) { out.set(c.p[0]); return out; } if (t >= c.t[n - 1]) { out.set(c.p[n - 1]); return out; } let j = 0; while (t > c.t[j + 1]) j++; const h = c.t[j + 1] - c.t[j], x = (t - c.t[j]) / h, a = c.p[j], b = c.p[j + 1], u = c.m[j], v = c.m[j + 1], x2 = x * x, x3 = x2 * x, k0 = 2 * x3 - 3 * x2 + 1, k1 = x3 - 2 * x2 + x, k2 = 3 * x2 - 2 * x3, k3 = x3 - x2; for (let i = 0; i < N; i++) out[i] = k0 * a[i] + k1 * h * u[i] + k2 * b[i] + k3 * h * v[i]; return out; };
  return c;
}

export function createMoves(rig) {
  const curve = createCurve(), P = new Float64Array(N), R = new Float64Array(N), old = new Float64Array(N), speed = new Float64Array(N), D = row(POSE.guard); P.set(D);
  let what = '', T0 = 0, clock = 0, breath = 0, px = 0, pz = 0, vx = 0, vz = 0, placed = false, lastYaw = 0, still = 0, style = 'guard', walkK = 0, live = 0, wasLoose = false, landed0 = 0;
  const feet = [0, 1].map(i => ({ x: 0, y: 0, z: 0, yaw: 0, lift: 0, pitch: 0, raise: 0, air: 0, wx: 0, wz: 0, wyaw: 0, from: null, k: 1, time: .3, rest: 9 })), fl = { p: 0, r: 0, y: 0, vp: 0, vr: 0, vy: 0 };
  const edge = new T.Vector3(0, -1, 0), blade = new T.Vector3(), was = new T.Vector3(), look = new T.Vector3(), E = new T.Vector3(0, -1, 0);
  // the time of a clip may run slower than that of the rules and has to be back in time (caught): warp(t) is for who calls
  function play(name, keys, t0) { what = name; T0 = t0; P[IX.spin] -= 360 * round(P[IX.spin] / 360); P[IX.flip] -= 360 * round(P[IX.flip] / 360); curve.begin(P, speed, keys, t0); }
  rig.root.rotation.order = 'YXZ'; const api = {
    P, feet, flinch: fl, rig, get what() { return what; }, style(k) { style = k; },
    // name: the clip; t: its own time now; keys: when it is a new one
    set(name, keys, t) { if (name !== what) play(name, keys, t); clock = t; },
    hit(dx, dz, k) { fl.vp += (dz * k) * FLINCH.push * 22; fl.vr += -(dx * k) * FLINCH.push * 20; fl.vy += dx * k * FLINCH.push * 10; }, // the way of the blow, in the place of the figure
    freeze(s) { still = max(still, s); }, get still() { return still; },
    // where the blade would be at the time t of this clip (for a trail that follows its real path between two pictures)
    bladeAt(t, out) { curve.at(t, R); return out ? R : R; },
    reset(x, y, z, yaw) { placed = false; rig.fresh(); },
    // x, y, z, yaw: where the rules have it. eye: where it looks (world). dt: of the picture
    frame(dt, { x, y, z, yaw, eye, wind, quick = 0, hold = false }) {
      if (still > 0) { still -= dt; dt = 0; } const floor = y; if (dt > 0) { old.set(P); curve.at(clock, P); for (let i = 0; i < N; i++) speed[i] = (P[i] - old[i]) / dt; } const air = max(0, P[IX.air]), loose = max(clamp(air / .12), clamp((abs(speed[IX.spin]) - 160) / 300)); yaw += P[IX.spin] * RAD; y += air; // in the air, or going round: the feet come along
      const s = sin(yaw), c = cos(yaw); breath += dt;
      if (!placed) { for (const [i, f] of feet.entries()) { const X = P[i ? IX.rx : IX.lx], Z = P[i ? IX.rz : IX.lz]; f.wx = x + c * X + s * Z; f.wz = z - s * X + c * Z; f.wyaw = yaw + P[i ? IX.rw : IX.lw] * RAD; f.k = 1; f.lift = 0; } px = x; pz = z; vx = vz = 0; lastYaw = yaw; placed = true; }
      if (dt > 0) { const k = 1 - exp(-dt * 14), a = (x - px) / dt, b = (z - pz) / dt; if (hypot(a, b) < 30) { vx += (a - vx) * k; vz += (b - vz) * k; } px = x; pz = z; lastYaw = yaw; }
      const go = hypot(vx, vz), easy = what === 'watch' || what === 'rest'; walkK += ((easy ? clamp(go / 1.4) : 0) - walkK) * (1 - exp(-dt * 6));
      if (what === 'watch' && dt > 0) { live += (1 - live) * (1 - exp(-dt * 4)); } else live *= exp(-dt * 12);
      // on top of the clip, only for the picture: breath, the weight that goes from foot to foot
      R.set(P); const b = sin(breath * 2 * PI / BREATH.time), down = 1 - clamp(R[IX.drop]); R[IX.bend] += b * BREATH.chest * .5; R[IX.ge] += b * BREATH.hand * down; R[IX.be] += sin(breath * 2 * PI / BREATH.time - .7) * BREATH.hand * 1.2 * down;
      if (live > .01) { const s1 = sin(breath * SWAY.rate), s2 = sin(breath * SWAY.rate - .8), s3 = sin(breath * SWAY.rate * 1.9 + 1); R[IX.hx] += s1 * SWAY.hips * live; R[IX.tw] += s2 * SWAY.chest * live; R[IX.hr] += s1 * 2 * live; R[IX.ga] += s2 * SWAY.hand * live; R[IX.ge] += s3 * SWAY.hand * .5 * live; R[IX.ba] += sin(breath * SWAY.rate - 1.5) * SWAY.blade * live; R[IX.be] += s3 * SWAY.blade * .5 * live; R[IX.hy] -= .03 * (1 + s3) * live; } // it never stands still: the weight goes round, and the point of the blade draws a slow eight
      const [L, Q] = feet, load = (L.k < 1 ? -sin(L.k * PI) : 0) + (Q.k < 1 ? sin(Q.k * PI) : 0); R[IX.hx] += load * STEP.sway; R[IX.hr] += load * 1.6; R[IX.hy] += -STEP.bob * walkK * (1 - abs(load)) + .012 * abs(load);
      { const lx = (vx * c - vz * s), lz = (vx * s + vz * c); R[IX.lean] += clamp(lx * 1.7, -7, 7) * walkK; R[IX.hp] += clamp(lz * 1.8, -6, 8) * walkK; }
      if (loose > .02 && dt > 0) { const u = 1 - exp(-dt * 30 * loose); for (const [i, f] of feet.entries()) { const X = P[i ? IX.rx : IX.lx], Z = P[i ? IX.rz : IX.lz]; f.k = 1; f.air = loose; f.rest = 0; f.wx += (x + c * X + s * Z - f.wx) * u; f.wz += (z - s * X + c * Z - f.wz) * u; f.wyaw += turn(yaw + P[i ? IX.rw : IX.lw] * RAD - f.wyaw) * u; f.lift = air > .1 ? 0 : .03 * loose; f.pitch += ((air > .1 ? .75 : .18) * loose - f.pitch) * u; } wasLoose = true; }
      else { if (wasLoose) { wasLoose = false; for (const f of feet) { f.lift = f.air = 0; f.pitch *= .3; } if (landed0 > .3) api.came?.(); } step(dt, x, y, z, yaw, go, quick); } landed0 = air > .1 ? air : landed0 * .8;
      // a small give in the way of each blow
      if (dt > 0) for (const [q, v] of [['p', 'vp'], ['r', 'vr'], ['y', 'vy']]) { const n = dt > .02 ? 2 : 1, h = min(dt, .05) / n; for (let i = 0; i < n; i++) { fl[v] += (-FLINCH.stiff * fl[q] - FLINCH.damp * fl[v]) * h; fl[q] += fl[v] * h; } fl[q] = clamp(fl[q], -.5, .5); }
      // the edge goes where the blade goes
      aim(R[IX.ba], R[IX.be], blade); if (dt > 0) { E.subVectors(blade, was).divideScalar(dt); const q = E.length(); if (q > 1.2) edge.lerp(E.divideScalar(q), 1 - exp(-dt * min(40, q * 5))); else edge.lerp(E.set(0, -1, 0), 1 - exp(-dt * 3)); was.copy(blade); }
      if (eye) { const dx = eye.x - x, dz = eye.z - z; look.set(c * dx - s * dz, eye.y - y, s * dx + c * dz); }
      for (const f of feet) { const dx = f.wx - x, dz = f.wz - z; f.x = c * dx - s * dz; f.z = s * dx + c * dz; f.yaw = turn(f.wyaw - yaw); f.y = 0; f.down = false; }
      const kneel = clamp((-.70 - P[IX.hy]) / .2); if (kneel > 0) { for (const [i, f] of feet.entries()) if (P[i ? IX.rz : IX.lz] < -.3) { f.pitch = max(f.pitch, kneel * 1.05); f.down = true; } }
      const over = P[IX.flip] * RAD, up = 1.45, lie = up * sin(over), turned = abs(sin(over / 2)) > .12; // head over heels round its own middle
      rig.root.position.set(x - s * lie, y + up * (1 - cos(over)), z - c * lie); rig.root.rotation.set(over, yaw, 0); rig.solve(R, feet, eye && !turned ? look : null, edge, fl); rig.swing(dt, wind || E.set(0, 0, 0), floor); rig.write();
    },
  };
  // Where a foot should stand, and when it goes there. One at a time, except when the body falls or jumps
  function step(dt, x, y, z, yaw, go, quick) {
    const s = sin(yaw), c = cos(yaw), lead = go * (STEP.time[0] * STEP.lead); let worst = null, most = 0;
    for (const [i, f] of feet.entries()) {
      const X = P[i ? IX.rx : IX.lx], Z = P[i ? IX.rz : IX.lz], n = go > .05 ? lead / go : 0; f.tx = x + c * X + s * Z + vx * n; f.tz = z - s * X + c * Z + vz * n; f.tyaw = yaw + P[i ? IX.rw : IX.lw] * RAD; f.rest += dt;
      if (f.k < 1) { f.k = min(1, f.k + dt / f.time); const k = soft(f.k), up = sin(PI * f.k); if (f.k < .75) { f.gx = f.tx; f.gz = f.tz; f.gyaw = f.tyaw; } f.wx = f.from.x + (f.gx - f.from.x) * k; f.wz = f.from.z + (f.gz - f.from.z) * k; f.wyaw = f.from.yaw + turn(f.gyaw - f.from.yaw) * k; f.lift = f.high * up; f.pitch = .55 * sin(PI * min(1, f.k * 1.5)) * (1 - f.k) - .22 * sin(PI * clamp(f.k * 1.6 - .6)); f.air = 1; if (f.k >= 1) { f.lift = f.pitch = f.air = 0; f.rest = 0; api.landed?.(f, i); } }
      else { f.pitch += (0 - f.pitch) * (1 - exp(-dt * 12)); const e = hypot(f.tx - f.wx, f.tz - f.wz) / STEP.far + abs(turn(f.tyaw - f.wyaw)) / (STEP.turn * RAD) * .8; if (e > most) { most = e; worst = f; } }
    }
    const busy = feet.filter(f => f.k < 1), wide = quick > 0 || go > 2.2;
    if (worst && most > (busy.length ? 2.4 : 1) && (!busy.length || busy[0].k > (wide ? .45 : .8) && worst !== busy[0])) { const far = hypot(worst.tx - worst.wx, worst.tz - worst.wz), fast = clamp(max(quick, (go - .8) / 3, (far - .5) / 1.2)); worst.from = { x: worst.wx, z: worst.wz, yaw: worst.wyaw }; worst.k = 0; worst.time = STEP.time[0] + (STEP.time[1] - STEP.time[0]) * fast; worst.high = STEP.lift * (.55 + .45 * clamp(far / .7)) * (quick > 0 ? .7 : 1); worst.gx = worst.tx; worst.gz = worst.tz; worst.gyaw = worst.tyaw; }
  }
  return api;
}

// ------------------------------------------------------------------ what the rules are doing -> which clip, and at what time of it
const GUARDS = ['guard', 'high', 'low'], ALL = {}; // the same row of keys for the same clip
const keysOf = (k, make) => ALL[k] ||= make();
// D: e.duel of the rules (its state and times), q: e.cue, plus: seconds since the last step of the rules
export function choose(m, e, plus) {
  const D = e.duel, q = e.cue, st = D?.state; if (!D) return m.set('watch0', keysOf('watch0', () => [[.5, POSE.guard]]), performance.now() / 1000 % 1e5);
  if (st === 'strike' && q) { const list = BLOWS[D.move]?.[D.n] || BLOWS.tide[D.n % 3], b = MOVES[D.move].blows[D.n]; return m.set(`${D.move}${D.n}`, list, q.t + plus - b.at); }
  const t = D.t + plus, last = D.move && D.n >= MOVES[D.move].blows.length - 1;
  if (st === 'watch' || st === 'strike') { const k = GUARDS[e.phase - 1] || 'guard'; return m.set('watch' , keysOf('w' + k, () => [[.42, POSE[k]]]), t); }
  if (st === 'caught') return last ? m.set('caughtLast', CLIPS.caughtLast, t) : m.set('caught' + D.n, caught(D), t);
  if (st === 'rest') return m.set('rest', CLIPS.rest, t);
  return m.set(st, CLIPS[st] || CLIPS.rest, t);
}
// a blade caught in the glass: it stands, and then goes on along its own follow-through, slowly
const caught = D => keysOf(`c${D.move}${D.n}`, () => { const l = (BLOWS[D.move]?.[D.n] || BLOWS.tide[D.n % 3]).filter(k => k[0] > 0), all = {}; for (const [, o] of l) Object.assign(all, o); return [[.12, {}], [.46, l[0][1]], [.66, all]]; });
