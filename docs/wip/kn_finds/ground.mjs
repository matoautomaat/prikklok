import { C, W, S, stop, AT } from '/home/user/prikklok-kin/tests/sky/resto_ground.mjs';
import { floorAt } from '/home/user/prikklok-kin/web/sky/sim.js';
// a map of the site from above: height of the highest thing (roofs) and of the floor
const row = (y) => { for (let z = -25; z <= 25; z += 2.5) { let l = String(z).padStart(6); for (let x = -46; x <= 17; x += 3) { const w = W(x, z), h = floorAt(C, w.x, w.z, y); l += (h < -20 ? '  .  ' : (h - AT.y).toFixed(1).padStart(5)); } console.log(l); } };
console.log('x from -46 per 3'); row(60);
