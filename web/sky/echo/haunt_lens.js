// WOLKENTUIN: the lens in the haunted house. It stays in the room you are in (lens.js), a little above your head and as far behind you as the walls allow.
// In a fight it goes higher and looks at the middle between you and the one you fight (combat/room_lens.js); from one to the other it glides.
//   const L = createHouseLens({ C, cam, camera })     L.step(dt, k, me)   after cam.follow, k: 0..1 how far you are indoors, me: where you are drawn
// No three.js: the vectors come from the camera itself.
import { turn } from '../camera.js';
import { lensAt } from '../lens.js';
import { STAIRS } from '../places/haunt.js';
import { ROOMY, aim } from '../combat/room_lens.js';

const { sin, cos, tan, atan, atan2, abs, min, max, hypot, sqrt, exp } = Math, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), lerp = (a, b, k) => a + (b - a) * k, calm = (a, b, dt, k) => a + (b - a) * (1 - exp(-k * dt));
function stairAt(x, z, y) { for (const { a, b, w: hw } of STAIRS) { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, k = ((x - a[0]) * dx + (z - a[1]) * dz) / l2, off = abs((x - a[0]) * dz - (z - a[1]) * dx) / sqrt(l2); if (k < 0 || k > 1 || off > hw + 0.1) continue; const h = lerp(a[2], b[2], k); if (h > y && h < y + 3) return h; } return -99; }

export function createHouseLens({ C, cam, camera }) {
  const O = {}, sp = { back: 3, rise: 0.6 }, walls = [], N = camera.position.clone(), P0 = N.clone(), V = N.clone(), forward = N.clone(), to = {}; let age = 9, war = 0, ay = 0, ap = 0;
  function near(x, z, dt) { if ((age += dt) > 0.25 || hypot(x - (walls.x || 0), z - (walls.z || 0)) > 1) { age = 0; walls.length = 0; walls.x = x; walls.z = z; for (const s of C.solids) if ((s.wall || s.lens) && abs(s.cx - x) < (s.r || s.hx) + 5 && abs(s.cz - z) < (s.r || s.hz) + 5) walls.push(s); } return walls; }
  // Nobody falls out at the side while the look follows softly: you never, and the one you fight only as long as the lens still has to turn to it
  function hold(me, foe, dt) {
    const half = atan(tan(camera.fov * Math.PI / 360) * camera.aspect), side = q => turn(atan2(q.x - camera.position.x, q.z - camera.position.z) - ay), over = (a, m) => a > m ? a - m : a < -m ? a + m : 0;
    if (foe) { const v = over(side(foe), half * 0.82); ay += clamp(v, -5 * dt, 5 * dt); } ay = turn(ay + over(side(me), half * 0.88));
  }
  function step(dt, k, me = null) {
    const n = cam.now, tall = camera.aspect < 0.85, hx = n.x, hz = n.z, hy = n.y + 1.32, yaw = n.yaw, e = clamp(n.pitch, 0.02, 0.9), D = cam.view?.dist ?? (tall ? 3.1 : 2.9);
    const foes = me && cam.view?.inn; war = clamp(war + (foes?.length ? dt : -dt) / 0.5, 0, 1); const f = war * war * (3 - 2 * war);
    lensAt(near(hx, hz, dt), hx, hy, hz, yaw, lerp(clamp(sin(e) * D, 0.2, 1.7), ROOMY.rise, f), lerp(cos(e) * D, D, f), O); sp.back = O.back < sp.back ? max(O.back, calm(sp.back, O.back, dt, 22)) : calm(sp.back, O.back, dt, 3.5); if (sp.back > O.hard) sp.back = O.hard; sp.rise = min(O.cap, calm(sp.rise, O.rise, dt, 9));
    N.set(hx - sin(yaw) * sp.back, hy + sp.rise, hz - cos(yaw) * sp.back); const more = max(0, stairAt(N.x, N.z, n.y) + 0.6 - N.y); N.y += more; /* going down: the stairs behind you are higher than you are */ P0.copy(camera.position); camera.position.lerpVectors(P0, N, k); const up = min(0, n.pitch - 0.02);
    if (f > 0) { // both of you in the picture; you yourself always, however quickly you run
      if (foes?.length) aim(camera.position, me, foes, camera.fov, camera.aspect, to); else { to.yaw = ay; to.pitch = ap; } const s = war < 0.1 ? 1 : 1 - exp(-ROOMY.soft * dt); ay += turn(to.yaw - ay) * s; ap += (to.pitch - ap) * s; hold(me, foes?.[0], dt);
    }
    V.set(hx + sin(yaw) * 3, hy - sp.rise * 0.72 - more * 0.9 + 0.12 - tan(up) * 5, hz + cos(yaw) * 3); if (k < 1) { camera.getWorldDirection(forward); forward.multiplyScalar(5).add(P0); V.lerpVectors(forward, V, k); } if (f > 0) { const g = forward.copy(V).sub(camera.position), a = atan2(g.x, g.z), b = atan2(g.y, hypot(g.x, g.z)), y = a + turn(ay - a) * f, p = lerp(b, ap, f); V.set(camera.position.x + sin(y) * cos(p) * 4, camera.position.y + sin(p) * 4, camera.position.z + cos(y) * cos(p) * 4); } camera.lookAt(V);
  }
  return { step };
}
