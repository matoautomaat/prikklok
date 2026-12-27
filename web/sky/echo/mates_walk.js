// WOLKENTUIN, playing together: the companions of a friend walk along with him. Much lighter than your own (pack.js): they follow the way he went, are gone
// while he fights, and sit down when he stays. Each page walks them by itself, so they are not on exactly the same spot
// for everybody.
//   const L = createWalk({ C, w, beasts: () => parts.beasts })
// Does he ride (mates_say.js: rides), then the first one carries him: the same seat as your own (ride.js), only its store and its pack are made up here.
//   L.mount(F, at, dt) -> true: he sits on it, at and F.X are the place of his figure now      F.ride: he may have an animal under him (mates_show.js counts them)
//   L.update(list, dt, own)      list: [{ F, n }] friends and how many of theirs may be seen; own: you fight yourself, then they are thin      L.hide()      L.dispose()
import { floorAt } from '../sim.js';
import { createRide } from './ride.js';
import { hides } from './seat_clear.js';

export const STEP = 0.5, KEEP = 26, LOST = 14, SIDE = [0.75, -0.8, 0.3], BEHIND = [1.7, 2.3, 3.3], THIN = 0.45; // metres between two places of his way, how many of them, metres and one is lost; beside and behind him
const wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2)), key = (P, i) => { const m = P.mates[i]; return `${P.id}|${i}|${m.species}|${m.stage}|${m.hue}`; };
export function createWalk({ C, w, beasts }) {
  const all = new Map(), used = new Set();
  function down(o) { o.seat?.dispose(); o.seat = null; }
  function leave(o) { down(o); if (o.B) { w.scene.remove(o.B.root); o.from.free(o.B); o.B = null; } }
  function come(o, m, x, y, z) { const S = beasts(); if (!S) return; if (!S.ready(m.species)) { if (!o.asked) { o.asked = true; S.load(m.species).catch(() => {}); } return; } o.from = S; o.B = S.make(m.species, m.stage, { hue: m.hue }); w.scene.add(o.B.root); o.x = x; o.y = y; o.z = z; o.k = 0; o.say = ''; o.lazy = 0; }
  const say = (o, k) => { if (o.say === k) return; o.say = k; o.B.do(k || 'idle'); };
  function where(F, i) { // the place on his way, a little beside it
    if (F.pal) return [F.pal[0] + i * 0.8, F.pal[1], F.pal[2] + i * 0.8]; // he plays a match: they wait beside it (ball/table.js, beach/volley_play.js), or they sit between you and him
    const T = F.way;
    let left = BEHIND[i], bx = F.x, by = F.y, bz = F.z, dx = Math.sin(F.o.yaw || 0), dz = Math.cos(F.o.yaw || 0); for (let j = T.length - 1; j >= 0 && left > 0; j--) { const q = T[j], l = Math.hypot(q[0] - bx, q[2] - bz); if (l < .02) continue; /* he stands on it: that says nothing about the way he came, and his animal would stand in him */ dx = (bx - q[0]) / l; dz = (bz - q[2]) / l; const u = Math.min(1, left / l); left -= l; bx += (q[0] - bx) * u; by += (q[1] - by) * u; bz += (q[2] - bz) * u; }
    if (left > 0) { bx -= dx * left; bz -= dz * left; } return [bx + dz * SIDE[i], by, bz - dx * SIDE[i]];
  }
  function step(o, F, i, dt, own) {
    const [tx, ty, tz] = where(F, i), dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz), f = F.fight; if (d > LOST || Math.abs(ty - o.y) > 9) { o.x = tx; o.y = ty; o.z = tz; o.k = 0; } // lost: it comes in again beside him, softly
    else if (o.go ? d > 0.15 : d > 0.7) { o.go = true; const v = Math.min(9, 1.2 + d * 2.6), s = Math.min(d, v * dt); o.x += dx / d * s; o.z += dz / d * s; o.v = v; o.yaw = wrap((o.yaw ?? 0) + wrap(Math.atan2(dx, dz) - (o.yaw ?? 0)) * Math.min(1, dt * 9)); o.lazy = 0; if (o.say === 'sit') say(o, ''); }
    else { o.go = false; o.v = 0; const q = F; o.yaw = wrap((o.yaw ?? 0) + wrap(Math.atan2(q.x - o.x, q.z - o.z) - (o.yaw ?? 0)) * Math.min(1, dt * 4)); o.lazy += dt; if (o.lazy > 2.5 + i) say(o, 'sit'); }
    const g = floorAt(C, o.x, o.z, Math.max(o.y, ty) + 0.7), y = g > -1e8 && Math.abs(g - ty) < 2.5 ? g : ty; o.y += (y - o.y) * Math.min(1, dt * 11);
    if (f?.over === 'win' && o.glad !== f.n) { o.glad = f.n; say(o, 'happy'); }
    const c = w.camera.position, near = Math.hypot(c.x - o.x, c.y - o.y - 0.4, c.z - o.z), to = !F.c.root.visible || F.hazed || F.clear /* he plays on the court */ || near < 1.4 || f && !f.over ? 0 : own ? THIN : w.seated ? 1 - 0.94 * hides(w.seated, c, { x: o.x, y: o.y, z: o.z, r: o.B.r || 0.4, h: o.B.h || 0.8 }) : 1; o.k += Math.max(-dt * 3, Math.min(dt * 2.2, to - o.k)); o.B.root.visible = o.k > 0.01; o.B.fade(o.k); o.B.place(o.x, o.y, o.z, o.yaw); o.B.walk(o.v); o.B.lookAt(F.x, F.y + 1.3, F.z);
  }
  function mount(F, at, dt) { // before his figure is drawn
    const o = F.P.mates?.length ? all.get(key(F.P, 0)) : null; if (!F.ride || !o?.B?.body || w.look?.isWaiting?.(o.B.root)) { if (o) down(o); return false; }
    if (!o.seat) { const c = { id: 'mate', ...F.P.mates[0] }; o.seat = createRide({ store: { state: { creatures: [c], team: { walk: [c.id] } } }, p: F.p, X: F.X, C, fx: w.fx, pack: () => ({ at: () => o.B, ride: () => true }) }); if (!o.seat.start()) { down(o); return false; } }
    o.x = at.x; o.y = at.y; o.z = at.z; o.yaw = at.yaw; o.v = 0; o.go = false; o.lazy = 0; o.say = ''; o.B.lookAt(null); o.seat.pose(at, dt); return o.seat.on;
  }
  return {
    all, mount, seat(F) { const o = F.ride && F.P.mates?.length ? all.get(key(F.P, 0)) : null; return o?.seat?.on ? o.seat : null; }, // his animal under him: mates_guest.js
    update(list, dt, own) {
      used.clear(); for (const { F, n } of list) {
        const T = F.way ||= [], l = T.at(-1), far = l ? Math.hypot(F.x - l[0], F.z - l[2]) : 1e9; if (far > LOST) T.length = 0; if (far > STEP) { T.push([F.x, F.y, F.z]); if (T.length > KEEP) T.shift(); }
        const L = F.P.mates || []; for (let i = 0; i < Math.min(n, L.length); i++) { const k = key(F.P, i); used.add(k); let o = all.get(k); if (!o) all.set(k, o = { B: null }); if (!o.B) { const [x, y, z] = where(F, i); come(o, L[i], x, y, z); if (!o.B) continue; } if (o.seat) { o.k = (own ? THIN : 1) * (F.thin ?? 1); o.B.fade(o.k); o.B.root.visible = F.c.root.visible; } else step(o, F, i, dt, own); }
      }
      for (const [k, o] of all) if (!used.has(k)) { if (o.B) leave(o); all.delete(k); }
    },
    hide() { for (const o of all.values()) if (o.B) o.B.root.visible = false; }, dispose() { for (const o of all.values()) leave(o); all.clear(); },
  };
}
