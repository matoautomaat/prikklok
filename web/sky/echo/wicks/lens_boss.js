// THE HUNDRED WICKS: a boss is taller than the place under its life bar. This lifts the look just so far that its head comes out below the bar,
// never so far that you yourself come down among the buttons. It changes only this picture and stands where the lens stood.
//   seeBoss(camera, F, you, dt)   every picture, after keepIn (lens.js)
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const TALL = { knell: 4.3, vesper: 4.7, ozmarel: 5.2, vhorrak: 5.4 }, MOST = .2, FEET = .5, v = new THREE.Vector3(), { tan, atan, atan2, abs, min, max, exp, PI } = Math;
export const barOf = (wide, high) => (wide > high ? 84 : 140) / high; // how much of the picture the bar and its name take, from the top
// up: how high a point stands over the middle of the look; half: half of what the lens sees, both in radians -> how far to lift it
export function lift(top, feet, half, bar) { const free = atan((1 - 2 * bar) * tan(half)), low = atan(FEET * tan(half)); return max(0, min(top - free, MOST, feet + low)); }
let now = 0;
export function seeBoss(camera, F, you, dt, wide = globalThis.innerWidth || 844, high = globalThis.innerHeight || 390) {
  const e = F?.enemies?.find(e => e.boss && e.hp > 0); let want = 0;
  if (e && !((e.lift || 0) < -.5)) {
    camera.updateMatrixWorld(); const half = camera.fov * PI / 360, up = p => atan2(p.y, -p.z), at = (x, y, z) => v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse.copy(camera.matrixWorld).invert());
    const t = at(e.x, (e.y || 0) + max(0, e.lift || 0) + (TALL[e.species] || 4.5), e.z), seen = t.z < -1 && abs(t.x / t.z) < tan(half) * camera.aspect * 1.1, top = up(t), f = at(you.x, you.y || 0, you.z);
    if (seen) want = lift(top, up(f), half, barOf(wide, high));
  }
  now += (want - now) * (1 - exp(-min(.1, dt) * 4.5)); if (now < .0005) { now = 0; return; } camera.rotateX(now); camera.updateMatrixWorld();
}
