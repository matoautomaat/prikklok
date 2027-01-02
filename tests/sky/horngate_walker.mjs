// The Horned Gate: a walker with the real rules (sim.js) who tries every metre of the ground on the west side of the mountain, on foot or with jumps.
//   reach(x, z, { jump }) -> Set of 'x,z' on whole metres where he could stand    shut(on)    C
import { makeCourse } from '../../web/sky/places/peak.js'; import { homeCourse } from './bull_home.mjs'; // in the numbers of home
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';
const world = makeCourse({ level: 1 }); world.late(); export const C = homeCourse(world);
const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false };
const step = () => { W.step({ me: I }); W.ev.length = 0; };
export const shut = on => { for (const s of [...C.horn.leaves, C.horn.wicket]) s.gone = !on; };
export const stand = (x, z) => { const y = floorAt(C, x, z, 2.2); return y !== null && y > -.3 && y < 1.7 ? y : null; };
const place = (x, y, z) => { Object.assign(p, newRunner('me')); p.x = x; p.y = y; p.z = z; p.last = { x, y, z }; I.x = I.z = 0; I.jump = false; for (let i = 0; i < 6; i++) step(); };
export function reach(x0, z0, { jump = false, box = [-86, -40, -34, 38] } = {}) {
  const seen = new Set([`${x0},${z0}`]), todo = [[x0, z0]];
  while (todo.length) {
    const [x, z] = todo.pop(), y = stand(x, z) ?? 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const n of jump ? [1, 2, 3] : [1]) {
      const X = x + dx * n, Z = z + dz * n, k = `${X},${Z}`; if (seen.has(k) || X < box[0] || X > box[1] || Z < box[2] || Z > box[3] || stand(X, Z) === null) continue;
      place(x, y + .02, z); let ok = false;
      for (let t = 0; t < (jump ? 1.6 : .6) * (n > 1 ? 1.2 : 1); t += DT) { const l = Math.hypot(X - p.x, Z - p.z); if (l < .22 && p.ground) { ok = true; break; } const m = Math.min(1, l * 3); I.x = (X - p.x) / (l || 1) * m; I.z = (Z - p.z) / (l || 1) * m; I.jump = jump && (t < .28 || t > .42 && t < .7); step(); if (p.y < y - 2.5) break; }
      if (ok) { seen.add(k); todo.push([X, Z]); }
    }
  }
  return seen;
}
export const show = s => { for (let z = -34; z <= 38; z++) { let l = String(z).padStart(4) + ' '; for (let x = -86; x <= -40; x++) l += s.has(`${x},${z}`) ? 'o' : stand(x, z) === null ? ' ' : '.'; console.log(l); } };
