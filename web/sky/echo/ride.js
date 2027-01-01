// WOLKENTUIN: riding. A grown, big animal that walks with you carries you: faster than your own feet, and only to look around. Nobody fights from
// its back. One tap and you sit, one tap and you stand beside it again; a door, a game, a bench or a fight sets you down by itself.
// Nothing here is kept or rewarded: the server knows nothing of it. Who can carry you: rideOf in rules/grow.js.
//   const ride = createRide({ root, store, p, X, C, pack, audio, fx, free })     free(): you may ride now
//   ride.can -> the animal beside you that could carry you, or null · ride.on · ride.speed · ride.toggle() · ride.stop() · ride.pose(at, dt)
//   ride.sprint(): a burst of speed, ten seconds between two (ride_dash.js) · ride.step(dt): every step of the rules, before ride.speed is read
//   ride.eye(at): after your figure is drawn, what the camera follows: calm, not every step of its back · ride.lens -> so many times further back the camera stands
// ride_fit.js measures its back, ride_sit.js puts you on it, ride_move.js lets it jump, sprint, glide and stand on a slope.
import { P } from '../sim.js';
import { growthOf, rideOf } from './rules/grow.js';
import { createDash } from './ride_dash.js';
import { createGait } from './ride_move.js';
import { seatOf } from './ride_seat.js';
import { HIGH, createSit } from './ride_sit.js';
import { Matrix4, Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';

const UP = 0.68, DOWN = 0.6, LAST = 1.25, ease = k => k * k * (3 - 2 * k), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); // getting on, getting off, and until the animal has slowed down and is its own again, s
export function createRide({ root = null, store, p, X, C = null, pack = () => null, audio = null, fx = null, free = () => true, input = null, lang = 'en', w = null }) {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./ride.css', import.meta.url).href; document.head.append(css);
  const go = createGait(C), sit = createSit(), seat = { x: 0, y: 0, z: 0 }, from = { x: 0, z: 0, yaw: 0 }, foot = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0 }, end = { t: 0, B: null, side: 0, dx: 0, dy: 0, dz: 0, x: 0, z: 0, y: 0, vx: 0, vz: 0, yaw: 0 };
  const SOME = { sit: 'astride' }, small = new Map(); let kind = '', B = null, id = null, up = 0, eyeY = NaN; const dash = createDash({ root, input, fx, audio, lang, off: () => ride.toggle() }), leave = c => sit.leave(c, end.t, DOWN), grass = { n: 3, scale: 0.6 }, earth = { n: 2, scale: 0.7 };
  let two = null; /* who rides with you: ride_along.js, fetched for your own animal only */ if (root) import('./ride_along.js').then(m => { two = m.createAlong({ ride, C, p }); }).catch(() => {});
  const mine = () => store.state.creatures?.find(c => c.id === store.state.team.walk[0]) || null;
  const can = () => { const c = mine(); return c && rideOf(c) ? c : null; };
  function start() {
    const c = can(), b = c && pack()?.at(c.id); if (!b?.body || B || p.climb > 0 || !free()) return false; settle(); const r = b.root, dx = r.position.x - p.x, dz = r.position.z - p.z, near = Math.hypot(dx, dz) < 4; if (!pack().ride(c.id)) return false;
    from.x = near ? dx : 0; from.z = near ? dz : 0; from.yaw = near ? wrap(r.rotation.y - p.yaw) : 0; const seat = seatOf(c.species) || SOME; small.delete(b); sit.fit(b, seat); const wide = b.tall * (seat.big || 1); go.mount(b, p, seat, seat.hover ? (seat.hover / wide - sit.fitted.low) / sit.fitted.size : 0, P.RUN * rideOf(c).speed * growthOf(c).fast, c.species); X.fly = go.flies(); eyeY = NaN;
    root?.classList.add('is-mount'); dash.show(true); X.body = null; B = b; id = c.id; kind = c.species; up = 0; b.stop?.(); b.mood('happy'); audio?.play?.('bounce'); return true;
  }
  // It grows while you get on and is its own size again when you are off, softly: no jump in one picture
  const grow = (b, k) => b.scale(1 + ((sit.fitted?.seat.big || 1) - 1) * k), shrink = dt => { for (const [b, k] of small) { const n = k - (k - 1) * (1 - Math.exp(-dt * 7)); if (b.body && n > 1.004) { small.set(b, n); b.scale(n); } else { small.delete(b); b.scale(1); } } };
  // What it carries on its head stands before your way while you glide: for your own lens it becomes thin there, softly. The next one to wear this body gets it whole
  const spot = new Vector3(), bone = new Matrix4(), whole = b => { const u = b?.body?.mat?.eb; if (u?.ebHole) { u.ebHole.value.w = 0; u.ebLeft.value = 0; } };
  function thin(b, k) {
    const T = sit.fitted?.seat.thin, u = b.body.mat?.eb, cam = w?.camera; if (!T || !cam || !u?.ebHole) return; if (k < 0.02) { if (u.ebHole.value.w) whole(b); return; }
    bone.fromArray(b.body.frame.boneMatrices, b.body.form.rig.by[T.bone] * 16); spot.fromArray(T.at).applyMatrix4(bone).applyMatrix4(b.body.mesh.matrix).applyMatrix4(b.root.matrixWorld).applyMatrix4(cam.matrixWorldInverse); const d = -spot.z, f = cam.projectionMatrix.elements[5] / d;
    if (d < 1) return whole(b); u.ebHole.value.set(spot.x * f, spot.y * f, T.r * b.size * f, d + T.r * b.size); u.ebLeft.value = 1 - (1 - T.left) * k;
  }
  function settle() { if (!end.B) return; end.B = null; if (X.body === leave) X.body = null; pack()?.ride(null); } // it is its own master again
  function stop(soft = false) {
    if (!B) return; const b = B, r = b.root; root?.classList.remove('is-mount'); dash.show(false); whole(b); B = null; go.off(); sit.off(); if (b.size !== b.tall) small.set(b, b.size / b.tall); X.anim = null; X.body = null; X.fly = false; X.face = undefined; b.walk(0); audio?.play?.(soft ? 'jump' : 'tap', { vol: 0.5 }); id = null;
    if (soft && up > 0.5) Object.assign(end, { B: b, t: 0, dx: seat.x - foot.x, dy: seat.y + HIGH - 0.5 - foot.y, dz: seat.z - foot.z, x: r.position.x, y: r.position.y, z: r.position.z, vx: foot.vx, vz: foot.vz, yaw: r.rotation.y, side: aside(r) }), X.body = leave; else pack()?.ride(null);
  }
  function aside(r) { // to which side it goes on, so that you come down beside it: where there is room
    const s0 = Math.cos(r.rotation.y), c0 = Math.sin(r.rotation.y); for (const s of [1, -1]) if (go.room(r.position.x + s0 * 1.25 * s, r.position.z - c0 * 1.25 * s, r.position.y)) return s; return 0;
  }
  // You push yourself up out of the saddle, come down beside it in a crouch and can run at once; it runs on for a few metres, slows down and comes back to you
  function after(at, dt) {
    const was = end.t, b = end.B; end.t += dt; const t = end.t;
    if (was < DOWN) { const u = Math.min(1, t / DOWN), w = 1 - ease(Math.min(1, u / 0.62)), h = u < 0.2 ? end.dy + 0.26 * Math.sin(u / 0.2 * Math.PI / 2) : (end.dy + 0.26) * (1 - Math.min(1, (u - 0.2) / 0.42) ** 2); at.x += end.dx * w; at.z += end.dz * w; at.y += Math.max(0, h); X.x = at.x; X.y = at.y; X.z = at.z; X.yaw = at.yaw + Math.sin(Math.min(1, u / 0.62) * Math.PI) * -0.55 * end.side; if (was < DOWN * 0.62 && t >= DOWN * 0.62 && p.ground) { fx?.burst?.('puff', at.x, at.y + 0.08, at.z, { n: 4 }); audio?.play?.('tap'); } if (t >= DOWN && X.body === leave) X.body = null; }
    if (b?.body) {
      const slow = Math.exp(-dt * 2.1), a = Math.min(1, t / 0.34), a0 = Math.min(1, was / 0.34), q = (ease(a) - ease(a0)) * 1.25 * end.side; end.vx *= slow; end.vz *= slow; let x = end.x + end.vx * dt, z = end.z + end.vz * dt; if (Math.hypot(end.vx, end.vz) > 0.5 && !go.room(x + Math.sin(end.yaw) * 0.6, z + Math.cos(end.yaw) * 0.6, end.y)) { end.vx = end.vz = 0; x = end.x; z = end.z; }
      end.x = x + Math.cos(end.yaw) * q; end.z = z - Math.sin(end.yaw) * q; const g = go.level(end.x, end.z, end.y); end.y += (g - end.y) * Math.min(1, dt * 14); b.place(end.x, end.y, end.z, end.yaw).walk(Math.max(Math.hypot(end.vx, end.vz), a < 1 && end.side ? 2 : 0));
    }
    if (t >= LAST) { b?.walk(0); settle(); }
  }
  const ride = {
    get on() { return !!B; }, get two() { return two; }, get kind() { return kind; }, get free() { return !!B || !!free(); }, get id() { return id; }, get can() { return can(); }, get speed() { return B ? (rideOf(mine())?.speed ?? 1) * growthOf(mine()).fast * dash.scale : 1; }, get back() { return B; }, get lens() { return B ? 1.06 + 0.08 * dash.k + 0.08 * (two?.her ? two.two.k : 0) : 1; }, get tip() { return B ? Math.max(0.3 * dash.k, 0.17 * (two?.her ? two.two.k : 0)) : 0; } /* with somebody behind you a little higher and further: you still see yourself */, dash, sprint: () => !!B && up > 0.6 && dash.go(), step(dt) { dash.step(dt); }, go, sit,
    toggle: () => (B ? (stop(true), true) : start()), start, stop,
    pose(at, dt) { // it stands where your feet would be; you sit on it
      dash.tick(dt); if (small.size) shrink(dt); if (!B) { if (end.B) { if (free()) after(at, dt); else settle(); } return; } if (!free() || id !== store.state.team.walk[0] || pack()?.at(id) !== B || !B.body) return stop();
      up = Math.min(1, up + dt / UP); const k = ease(up), w = (1 - k) * (1 - k); foot.x = at.x + from.x * w; foot.y = at.y; foot.z = at.z + from.z * w; foot.yaw = at.yaw + from.yaw * w; foot.vx = at.vx; foot.vz = at.vz;
      go.on = k; grow(B, k); go.move(foot, p, dt, sit.fitted); const vf = Math.hypot(at.vx, at.vz), vy = p.vy || 0, d = Math.min(dt, 0.05);
      sit.fast += (Math.min(1, vf / 10) - sit.fast) * (1 - Math.exp(-d * 6)); sit.lean += (Math.max(-0.4, Math.min(0.4, -go.turn * vf * 0.012)) - sit.lean) * (1 - Math.exp(-d * 8)); sit.head = go.head * 0.6; sit.air = go.air; sit.rush = go.rush; sit.on = up; dash.wind(at, d, root ? dash.k : go.rush); /* a friend's animal: from how fast it goes */ sit.umb = go.flies() ? 0 : go.glide; /* what flies by itself needs no umbrella (ride_air.js) */ sit.sway = go.swing;
      sit.place(seat, d, vy, !p.ground, go.soon); const x = at.x, y = at.y, z = at.z, hop = Math.sin(up * Math.PI) * 0.34 * (up < 1 ? 1 : 0); at.x = x + (seat.x - x) * k; at.z = z + (seat.z - z) * k; at.y = y + (seat.y - y) * k + hop;
      if (go.landed) { fx?.burst?.('puff', go.x, y + 0.08, go.z, { n: 3 + Math.round(go.landed * 4) }); audio?.play?.('tap', { vol: 0.3 + go.landed * 0.3 }); } if (go.kicked) fx?.burst?.('puff', go.x - Math.sin(at.yaw) * 0.5, y + 0.15, go.z - Math.cos(at.yaw) * 0.5, { n: 5 }); if (go.beat && vf > go.base * 0.8 && !sit.fitted.seat.hover && p.ground) { const sx = Math.sin(at.yaw) * 0.75, cz = Math.cos(at.yaw) * 0.75; fx?.burst?.('dust', go.x - sx, y, go.z - cz, earth); if (go.rush > 0.3) fx?.burst?.('leaves', go.x - sx, y + 0.1, go.z - cz, grass); }
      X.x = at.x; X.y = at.y; X.z = at.z; X.yaw = go.yaw + go.sway; X.anim = 'sit'; X.face = 'happy'; X.body = sit.body; thin(B, go.glide);
    },
    eye(at) { if (!B) { eyeY = NaN; return; } const f = sit.fitted, to = (f.y + f.lift + go.up * f.size * go.on) * B.size - 0.35; eyeY = Number.isNaN(eyeY) ? 0 : eyeY + (to - eyeY) * 0.08; at.x = foot.x; at.y = foot.y + eyeY; at.z = foot.z; },
    dispose() { stop(); settle(); two?.stop(); for (const b of small.keys()) b.scale(1); small.clear(); dash.dispose(); css.remove(); },
  }; return ride;
}
