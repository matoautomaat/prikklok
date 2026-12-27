// VESPER: high up on his court you do not fall out of the fight. Walls end a metre and a half under its edge: for your feet a low step (rt_brink.js), and
// behind it thirty metres of air. While he fights, the edge holds you: walking, running, sliding, in a jump, pushed. Along it you keep moving.
// Only who has been on the court is held, and only until the fight is decided. Every phone holds its own player, so a friend beside you is held too.
// It runs in the page and in the service (profile_path.js): only the place, no chance and no clock.
import { COURTS } from '../echo/rules/keep_places.js';
const HELD = ['vesper'], NONE = () => false;
export const RIM = { low: 1 }; // m under the floor: who is that far down is not on it

// -> hold(p): puts p back on the edge; true when it had to
export function rim(C, enemies) {
  const q = C.demon && COURTS.find(o => HELD.includes(o.id) && enemies.some(e => e.boss === o.id)); if (!q) return NONE;
  const x0 = q.x - q.half, x1 = q.x + q.half, z0 = q.z - q.half, z1 = q.z + q.half; let on = false;
  return p => {
    if (p.y < q.y - RIM.low) return on = false;
    const x = p.x < x0 ? x0 : p.x > x1 ? x1 : p.x, z = p.z < z0 ? z0 : p.z > z1 ? z1 : p.z;
    if (x === p.x && z === p.z) { on = true; return false; }
    if (!on) return false; // you come from outside: walk in
    if (x !== p.x) { if ((p.vx > 0) === (p.x > x)) p.vx = 0; p.x = x; }
    if (z !== p.z) { if ((p.vz > 0) === (p.z > z)) p.vz = 0; p.z = z; }
    return true;
  };
}
