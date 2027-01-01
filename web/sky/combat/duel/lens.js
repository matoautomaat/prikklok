// THE CAMERA OF THE DUEL. You are in it: low and close behind you, a little to the right, with both of you in the picture all the time. It breathes with the fight: it leans in on
// your blow, gives a little when something heavy lands, swings round with a dodge, and opens when the other winds up something big. Every number: CAM in table.js. It writes
// only the camera (camera.js cut); cam.yaw stays what your stick goes by. You can turn it yourself at any time; it waits, and then softly finds the other again.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { clear, follow1, spring, turn } from '../../camera.js';
import { COLUMNS, COURT, onRing } from '../../places/skerry_court.js';
import { CAM, ending } from './table.js';
const { sin, cos, atan2, hypot, min, max, abs, exp, sqrt } = Math, soft = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, KEYS = ['dist', 'side', 'up', 'pitch', 'fov', 'turn', 'look', 'on'];
export function createDuelLens({ C, cam, camera, view }) {
  const S = { x: spring(0), y: spring(0), z: spring(0), yaw: spring(0), kx: spring(0), kz: spring(0) }, g = Object.fromEntries(KEYS.map(k => [k, spring(0)])), user = { yaw: 0, pitch: 0, t: 0 }, hits = []; let on = false, swing = 0, big = 0, dead = -1, t = 0, lock = 0, free = 9, fast = 0, pass = 0, open = 0, run = 0, leap = 0, astray = 0, of = null; const P = new T.Vector3(), sum = {}, O = { x: 0, z: 0 };
  const pulse = (o, k = 1) => hits.push({ o, t: 0, k });
  function begin(F, me) {
    const n = cam.now; on = true; of = F; t = 0; dead = -1; big = swing = open = run = leap = astray = 0; user.yaw = user.pitch = user.t = 0; hits.length = 0; const set = (s, v) => { s.x = v; s.v = 0; };
    set(S.x, n.x); set(S.y, n.y); set(S.z, n.z); set(S.yaw, n.yaw); set(S.kx, 0); set(S.kz, 0); set(g.dist, n.dist); set(g.side, n.side || 0); set(g.up, n.up); set(g.pitch, n.pitch); set(g.fov, n.fov); set(g.turn, 0); set(g.look, n.look || 0); set(g.on, 0); free = n.dist; lock = n.yaw;
  }
  const kick = (x, z, k) => { if (!cam.shake || api.reduced) return; const l = hypot(x, z) || 1; S.kx.v += x / l * k * 22; S.kz.v += z / l * k * 22; };
  function listen(events, F, e) {
    const p = F.player; for (const v of events) {
      const dx = e.x - p.x, dz = e.z - p.z;
      if (v.type === 'swing' && v.to === p && !v.echo) pulse(v.answer ? CAM.lean.answer : v.heavy ? CAM.lean.heavy : CAM.lean.light);
      else if (v.type === 'hit' && v.to === e && v.tier !== 'tick') kick(dx, dz, v.answer ? CAM.kick.answer : v.heavy ? CAM.kick.heavy : CAM.kick.light);
      else if (v.type === 'dodge' && v.to === p) { const a = turn((v.yaw ?? p.yaw) - atan2(dx, dz)); swing = sin(a) * CAM.dodge.swing * (camera.aspect < .85 ? .3 : 1); pulse({ dist: CAM.dodge.dist, time: CAM.dodge.time }); }
      else if (v.type === 'perfect') pulse(CAM.perfect); else if (v.type === 'hurt' && v.to === p && !v.plain) kick(-dx, -dz, CAM.kick.hurt);
      else if (v.type === 'knock' && v.to === p) { kick(-dx, -dz, CAM.kick.toss); pulse(CAM.toss); } else if (v.type === 'impact' && v.blow) kick(sin(e.yaw), cos(e.yaw), CAM.kick.step * 3);
    }
  }
  const add = (o, k) => { for (const q of KEYS) if (o[q]) sum[q] += o[q] * k * (q === 'side' || q === 'dist' && o[q] < 0 ? thin : 1); }; let thin = 1; // on a phone that stands there is no room aside
  const api = { reduced: false, get on() { return on; }, end() { on = false; of = null; },
    frame(dt, F, e, it, me, events, L) { // it: where you see the boss; me: where you see yourself
      if (!on || of !== F) begin(F, me); if (!(dt > 0)) dt = 1e-4; t += dt; listen(events, F, e);
      const dx = it.x - me.x, dz = it.z - me.z, d = hypot(dx, dz), D = e.duel, upright = camera.aspect < .85, base = upright ? CAM.tall : CAM.base, over = e.hp <= 0; if (over && dead < 0) dead = 0; if (dead >= 0) dead = ending(dead, dt);
      for (const k of KEYS) sum[k] = base[k] || 0; thin = upright ? .2 : 1;
      // ---- what the fight asks for
      add(CAM.near, soft((CAM.near.from - d) / (CAM.near.from - CAM.near.at))); add(CAM.far, soft((d - CAM.far.from) / (CAM.far.at - CAM.far.from)));
      const q = e.cue, wants = q && !over ? soft((q.duration - CAM.big.from) / (CAM.big.to - CAM.big.from)) * soft(q.t / q.duration * 2.2) * (q.t > q.duration ? max(0, 1 - (q.t - q.duration) * 4) : 1) : 0; big += (wants - big) * (1 - exp(-dt * 7)); add(CAM.big, big);
      if (D?.state === 'kneel') add(CAM.kneel, soft(D.t / .5) * soft((2.9 - D.t) / .5)); if (D?.state === 'turn') add(CAM.turnact, soft(D.t / .5) * soft((2.6 - D.t) / .6));
      if (!over) { // what you must be able to read: its blade while it winds up, and where it is
        const M = CAM.see, tip = it.blade; if (tip && q && q.t < q.duration) { P.copy(tip).project(camera); const off = P.z < 1 ? max(abs(P.x) - (upright ? .25 : 0), abs(P.y)) - M.edge : 0; open = min(1, max(0, open + (off > 0 ? min(.5, off) * M.give : -M.back * min(1, -off * 4)) * dt)); } else open = max(0, open - M.back * dt); add(M.add, open * (upright ? .6 : 1));
        const high = it.head ? soft((it.head.y - it.y - 3.1 - CAM.leap.from) / (CAM.leap.to - CAM.leap.from)) : 0; leap += (high - leap) * (1 - exp(-dt * CAM.leap.rate)); add(CAM.leap.add, leap);
        P.set(it.x, me.y + 1.9, it.z).project(camera); astray += ((P.z < 1 ? soft((abs(P.x) - M.lost) / .45) : 1) - astray) * (1 - exp(-dt * 16));
        const v = hypot(me.vx || 0, me.vz || 0); run += (soft((v - CAM.run.from) / (CAM.run.to - CAM.run.from)) * (F.hero?.dodge > 0 || F.hero?.action ? 0 : 1) - run) * (1 - exp(-dt * 3)); add(CAM.run.add, run);
      } else { astray = 0; leap *= exp(-dt * 5); }
      if (!over) add(CAM.pass.add, pass); for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i], u = (h.t += dt) / h.o.time; if (u >= 1) { hits.splice(i, 1); continue; } add(h.o, h.k * soft(u / .22) * (1 - soft((u - .3) / .7))); }
      if (dead >= 0) for (const s of CAM.death) { const k = soft((dead - s.at) / s.time); if (k > 0) for (const q of KEYS) sum[q] += ((upright ? q === 'side' ? s.side * .2 : q === 'fov' ? s.fov + 12 : q === 'dist' ? s.dist * 1.15 : s[q] : s[q]) - sum[q]) * k; }
      const zoom = max(.8, min(1.3, cam.zoom || 1)); sum.dist *= zoom; if (L.zoom) cam.zoom = max(.42, min(2, cam.zoom * exp(L.zoom * .13)));
      // ---- your own hand on it
      if (L.lookX || L.lookY) { user.yaw = turn(user.yaw - L.lookX * .0046); user.pitch = max(-.32, min(.75, user.pitch + L.lookY * .0036)); user.t = CAM.hold; } else if ((user.t -= dt) < 0) { const k = exp(-dt * CAM.back); user.yaw *= k; user.pitch *= k; }
      swing *= exp(-dt / CAM.dodge.time * 2.2);
      // ---- towards the other, never faster than an eye can follow, and it does not spin when it stands on top of you
      if (d > .9) { const to = turn(atan2(dx, dz) - lock), k = soft((d - .9) / 1.2); pass += (soft((abs(to) - CAM.pass.from) / CAM.pass.over) - pass) * (1 - exp(-dt * 14)); const most = CAM.speed.most * (1 + CAM.pass.turn * max(pass, astray)); lock = turn(lock + max(-most * dt, min(most * dt, to * (1 - exp(-dt * (11 + 8 * astray) * k))))); }
      const w = CAM.speed, yaw = lock + user.yaw + swing + (dead < 0 && user.t <= 0 ? CAM.orbit.wide * sin(t * CAM.orbit.rate) : 0) , y0 = S.yaw.x; follow1(S.yaw, y0 + turn(yaw - y0), w.turn * (user.t > 0 ? 3 : 1.6 + max(pass, 1.2 * astray)), dt);
      for (const k of KEYS) follow1(g[k], sum[k], k === 'fov' ? w.fov : w.give * (1 + 1.6 * pass), dt); cam.yaw = turn(S.yaw.x); cam.pitch += (.25 - cam.pitch) * (1 - exp(-3 * dt));
      fast += ((F.hero?.dodge > 0 || F.hero?.slipped > 0 ? 1 : 0) - fast) * (1 - exp(-dt * 9)); const quick = w.place * (1 + 1.3 * fast), lag = 2 / w.place * .7; O.x = me.x + dx * g.on.x; O.z = me.z + dz * g.on.x; follow1(S.x, O.x + (dead < 0 ? (me.vx || 0) * lag : 0), quick, dt); follow1(S.z, O.z + (dead < 0 ? (me.vz || 0) * lag : 0), quick, dt); follow1(S.y, me.y, me.ground ? 7 : 4, dt); follow1(S.kx, 0, 16, dt); follow1(S.kz, 0, 16, dt);
      // ---- where it stands: inside the ring of columns, above the floor, and nothing between it and you
      if (upright) { const u = 1 - exp(-dt * 16), yw = S.yaw.x + g.turn.x, c = cos(yw), s = sin(yw), ox = O.x - S.x.x, oz = O.z - S.z.x, near = min(0, ox * s + oz * c + .5) * u; S.x.x += near * s; S.z.x += near * c; // you stay in a narrow picture: not thrown into the lens, and not out at the side
        const off = -ox * c + oz * s - g.side.x, most = max(.3, (min(g.dist.x, free) - .5) * Math.tan(g.fov.x * .0087) * camera.aspect - CAM.narrow), more = max(0, abs(off) - most) * (off > 0 ? 1 : -1) * u; S.x.x -= more * c; S.z.x += more * s; }
      const yw = turn(S.yaw.x + g.turn.x), fx = sin(yw), fz = cos(yw), rx = -fz, rz = fx; let pitch = max(.03, g.pitch.x + user.pitch), want = g.dist.x, x = S.x.x + S.kx.x, z = S.z.x + S.kz.x, side = g.side.x;
      const ax = x + rx * side, az = z + rz * side, hy = S.y.x + g.up.x, cp = cos(pitch), cx = ax - COURT.x, cz = az - COURT.z, R = COURT.ring - CAM.room, in_ = cx * cx + cz * cz < R * R; let room = want;
      if (in_) { const b = -(cx * fx + cz * fz), c = cx * cx + cz * cz - R * R; room = min(room, (-b + sqrt(max(0, b * b - c))) / cp); } // back along the view to the ring
      else for (const [a, h, r] of COLUMNS) { const [X, Z] = onRing(a), u = (X - ax) * -fx + (Z - az) * -fz, off = abs((X - ax) * fz - (Z - az) * fx); if (u > 0 && off < r + .45) room = min(room, (u - r - .5) / cp); }
      const f = clear(C, O.x, hy, O.z, ax - fx * cp * want, hy + sin(pitch) * want, az - fz * cp * want); if (f < 1) room = min(room, f * want);
      room = max(CAM.least, room); free += (room - free) * (1 - exp(-dt * (room < free ? 12 : 3))); const dist = min(want, free), gone = want - dist; pitch += min(.5, gone * .17); // no room behind you: it goes up a little instead
      const ground = C.ground?.(ax - fx * dist, az - fz * dist, hy + 1); let up = g.up.x; if (Number.isFinite(ground)) up = max(up, ground + CAM.low - S.y.x - sin(pitch) * dist);
      view.fov = 0; cam.view = null; cam.cut({ x, y: S.y.x, z, yaw: yw, pitch, dist, fov: g.fov.x, side, up, look: g.look.x + leap * CAM.leap.look }); return true;
    } };
  return api;
}
