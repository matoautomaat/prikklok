// WOLKENTUIN, playing together: the princess who walks with a friend, as his own page has it (guest.js). One at a time, that of the nearest friend; on a small
// phone not beside your own. She goes the way he went, floats when he glides and steps out of the picture when somebody fights. Nothing here is kept.
import { floorAt } from '../sim.js';
const { hypot, sin, cos, atan2, min, max, PI } = Math, wrap = a => a - PI * 2 * Math.round(a / (PI * 2)), KNOWN = /^(braid|apple|sea|soldier|frog|ice|thorn|reader|carpet|archer|orin|kael)$/;
export function createMatesGuest({ C, w }) {
  let B = null, key = '', coming = '', closed = false, k = 0; const s = { x: 0, y: 0, z: 0, yaw: 0 }; const drop = () => { B?.end(); B = null; key = ''; };
  async function come(F, id) { coming = F.P.id + id; try { const f = await (await import('./tales/figure.js')).createFigure({ w, id }); if (closed || coming !== F.P.id + id) return f.end(); drop(); B = f; key = coming; k = 0; s.x = NaN; } catch { /* he walks alone, then */ } finally { coming = ''; } }
  return {
    update(L, dt, own) {
      const F = L.find(F => KNOWN.test(F.P.guest || '') && !(F.P.guest === 'ice' && w.herSnow) && F.d < 34 && F.c?.root.visible), alone = w.look?.tier === 'low' && w.herOwn, id = F?.P.guest, now = F && !alone ? F.P.id + id : '';
      if (now !== key) { if (!now) { if (B && (k -= dt * 2) <= 0) drop(); else B?.fade(max(0, k)).update(dt); return; } if (coming !== now) come(F, id); if (!B || key !== now) return; }
      if (!B) return; const y = F.o.yaw || 0, tx = F.x - cos(y) * 1.3 - sin(y) * .7, tz = F.z + sin(y) * 1.3 - cos(y) * .7, up = !!F.p?.glide, g = floorAt(C, s.x, s.z, max(s.y, F.y) + .7); if (!(hypot(tx - s.x, tz - s.z) < 12)) { s.x = tx; s.z = tz; s.y = F.y; k = 0; }
      const dx = tx - s.x, dz = tz - s.z, d = hypot(dx, dz), v = min(9, d * 3), m = d > .25 ? min(d, v * dt) / d : 0; s.x += dx * m; s.z += dz * m; const to = up ? F.y + .1 : g > -1e8 && Math.abs(g - F.y) < 2.5 ? g : F.y; s.y += (to - s.y) * min(1, dt * 8); s.yaw = wrap(s.yaw + wrap((d > .4 ? atan2(dx, dz) : atan2(F.x - s.x, F.z - s.z)) - s.yaw) * min(1, dt * 6));
      const c = w.camera.position, near = hypot(c.x - s.x, c.y - s.y - 1, c.z - s.z) < 1.8, busy = F.fight && !F.fight.over || own; k = max(0, min(1, k + (near || busy ? -dt * 3 : dt * 2))); B.float(up).place(s.x, s.y, s.z, s.yaw).fade(k).update(dt);
    },
    hide() { B?.fade(0); }, dispose() { closed = true; drop(); },
  };
}
