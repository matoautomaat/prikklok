// WOLKENTUIN: you are always seen. Behind the edge of an island (you drop beside a cliff, on foot or riding) camera.js keeps its place and looks at grass; then this
// swings the lens up round you, no more than it takes, until it looks over the edge, and softly back. Who you are stays at the same spot of the picture.
//   const { see } = createSight({ C });  after cam.follow: see(camera, at, dt, free)   free: false while another view is on (a fight, indoors): back to nothing
// Only land counts: what is thinner dissolves by itself (world.js). camera.js is part of the rules of a hunt (profile_version.js), so this stands beside it.
import { floorAt } from './sim.js';
const MOST = 1.25, STEP = 0.14, HIGH = 1.1, SOON = 0.4; // rad; rad; the place on you that has to be seen; s it looks ahead in a fall
export function hidden(C, ax, ay, az, bx, by, bz) { // is there land between you (a) and the lens (b)?
  const l = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(4, Math.min(16, Math.ceil(l / 0.55)));
  for (let i = 1; i <= n; i++) { const u = i / n, x = ax + (bx - ax) * u, y = ay + (by - ay) * u, z = az + (bz - az) * u; for (const s of C.near(x, z)) if (s.kind === 'land' && !s.wall && !s.gone && s.cy - s.h < y && s.sd(x, z, s.face ? y : undefined) < 0 && s.top(x, z) > y + 0.05) return true; }
  return false;
}
export function createSight({ C }) {
  let a = 0, v = 0; const see = (camera, at, dt, free = true) => {
    const c = camera.position, tx = at.x, ty = at.y + HIGH, tz = at.z, dx = c.x - tx, dy = c.y - ty, dz = c.z - tz, flat = Math.hypot(dx, dz), r = Math.hypot(flat, dy); let want = 0;
    if (free && flat > 0.3 && r < 30) {
      const ux = dx / flat, uz = dz / flat, look = (x, y, z) => { // how much further up it has to be to see this place
        const e = Math.atan2(c.y - y, flat), top = Math.min(MOST, 1.45 - e), blocked = k => hidden(C, x, y, z, x + ux * r * Math.cos(e + k), y + r * Math.sin(e + k), z + uz * r * Math.cos(e + k)); if (!(top > 0) || !blocked(0)) return 0;
        let k = STEP; while (k < top && blocked(k)) k += STEP; return Math.min(top, k + 0.08); };
      want = look(tx, ty - 0.4, tz); if (at.vy < -1.5) { const x = tx + at.vx * SOON * 0.5, z = tz + at.vz * SOON * 0.5, g = floorAt(C, x, z, at.y), y = Math.max(g, at.y + at.vy * SOON - 13.5 * SOON * SOON); if (y < at.y - 0.5) want = Math.max(want, look(x, y + HIGH - 0.4, z)); } // a fall is quick: it begins before the edge is between you
    }
    const w = want > a ? 12 : 3.2, h = Math.min(dt, 0.05), n = 1 + w * h, det = n * n; v = (v + w * w * h * (want - a)) / det; a += v * h; if (want === 0 && a < 0.002) { a = v = 0; } if (!(a > 0) || flat < 0.3) return (see.now = 0); // a spring that cannot shoot past
    const e = Math.atan2(dy, flat), k = Math.min(a, Math.max(0, 1.5 - e)), f = r * Math.cos(e + k); c.set(tx + dx / flat * f, ty + r * Math.sin(e + k), tz + dz / flat * f); camera.rotateX(-k); camera.updateMatrixWorld?.(); return (see.now = k); // the lens and its look turn together round you
  };
  see.now = 0; return { see };
}
