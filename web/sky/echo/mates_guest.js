// WOLKENTUIN, playing together: the princess who walks with a friend, as his own page has it (guest.js). One at a time, that of the nearest friend; on a small
// phone, with your own beside you, only when he is close by. When he has somebody in his arms (carry.js) you see that too. She goes the way he went, floats when he glides and steps out of the picture when somebody fights. Nothing here is kept.
import { floorAt } from '../sim.js';
import { doingOf } from './mates_say.js';
import { createHold } from './carry_pose.js'; import { DOWN, UP, createTwo } from './ride_two.js';
const NEAR = 14; // metres: on a small phone, while your own princess is with you too
const LIGHT = 5; // metres from the lens: from here on a small phone draws her in the light form (P.far, read by folk_draw.js), also in his arms and on his animal; your own stays as she is
const { hypot, sin, cos, atan2, min, max, PI } = Math, wrap = a => a - PI * 2 * Math.round(a / (PI * 2)), KNOWN = /^(braid|apple|sea|soldier|frog|ice|thorn|reader|carpet|archer|orin|kael)$/, ARMS = /^carry\.(braid|apple|sea|soldier|frog|ice|thorn|reader|carpet|archer|orin|kael|tove)$/, OUT = { x: 0, y: 0, z: 0, yaw: 0 };
export const carries = P => ARMS.exec((P?.tale && P.track ? doingOf(P).what : P?.doing?.what) || '')?.[1] || ''; // the word of another page: only these names, else nobody
const whom = P => carries(P) || (KNOWN.test(P.guest || '') ? P.guest : '');
export function createMatesGuest({ C, w, seat = () => null }) {
  const two = createTwo(); let on = null; const off = () => { if (!on) return; if (on.c?.umb && !on.c.before) on.c.umb.visible = true; two.off(); on = null; if (B) { B.P.fresh = B.P.born = true; B.P.hy = undefined; s.x = B.P.x; s.z = B.P.z; } }; // she rides with him, behind him on his animal
  let B = null, key = '', coming = '', closed = false, k = 0, held = null; const hold = createHold(); const s = { x: 0, y: 0, z: 0, yaw: 0 }; const free = () => { if (!held) return; if (held.X?.body === hold.body) held.X.body = null; hold.off(); if (B) { B.P.fresh = true; B.P.born = true; B.P.hy = undefined; s.x = B.P.x; s.y = B.P.y; s.z = B.P.z; s.yaw = B.P.yaw; } held = null; }, drop = () => { off(); free(); B?.end(); B = null; key = ''; };
  const light = () => { const P = B.P, c = w.camera?.position; P.far = w.look?.tier === 'low' && !!c && hypot(c.x - P.x, c.y - P.y - 1, c.z - P.z) > (P.far ? LIGHT - .6 : LIGHT); };
  async function come(F, id) { coming = F.P.id + id; try { const f = await (await import('./tales/figure.js')).createFigure({ w, id }); if (closed || coming !== F.P.id + id) return f.end(); drop(); B = f; key = coming; k = 0; s.x = NaN; } catch { /* he walks alone, then */ } finally { coming = ''; } }
  return {
    before(F, dt) { // somebody in his arms: before he is drawn
      const id = B && F.c ? carries(F.P) : '', mine = id && key === F.P.id + id && F.d < 34 && !(F.fight && !F.fight.over) && !F.riding && !F.film; if (held && held !== F) return;
      if (mine && !held) { held = F; B.float(false); B.fade(1); hold.take(F.c, B.P); } if (!held) return;
      if (F.fight && !F.fight.over || F.riding || F.film) return free(); hold.glide += ((F.p?.glide ? 1 : 0) - hold.glide) * min(1, dt * 7);
      if (mine) hold.k = min(1, hold.k + dt / .8); else { if (hold.k >= 1) { const y = F.o.yaw || 0; OUT.x = F.x + sin(y + .5) * .85; OUT.y = F.y; OUT.z = F.z + cos(y + .5) * .85; OUT.yaw = y + PI + .5; hold.down(OUT); } hold.k = max(0, hold.k - dt / .5); if (hold.k <= 0) return free(); }
      F.X.body = hold.body; F.X.face = 'happy';
    },
    after(F, dt) {
      if (B && !held && (!on || on === F) && key === F.P.id + whom(F.P)) { const R = F.c && !F.film ? seat(F) : null; if (R && !on && F.d < 34) { on = F; B.float(false); two.take(F.c, B.P, R, F.P.mates[0].species); two.k = Math.hypot(s.x - F.x, s.z - F.z) < 6 ? 0 : 1; }
        if (on) { if (!R && !two.falls) { const y = F.o.yaw || 0, x = F.x + cos(y) * .95, z = F.z - sin(y) * .95, g = floorAt(C, x, z, F.y + .6); two.down(Object.assign(OUT, { x, z, y: g > -1e8 && Math.abs(g - F.y) < 1.5 ? g : F.y, yaw: y })); } two.k = two.falls ? max(0, two.k - dt / DOWN) : min(1, two.k + dt / UP); two.place(dt); const P = B.P; B.root.position.set(P.x, two.cradle.y - .86, P.z); B.yaw = P.yaw; k = F.c.root.visible ? 1 : 0; B.fade(k).update(dt); if (!F.c.before) F.c.umb.visible = F.c.open > .02 || two.k < .4; s.y = F.y; if (two.falls && two.k <= 0) { s.y = OUT.y; off(); } return; } }
      if (held !== F || !B) return; hold.place(dt); B.root.position.set(B.P.x, B.P.y, B.P.z); B.root.rotation.y = B.yaw = B.P.yaw; B.fade(F.c.root.visible ? 1 : 0).update(dt); },
    update(L, dt, own) {
      if (B) light();
      const F = L.find(F => whom(F.P) && !(whom(F.P) === 'ice' && w.herSnow) && F.d < 34 && F.c?.root.visible), id = F && whom(F.P), alone = w.look?.tier === 'low' && w.herOwn && F?.d > (key === F?.P.id + id ? NEAR + 4 : NEAR), now = F && !alone ? F.P.id + id : '';
      if (on && (!L.includes(on) || now !== key)) off(); if (on) return; if (held && !L.includes(held)) free(); if (now !== key && !held) { if (!now) { if (B && (k -= dt * 2) <= 0) drop(); else B?.fade(max(0, k)).update(dt); return; } if (coming !== now) come(F, id); if (!B || key !== now) return; }
      if (!B || held) return; hold.ready(B.P, 1.5); const y = F.o.yaw || 0, tx = F.x - cos(y) * 1.3 - sin(y) * .7, tz = F.z + sin(y) * 1.3 - cos(y) * .7, up = !!F.p?.glide, g = floorAt(C, s.x, s.z, max(s.y, F.y) + .7); if (!(hypot(tx - s.x, tz - s.z) < 12)) { s.x = tx; s.z = tz; s.y = F.y; k = 0; }
      const dx = tx - s.x, dz = tz - s.z, d = hypot(dx, dz), v = min(9, d * 3), m = d > .25 ? min(d, v * dt) / d : 0; s.x += dx * m; s.z += dz * m; const to = up ? F.y + .1 : g > -1e8 && Math.abs(g - F.y) < 2.5 ? g : F.y; s.y += (to - s.y) * min(1, dt * 8); s.yaw = wrap(s.yaw + wrap((d > .4 ? atan2(dx, dz) : atan2(F.x - s.x, F.z - s.z)) - s.yaw) * min(1, dt * 6));
      const c = w.camera.position, near = hypot(c.x - s.x, c.y - s.y - 1, c.z - s.z) < 1.8, busy = F.fight && !F.fight.over || own; k = max(0, min(1, k + (near || busy ? -dt * 3 : dt * 2))); B.float(up).place(s.x, s.y, s.z, s.yaw).fade(k).update(dt);
    },
    hide() { off(); free(); B?.fade(0); }, dispose() { closed = true; drop(); },
  };
}
