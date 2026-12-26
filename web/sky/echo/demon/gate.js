// WOLKENTUIN: the demon castle, the small part that is always there. Nothing of the place is fetched before you walk towards its gate (west of the island); then way.js comes, with
// the picture. ?at=demon, knell, ozmarel, hall, vhorrak, vesper, tiles: for the tests.
import { COURTS, YARDS } from '../rules/keep_places.js';
const NEAR = -8, LOW = 40; // so far west, and not from the sky castle
export function demonGate(X) {
  const { me, C } = X; let way = null, asked = 0, gone = false, wait = 0;
  const HERE = { demon: { x: C.demon.pier.x + 5, y: C.demon.pier.y, z: C.demon.pier.z }, tiles: YARDS[5], hall: YARDS[4], ...Object.fromEntries(COURTS.map(q => [q.id, q.stand])) };
  const fetch_ = async () => { asked = 1; try { const m = await import('./way.js'); if (!gone) way = await m.createWay(X); if (gone) way?.dispose(); } catch (e) { asked = 0; wait = 8; console.warn('sky: the demon castle did not come', e); } };
  return {
    get near() { return way?.near || null; }, get way() { return way; },
    where(n) { const q = HERE[n]; return q && { x: q.x, y: q.y, z: q.z, yaw: q.yaw ?? -Math.PI / 2 }; },
    update(dt, t) { wait -= dt; if (!asked && wait <= 0 && me.x < NEAR && me.y < LOW) fetch_(); way?.update(dt, t); },
    first(at) { return at && at.x < -40 && !asked ? fetch_() : null; }, // you were out there when you left: it is part of the loading then
    dispose() { gone = true; way?.dispose(); way = null; },
  };
}
