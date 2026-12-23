// a map of where people can walk, in letters: node map.mjs x0 z0 x1 z1
import * as plan from '/home/user/prikklok-r2/web/sky/places/resto_plan.js'; import * as yard from '/home/user/prikklok-r2/web/sky/places/resto_yard.js';
import { createWay, groundOf, GATE, BOX } from '/home/user/prikklok-r2/web/sky/echo/crowd_way.js';
const S = plan.SEATS.map(s => ({ ...s })), W = createWay({ solids: groundOf(plan, yard), seats: S, plan, box: BOX, start: GATE }), [x0, z0, x1, z1] = process.argv.slice(2).map(Number);
for (let z = z0; z <= z1; z += 0.2) { let l = ''; for (let x = x0; x <= x1; x += 0.2) l += S.some(s => Math.hypot(s.x - x, s.z - z) < 0.12) ? 'o' : W.free(x, z) ? '.' : '#'; console.log(z.toFixed(1).padStart(6), l); }
