// WOLKENTUIN: riding. A grown, big animal that walks with you carries you: faster than your own feet, and only to look around. Nobody fights from
// its back. One tap and you sit, one tap and you stand beside it again; a door, a game, a bench or a fight sets you down by itself.
// Nothing here is kept or rewarded: the server knows nothing of it. Who can carry you: rideOf in rules/grow.js.
//   const ride = createRide({ root, store, p, X, C, pack, audio, fx, free })     free(): you may ride now
//   ride.can -> the animal beside you that could carry you, or null · ride.on · ride.speed · ride.toggle() · ride.stop() · ride.pose(at, dt)
//   ride.eye(at): after your figure is drawn, what the camera follows: calm, not every step of its back · ride.lens -> so many times further back the camera stands
// ride_fit.js measures its back, ride_sit.js puts you on it, ride_move.js lets it jump, skid, glide and stand on a slope.
import { rideOf } from './rules/grow.js';
import { createGait } from './ride_move.js';
import { HIGH, createSit } from './ride_sit.js';

const UP = 0.36, DOWN = 0.34, ease = k => k * k * (3 - 2 * k), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); // the hop up and the hop down, s
export function createRide({ root = null, store, p, X, C = null, pack = () => null, audio = null, fx = null, free = () => true }) {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./ride.css', import.meta.url).href; document.head.append(css);
  const go = createGait(C), sit = createSit(), seat = { x: 0, y: 0, z: 0 }, from = { x: 0, z: 0, yaw: 0 }, foot = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0 }, end = { x: 0, y: 0, z: 0, k: 1, B: null, side: 0, sx: 0, sz: 0, yaw: 0 };
  let B = null, id = null, up = 0, eyeY = NaN, dust = 0;
  const mine = () => store.state.creatures?.find(c => c.id === store.state.team.walk[0]) || null;
  const can = () => { const c = mine(); return c && rideOf(c) ? c : null; };
  function start() {
    const c = can(), b = c && pack()?.at(c.id); if (!b?.body || B || p.climb > 0 || !free()) return false; settle(); const r = b.root, dx = r.position.x - p.x, dz = r.position.z - p.z, near = Math.hypot(dx, dz) < 4; if (!pack().ride(c.id)) return false;
    from.x = near ? dx : 0; from.z = near ? dz : 0; from.yaw = near ? wrap(r.rotation.y - p.yaw) : 0; sit.fit(b, rideOf(c)?.at ?? 0); go.on(b, p); eyeY = NaN;
    root?.classList.add('is-mount'); B = b; id = c.id; up = 0; b.stop?.(); b.mood('happy'); audio?.play?.('bounce'); return true;
  }
  function settle() { if (!end.B) return; end.B = null; end.k = 1; pack()?.ride(null); } // it is its own master again
  function stop(soft = false) {
    if (!B) return; const b = B; root?.classList.remove('is-mount'); B = null; go.off(); sit.off(); X.anim = null; X.body = null; X.face = undefined; b.walk(0); audio?.play?.('tap'); id = null;
    if (soft && Number.isFinite(seat.y) && up > 0.5) { end.B = b; end.k = 0; end.x = seat.x; end.y = seat.y + HIGH - 0.5; end.z = seat.z; const r = b.root; end.sx = r.position.x; end.sz = r.position.z; end.yaw = r.rotation.y; end.side = aside(r); } else pack()?.ride(null);
  }
  function aside(r) { // to which side it steps out from under you: where there is room
    for (const s of [1, -1]) { const x = r.position.x + Math.cos(end.yaw) * 1.15 * s, z = r.position.z - Math.sin(end.yaw) * 1.15 * s, o = go.room(x, z, r.position.y); if (o) return s; } return 0;
  }
  function after(at, dt) { // you came down: a hop beside it, and it steps aside
    end.k = Math.min(1, end.k + dt / DOWN); const k = ease(end.k), b = end.B, w = 1 - k; const x = at.x, y = at.y, z = at.z; at.x = x + (end.x - x) * w; at.z = z + (end.z - z) * w; at.y = y + Math.max(0, end.y - y) * w + Math.sin(end.k * Math.PI) * 0.14; X.x = at.x; X.y = at.y; X.z = at.z;
    if (b?.body) { b.place(end.sx + Math.cos(end.yaw) * 1.15 * end.side * k, b.root.position.y, end.sz - Math.sin(end.yaw) * 1.15 * end.side * k, end.yaw).walk(end.side ? 2 : 0); }
    if (end.k >= 1) { b?.walk(0); settle(); fx?.burst?.('puff', x, y + 0.08, z, { n: 3 }); }
  }
  return {
    get on() { return !!B; }, get id() { return id; }, get can() { return can(); }, get speed() { return B ? rideOf(mine())?.speed ?? 1 : 1; }, get back() { return B; }, get lens() { return B ? 1.2 : 1; }, go, sit,
    toggle: () => (B ? (stop(true), true) : start()), start, stop,
    pose(at, dt) { // it stands where your feet would be; you sit on it
      if (!B) { if (end.B) { if (free()) after(at, dt); else settle(); } return; } if (!free() || id !== store.state.team.walk[0] || pack()?.at(id) !== B || !B.body) return stop();
      up = Math.min(1, up + dt / UP); const k = ease(up), w = (1 - k) * (1 - k); foot.x = at.x + from.x * w; foot.y = at.y; foot.z = at.z + from.z * w; foot.yaw = at.yaw + from.yaw * w; foot.vx = at.vx; foot.vz = at.vz;
      go.move(foot, p, dt, sit.fitted); const vf = Math.hypot(at.vx, at.vz), vy = p.vy || 0, d = Math.min(dt, 0.05);
      sit.fast += (Math.min(1, vf / 11) - sit.fast) * (1 - Math.exp(-d * 6)); sit.lean += (Math.max(-0.4, Math.min(0.4, -go.turn * vf * 0.012)) - sit.lean) * (1 - Math.exp(-d * 8)); sit.head = go.head * 0.6; sit.air = go.air; sit.umb = go.glide; sit.sway = go.swing;
      sit.place(seat, d, vy, !p.ground); const x = at.x, y = at.y, z = at.z, hop = Math.sin(up * Math.PI) * 0.34 * (up < 1 ? 1 : 0); at.x = x + (seat.x - x) * k; at.z = z + (seat.z - z) * k; at.y = y + (seat.y - y) * k + hop;
      if (go.landed) { fx?.burst?.('puff', go.x, y + 0.08, go.z, { n: 3 + Math.round(go.landed * 4) }); audio?.play?.('tap', { vol: 0.3 + go.landed * 0.3 }); } if (go.kicked) fx?.burst?.('puff', go.x - Math.sin(at.yaw) * 0.5, y + 0.15, go.z - Math.cos(at.yaw) * 0.5, { n: 5 }); if (go.how === 'skid' && (dust -= dt) < 0) { dust = 0.07; fx?.burst?.('puff', go.x + Math.sin(at.yaw) * 0.5, y + 0.05, go.z + Math.cos(at.yaw) * 0.5, { n: 2 }); }
      X.x = at.x; X.y = at.y; X.z = at.z; X.yaw = go.yaw + go.sway; X.anim = 'sit'; X.face = 'happy'; X.body = sit.body;
    },
    eye(at) { if (!B) { eyeY = NaN; return; } const to = sit.fitted.y * B.tall - 0.35; eyeY = Number.isNaN(eyeY) ? 0 : eyeY + (to - eyeY) * 0.08; at.x = foot.x; at.y = foot.y + eyeY; at.z = foot.z; },
    dispose() { stop(); settle(); css.remove(); },
  };
}
