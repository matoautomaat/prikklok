import { makeCourse } from '/home/user/prikklok-lands/web/sky/places/castle.js';
import { createRace, newRunner, DT } from '/home/user/prikklok-lands/web/sky/sim.js';
const C = makeCourse({ level: 1 }); C.late(); const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false };
Object.assign(p, { x: -26, y: 29, z: -50 }); for (let i = 0; i < 30; i++) { W.step({ me: I }); C.tend(p); } console.log(p.x, p.y, p.z, p.ground?.look);
for (let i = 0; i < 150; i++) { const dx = -33.6 - p.x, dz = -55.4 - p.z, l = Math.hypot(dx, dz); I.x = dx / l; I.z = dz / l; I.jump = i > 18 && i < 40; W.step({ me: I }); C.tend(p); if (i % 10 == 0) console.log(i, p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1), p.ground?.look, p.dead.toFixed(2)); }
