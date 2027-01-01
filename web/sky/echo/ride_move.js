// WOLKENTUIN: how an animal goes when somebody sits on it. The body itself (beasts/_move.js) walks, trots and gallops with feet that stand still on the ground;
// here is what it could not do: jump, kick once more in the air, sprint, leap far, hang under an umbrella, land, stand on a slope and keep its nose out of a wall.
//   const go = createGait(C);  go.mount(B, at, seat, up, base)   go.move(at, p, dt)   go.off()
//   go.air (0..1), go.glide (0..1), go.how ('ground' 'jump' 'kick' 'fall' 'glide' 'leap' 'climb'), go.landed (how hard, one picture long), go.kicked
// Only to look at: the runner (sim.js) decides where you are and how fast. Nothing is made anew while it runs.
import { floorAt } from '../sim.js';
import { CH } from './beasts/_move.js';
import { createFold } from './ride_fold.js';
import { createAir } from './ride_air.js'; // how THIS body jumps and flies

const I = Object.fromEntries(CH.map((k, i) => [k, i])), PI = Math.PI, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
// the poses in the air: front feet [forward, up], hind feet [forward, up] in sizes of the animal, trunk [up, nose down], neck, ears, tail (degrees)
const POSE = {
  leap: [0.27, 0.2, -0.26, 0.05, 0.03, -10, -8, -16, 14], // just off the ground: long
  tuck: [0.02, 0.2, 0.06, 0.19, 0.03, -2, 2, -8, 20], // at the top: everything under it
  reach: [0.17, 0.07, -0.06, 0.17, 0, 7, -6, 16, 26], // coming down: the front feet look for the ground
  kick: [0.05, 0.22, -0.36, 0.16, 0.05, 9, -12, -18, 34], // once more in the air: both hind feet at once
  gather: [-0.02, 0.24, 0.14, 0.26, 0, -6, 6, -6, 6], // and just before that
  dash: [0.36, 0.25, -0.36, 0.2, 0, 2, -8, -26, 8], // a leap forward, as long as it can
  hang: [0.03, 0.05, -0.03, 0.03, 0.035, -7, -4, 14, 24], // under the umbrella
  climb: [0.2, 0.26, -0.1, 0.03, 0.02, -22, -6, 6, 10],
  none: [0, 0, 0, 0, 0, 0, 0, 0, 0],
};
const N = POSE.none.length, PADS = [[0.2, 0.32], [-0.2, 0.32], [0.2, -0.32], [-0.2, -0.32]].map(([x, z]) => ({ pad: [x, 0, z] })); // what floats, glides on its belly or has more feet than four lies as the ground lies too

// Is there something solid at this point, and which way is out of it? OUT.x, OUT.z: how far to go
const OUT = { x: 0, z: 0 };
export function shove(C, x, z, y, r) {
  OUT.x = OUT.z = 0; const near = C?.near?.(x, z); if (!near) return OUT; let far = 0;
  for (let i = 0; i < near.length; i++) {
    const s = near[i]; if (s.gone || s.kind === 'ramp') continue; let d, nx, nz;
    if (s.kind === 'land') { const h = s.top(x, z); if (h < y + 0.55 || h - (s.h ?? 1e9) > y + 1) continue; d = s.sd(x, z, y); if (d > r || d < -1.2) continue; const a = s.sd(x + 0.05, z, y) - s.sd(x - 0.05, z, y), b = s.sd(x, z + 0.05, y) - s.sd(x, z - 0.05, y), l = Math.hypot(a, b) || 1; nx = a / l; nz = b / l; }
    else {
      if (s.cy < y + 0.45 || s.cy - s.h > y + 1) continue; const dx = x - s.cx, dz = z - s.cz;
      if (s.kind === 'cyl') { const l = Math.hypot(dx, dz) || 1e-4; d = l - s.r; nx = dx / l; nz = dz / l; }
      else { const co = s.turns ? Math.cos(s.cyaw) : 1, si = s.turns ? Math.sin(s.cyaw) : 0, u = dx * co - dz * si, w = dx * si + dz * co, ex = Math.abs(u) - s.hx, ez = Math.abs(w) - s.hz; let a, b; if (ex > 0 && ez > 0) { d = Math.hypot(ex, ez); a = Math.sign(u) * ex / d; b = Math.sign(w) * ez / d; } else if (ex > ez) { d = ex; a = Math.sign(u) || 1; b = 0; } else { d = ez; a = 0; b = Math.sign(w) || 1; } nx = a * co + b * si; nz = b * co - a * si; }
    }
    if (r - d > far && d > -0.9) { far = r - d; OUT.x = nx * far; OUT.z = nz * far; }
  }
  return OUT;
}

export function createGait(C = null) {
  let B = null; const wings = createFold(C), air_ = createAir(), pose = k => air_.way.P[k] || POSE[k], now = new Float32Array(N), v = new Float32Array(N), h = new Float32Array(4);
  const S = { how: 'ground', t: 0, air: 0, glide: 0, landed: 0, kicked: false, pitch: 0, pitchV: 0, roll: 0, step: 0, sx: 0, sz: 0, sy: 0, sway: 0, swing: 0, swingV: 0, y0: 0, first: true, press: 0, pressV: 0, vf: 0, turn: 0, head: 0, flip: 0, ground: true, vy: 0, keep: 0, keepV: 0, fade: 0, x: 0, z: 0, gone: 0, rush: 0, beat: false, was: 0, on: 0, up: 0, fly: 0, flat: false, base: 9, seat: { sit: 'astride' } };
  const add = (a, seat, k, up) => { const l = seat.list ||= Object.entries(seat.pose || {}).map(([n, v]) => [I[n], v]); for (let i = 0; i < l.length; i++) a[l[i][0]] += l[i][1] * k; a[I.up] += up * k; }, more = (a, seat, k) => { const l = seat.list2 ||= Object.entries(seat.run || {}).map(([n, v]) => [I[n], v]); for (let i = 0; i < l.length; i++) a[l[i][0]] += l[i][1] * k; }; // how it holds itself for you (ride_seat.js)
  const tuck = (a, seat, k) => { const F = seat.fold; if (!F?.pose || !k) return; const l = F.list ||= Object.entries(F.pose).map(([n, v]) => [I[n], v]); for (let i = 0; i < l.length; i++) a[l[i][0]] += l[i][1] * k; }; // its wings near a wall (ride_fold.js)
  function touch(M, dt) { // called by the animal itself, once a picture, before its bones are worked out
    const a = M.act, k = B.e, air = S.how !== 'ground', f = M.feet, t = S.t, soar = S.seat.hover && f.length > 0, free = air && !(air_.way.fly && !f.length) || soar; /* what flies and has no feet keeps flying as it did: it would stand up like a kite in the middle of a jump */ // soar: a bird that flies low over the ground, its feet hang
    M.calm = air_.way.beat ? 1 - 0.85 * S.air * S.on : 1; // in the air its wings beat as ride_air.js says
    add(a, S.seat, S.on, S.up); M.bent = S.seat.bent || S.seat.fold?.parts || null; M.bend = S.on * (S.seat.bent ? 1 : wings.k); tuck(a, S.seat, S.on * wings.k); if (S.seat.run) more(a, S.seat, S.on * M.going); M.soft = 1 - S.on * (1 - (S.seat.bob ?? 1)); M.steep = 1 - S.on * (1 - (S.seat.steep ?? (S.seat.sit === 'edge' || S.seat.sit === 'cross' ? 0.38 : 0.6))); /* it lies less steep in a bend: you sit on top */ if (S.seat.hover) hover(M, a, dt);
    if (free) { // its feet are off the ground: they do not walk
      if (!S.gone) { S.keep = M.going; S.keepV = M.v; S.fade = 1; } S.gone = 1; k.dx = k.dz = k.told = 0; const s = Math.exp(-dt * 16); S.fade *= Math.exp(-dt * 7); /* the shape of its gallop stays as it was when it jumped and dies away as a whole: nothing stops in one picture */ M.vx = 0; if (soar || S.fade < 0.03) M.vz = 0; else { M.vz = S.keepV / (1 - Math.min(0.9, dt * 12)); M.going = Math.max(0, S.keep * S.fade * 1.15 - 0.15); } for (let i = 0; i < f.length; i++) { const q = f[i]; q.sw = -1; q.x *= s; q.z *= s; q.y *= s; q.p *= s; }
    } else if (S.gone) { S.gone = 0; M.vz = S.vf / B.size; M.v = M.vz; M.going = Math.max(M.going, S.keep * 0.4); } // down: it runs on at once
    if (soar) { const g = Math.min(1, S.vf / 4); a[I.lean] += clamp(-S.turn * S.vf * 1.1, -16, 16) * S.on; a[I.pitch] += (4 * g + S.rush * 5) * S.on; }
    if (!free && S.vf < 0.2) { const e = M.v < 0.6 ? 0 : Math.exp(-dt * 22); M.vx *= e; M.vz *= e; } // you stand: so does it, no foot waits in the air
    if (!free) { const most = (B.body.form.rig.leg * 0.72) ** 2; for (let i = 0; i < f.length; i++) { const q = f[i]; if (q.sw < 0 && q.x * q.x + q.z * q.z > most) { q.sw = 0; q.sx = q.x; q.sz = q.z; } } } // a foot that stayed behind (just landed, a sudden start) steps at once: no leg is longer than it is
    if (!soar && M.going > 0.02) { const h = B.body.form.rig.leg, g = clamp((M.v * M.v / (9.8 * h) - 2.2) / 1.8, 0, 1) * M.going, u = M.phase * 2 * PI; a[I.y] -= Math.sin(u - 0.9) * 0.021 * g; a[I.pitch] -= Math.sin(u + 0.4) * 1.2 * g; if (!free && M.phase < S.was) S.beat = true; S.was = M.phase; /* once in every stride: the push of its hind feet */
      const r = S.rush * g; a[I.np] += r * (13 + Math.sin(u - 0.6) * 7) * (S.seat.neck ?? 1); a[I.y] -= r * 0.025; a[I.tail] += r * 22; a[I.taily] += r * Math.sin(u) * 15; a[I.ear] -= r * 26; a[I.flz] += r * 0.05; a[I.frz] += r * 0.05; a[I.hlz] -= r * 0.06; a[I.hrz] -= r * 0.06; } // a sprint: long and low, its neck forward, its tail flat behind it // a gallop that carries somebody rocks a little less
    const w = S.glide, fall = S.air * (1 - w), n = now;
    // small things of its own in every foot, or four legs move like one
    const pad = w * 0.045 * air_.way.rest, q = t * 4.6;
    a[I.flz] += n[0] + Math.sin(q) * pad + 0.03 * fall; a[I.frz] += n[0] + Math.sin(q + PI) * pad - 0.03 * fall; a[I.hlz] += n[2] + Math.sin(q + 2.2) * pad - 0.035 * fall; a[I.hrz] += n[2] + Math.sin(q + 5.3) * pad + 0.035 * fall;
    a[I.fly] += n[1] + (1 + Math.cos(q)) * pad * 0.5; a[I.fry] += n[1] + (1 - Math.cos(q)) * pad * 0.5; a[I.hly] += n[3] + (1 + Math.cos(q + 2.2)) * pad * 0.5; a[I.hry] += n[3] + (1 + Math.cos(q + 5.3)) * pad * 0.5;
    const toe = 26 * Math.max(S.air, 0); a[I.flp] += toe; a[I.frp] += toe; a[I.hlp] += toe * 1.3; a[I.hrp] += toe * 1.3; // hanging feet point down
    a[I.y] += n[4] + S.press * 0.5; a[I.sq] += S.press * 0.9 + S.air * 0.015; a[I.pitch] += n[5]; a[I.np] += n[6] * (S.seat.neck ?? 1); a[I.ear] += n[7]; a[I.tail] += n[8];
    a[I.lean] += clamp(-S.turn * S.vf * 0.5, -8, 8) * (1 - S.air) * (S.seat.wide ? 0.25 : 1); a[I.hy] += clamp(S.head * 57, -34, 34); a[I.taily] += w * Math.sin(t * 2.1) * 9; air_.touch(a, S, dt);
  }
  function hover(M, a, dt) { // low over the ground: a small calm rise and fall; a bird beats its wings slowly and glides in between
    S.fly += dt * (0.75 + 0.35 * Math.min(1, S.vf / 7) + S.rush * 0.6); const p = S.fly * 2 * PI, rest = 0.5 + 0.5 * Math.sin(S.fly * 0.9); a[I.y] += Math.sin(p * 0.6) * 0.018 * S.on; if (M.feet.length) { const b = (0.35 + 0.65 * rest) * S.on * (1 - 0.75 * wings.k) * (air_.way.beat ? 1 - S.air : 1); a[I.w] += (Math.sin(p) * 17 + 6) * b; a[I.wt] += Math.cos(p) * 6 * b; a[I.y] -= Math.cos(p - 0.4) * 0.02 * b; }
  }
  const ground = (x, z, y) => { if (!C) return y; const g = floorAt(C, x, z, y + 0.25); return g > y - 0.75 && g < y + 0.75 ? g : y; };
  return Object.assign(S, {
    touch, wings, air_, flies: () => air_.way.fly, // on its own wings: no umbrella
    // seat: its line in ride_seat.js · up: how much higher it floats, in its own measure · base: how fast it runs with you, m/s
    mount(b, at, seat, up, base, kind = '') { B = b; air_.set(kind); wings.reset(); b.touch = touch; b.steady = true; Object.assign(S, { seat, up, base, on: 0, fly: 0, flat: !!seat.hover || b.body.form.rig.legs.length > 4 || !b.body.form.rig.legs.length }); now.fill(0); v.fill(0); Object.assign(S, { how: 'ground', t: 0, air: 0, glide: 0, landed: 0, over: 0, pitch: 0, pitchV: 0, roll: 0, step: 0, sx: 0, sz: 0, sy: 0, swing: 0, swingV: 0, first: true, press: 0, pressV: 0, vf: 0, turn: 0, head: 0, flip: 0, ground: true, vy: 0, gone: 0, rush: 0, was: 0 }); S.yaw = at.yaw; },
    level: (x, z, y) => ground(x, z, y),
    room(x, z, y) { const o = shove(C, x, z, y, 0.45); return !o.x && !o.z && (!C || Math.abs(floorAt(C, x, z, y + 0.25) - y) < 0.3); },
    off() { if (!B) return; if (B.touch === touch) B.touch = null; B.steady = false; const M = B.body?.move; if (M) { M.soft = M.steep = M.calm = 1; M.bent = null; add(M.carry, S.seat, S.on, S.up); tuck(M.carry, S.seat, S.on * wings.k); M.blend = 0.22; } /* it lets go of its pose softly */ B.root.rotation.x = B.root.rotation.z = 0; B = null; },
    // at: where you are and how fast; p: the runner (or a friend's, with the same words)
    move(at, p, dt, legs) {
      if (!B) return; const d = Math.min(Math.max(dt, 0), 0.05), R = B.root, on = !!p.ground, vy = p.vy || 0, vf = Math.hypot(at.vx, at.vz), size = B.size, form = B.body.form; S.landed = 0; S.kicked = false; S.beat = false; S.rush += (clamp((vf / S.base - 1.12) / 0.2, 0, 1) - S.rush) * (1 - Math.exp(-d * 9)); /* from how fast it goes, so a friend's animal does it too */
      if (S.first) { S.yaw = at.yaw; S.y0 = at.y; }
      // it turns with you, and never slower than you would: only the last bit is soft
      const was = S.yaw; S.yaw = wrap(S.yaw + wrap(at.yaw - S.yaw) * (1 - Math.exp(-d * 20))); const om = d > 0 ? wrap(S.yaw - was) / d : 0; S.turn += (clamp(om, -6, 6) - S.turn) * (1 - Math.exp(-d * 10)); S.head += (clamp(wrap(at.yaw - S.yaw) * 1.6 + S.turn * 0.05, -0.6, 0.6) - S.head) * (1 - Math.exp(-d * 14));
      // ---- what it does
      const flip = (p.flip || 0) > S.flip + 0.05; S.flip = p.flip || 0; let how = S.how;
      if (p.climb > 0 || p.mantle > 0) how = 'climb'; else if (p.glide && !on) how = 'glide'; else if (!on && (p.dive || S.rush > 0.4) && !flip && S.how !== 'kick') how = 'leap'; else if (on) how = 'ground';
      else if (flip) { how = 'kick'; S.kicked = true; } else if (how === 'ground' || how === 'climb') how = vy > 1 ? 'jump' : 'fall'; else if (how === 'glide' || how === 'leap') how = 'fall'; else if (how === 'kick' && S.t > 0.42) how = 'jump';
      if (how !== S.how || S.kicked) { S.how = how; S.t = 0; } S.t += d;
      if (on && !S.ground && !S.first) { S.landed = clamp(-S.vy / 12, 0.25, 1.4); S.pressV -= (1.1 + S.landed * 1.5) * air_.way.push; air_.landed(S.landed); } else if (!on && S.ground && vy > 2 && !S.first) S.pressV -= 0.7 * air_.way.push; // off: a short press while it is already going up, so the jump itself never waits
      S.ground = on; S.vy = vy; S.vf = on ? p.chute ? 0 : vf : S.vf + (vf - S.vf) * Math.min(1, d * 8); /* chute: down a slide it stands and slides, its feet do not run (slide.js) */
      for (let i = 0; i < 2; i++) { S.pressV += (-S.press * air_.way.spring - S.pressV * air_.way.damp) * d / 2; S.press = clamp(S.press + S.pressV * d / 2, -0.17, 0.06); }
      const soon = !on && vy < -2 && how !== 'glide' && C && at.y - floorAt(C, at.x, at.z, at.y + 0.25) < -vy * 0.1; S.soon = soon; /* a tenth of a second before the ground its feet are already where they must stand */ const off = how === 'ground' || soon ? 0 : 1; S.air += (off - S.air) * (1 - Math.exp(-d * (off ? 22 : 26))); S.glide += ((how === 'glide' ? 1 : 0) - S.glide) * (1 - Math.exp(-d * 9));
      // ---- the pose it goes to: between two of them while it flies
      let P = POSE.none, Q = P, k = 0;
      if (how === 'jump' || how === 'fall') { if (vy > 0) { P = pose('tuck'); Q = pose('leap'); k = clamp(vy / 8, 0, 1); } else { P = pose('tuck'); Q = pose('reach'); k = clamp(-vy / 7, 0, 1); } }
      else if (how === 'kick') { P = Q = S.t < 0.11 ? pose('gather') : pose('kick'); if (S.t > 0.26) { Q = pose('tuck'); k = clamp((S.t - 0.26) / 0.16, 0, 1); } } else if (how !== 'ground') P = Q = pose({ glide: 'hang', leap: 'dash', climb: 'climb' }[how]);
      if (soon) { P = Q = POSE.none; k = 0; } const w0 = how === 'ground' || soon ? 34 : how === 'kick' ? 34 : how === 'glide' ? Math.min(9, air_.way.quick) : air_.way.quick; for (let i = 0; i < N; i++) { const to = P[i] + (Q[i] - P[i]) * k, x = now[i] - to, b = v[i] + w0 * x, e = Math.exp(-w0 * d); now[i] = to + (x + b * d) * e; v[i] = (v[i] - b * w0 * d) * e; }
      // ---- room for its nose and its tail: the runner is as wide as a person, the animal is longer. What is in the way pushes it back, and turns it along
      const sn = Math.sin(S.yaw), cs = Math.cos(S.yaw), lf = Math.min(1.05, legs.front * size) - 0.22, lb = clamp(-legs.tail * size, 0.2, 0.85); let gx = 0, gz = 0, tw = 0;
      if (C) { const f = shove(C, at.x + sn * lf, at.z + cs * lf, at.y, 0.3), fa = f.x * sn + f.z * cs, fs = f.x * cs - f.z * sn, b = shove(C, at.x - sn * lb, at.z - cs * lb, at.y, 0.26), ba = b.x * sn + b.z * cs, bs = b.x * cs - b.z * sn, al = clamp(Math.abs(fa) > Math.abs(ba) ? fa : ba, -0.75, 0.75), sd = clamp((fs + bs) / 2, -0.4, 0.4); gx = sn * al + cs * sd; gz = cs * al - sn * sd; tw = clamp((fs - bs) / (lf + lb), -0.5, 0.5); }
      const g1 = S.first ? 1 : 1 - Math.exp(-d * 15); S.sx += (gx - S.sx) * g1; S.sz += (gz - S.sz) * g1; S.sway += (tw - S.sway) * g1; const yaw = S.yaw + S.sway, x = at.x + S.sx, z = at.z + S.sz; wings.step(at, yaw, S.seat.fold, d, shove);
      // ---- the ground under its four feet: it lies as the ground lies
      let pitch = 0, roll = 0, low = 0, hill = 0; const G = S.flat ? PADS : form.rig.legs, c = Math.cos(yaw), s = Math.sin(yaw);
      if (on && C && (G.length === 4 || S.flat)) {
        let f = 0, b = 0, l = 0, r = 0, zf = 0, zb = 0, xl = 0; for (let i = 0; i < 4; i++) { const q = G[i].pad, px = q[0] * size, pz = q[2] * size, y = h[i] = ground(x + px * c + pz * s, z - px * s + pz * c, at.y) - at.y; if (pz > 0) { f += y / 2; zf += pz / 2; } else { b += y / 2; zb += pz / 2; } if (px > 0) { l += y / 2; xl += px / 2; } else { r += y / 2; xl -= px / 2; } }
        pitch = -clamp(Math.atan2(f - b, zf - zb), -0.5, 0.5); roll = clamp(Math.atan2(l - r, xl), -0.32, 0.32) * 0.8; low = f + (b - f) * zf / (zf - zb); hill = (f - b) / (zf - zb); // its middle, on the line between its feet
      } else if (!on) pitch = how === 'glide' ? Math.sin(S.t * 1.5) * 0.035 - 0.03 : clamp(-vy * 0.022 * air_.way.tip, -0.34, 0.28);
      const g2 = S.first ? 1 : 1 - Math.exp(-d * (on ? 13 : 9)); { const w = on ? 26 : 15, x = S.pitch - pitch, b = S.pitchV + w * x, e = Math.exp(-w * d); if (S.first) { S.pitch = pitch; S.pitchV = 0; } else { S.pitch = pitch + (x + b * d) * e; S.pitchV = (S.pitchV - b * w * d) * e; } } // it starts to tip softly too
      // under the umbrella it hangs: it swings out of a bend and comes back
      S.swingV += ((clamp(-om * 0.09, -0.3, 0.3) * S.glide * (air_.way.fly ? 0 : 1) - S.swing) * 26 - S.swingV * 5) * d; S.swing += S.swingV * d; S.roll += (roll - S.roll) * g2;
      // a step up or down is not a jerk
      const jump = at.y + low - S.y0 - hill * (at.vx * s + at.vz * c) * d; /* a hill is no step */ if (on && !S.first && Math.abs(jump) > 0.07 && Math.abs(jump) < 0.7 && !S.landed) S.step = clamp(S.step - jump, -0.4, 0.4); S.y0 = at.y + low; S.step *= Math.exp(-d * (on ? 13 : 26));
      let need = 0; if (S.seat.wide && on && C && G.length === 4) for (let i = 0; i < 4; i++) { const q = G[i].pad, px = q[0] * size, pz = q[2] * size, k = 1 + S.seat.wide / Math.hypot(px, pz); need = Math.max(need, ground(x + (px * c + pz * s) * k, z + (pz * c - px * s) * k, at.y) - at.y - low - S.step + (pz * Math.sin(S.pitch) - px * Math.sin(S.roll)) * k); } S.over += (Math.min(need, 0.16) - S.over) * (S.first ? 1 : 1 - Math.exp(-d * (need > S.over ? 30 : 8))); // wide feet on a slope: it stands on the highest place under its toes
      B.place(x, at.y + low + S.step + S.over, z, yaw, S.pitch); R.rotation.z = S.roll + S.swing + S.glide * Math.sin(S.t * 1.15) * (air_.way.fly ? 0.015 : 0.05); B.walk(on ? vf : 0, om); B.bored = 5; /* it does not lie down under you */ S.first = false; S.x = x; S.z = z;
    },
  });
}
