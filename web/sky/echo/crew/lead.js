// ECHO ISLES, the party: who walks along is seen once, beside one of the players. On the phones of the others the same figure follows that friend instead of you.
//   const L = createLead(K)      L.K  the tools of the conductor (snow/run.js), but "me" and what is asked about you are about the friend while there is one
//   L.to(F | null) -> true when it changed      L.F      L.update(dt)  before the follower: how fast the friend goes      L.has(F, id)  does the friend carry this one in the arms
import { carries } from '../mates_guest.js';
const { hypot, min } = Math;
export function createLead(K) {
  const { me } = K, v = { x: 0, z: 0 }; let F = null, ox = NaN, oz = 0;
  const you = { get x() { return F ? F.x ?? F.o.x : me.x; }, get y() { return F ? F.y ?? F.o.y : me.y; }, get z() { return F ? F.z ?? F.o.z : me.z; }, get yaw() { return F ? F.o.yaw || 0 : me.yaw; }, get vx() { return F ? v.x : me.vx; }, get vz() { return F ? v.z : me.vz; }, get ground() { return F ? !!F.o.ground : me.ground; }, get glide() { return F ? !!F.p?.glide : me.glide; } };
  const own = Object.create(K, { me: { value: you }, fight: { value: () => (F ? !!F.fight && !F.fight.over : K.fight()) }, up: { value: () => (F ? !!F.p?.glide : K.up()) }, riding: { value: () => (F ? false : K.riding()) }, seat: { value: (...a) => (F ? false : K.seat(...a)) } });
  return {
    K: own, get F() { return F; }, to(f) { if (f === F) return false; F = f; ox = NaN; v.x = v.z = 0; return true; }, has: (f, id) => !!f && f.d < 34 && carries(f.P) === id,
    update(dt) { if (!F || !(dt > 0)) return; const { x, z } = you; if (ox === ox && hypot(x - ox, z - oz) < 3) { const k = min(1, dt * 8); v.x += ((x - ox) / dt - v.x) * k; v.z += ((z - oz) / dt - v.z) * k; } else v.x = v.z = 0; ox = x; oz = z; },
  };
}
