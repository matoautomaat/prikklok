import { planner, acts, place, heart, LANES, SEA } from '/home/user/prikklok-kin/web/sky/echo/dragons.js';
import { giantWay } from '/home/user/prikklok-kin/web/sky/echo/wonders.js';
import { makeCourse } from '/home/user/prikklok-kin/web/sky/places/isles.js';
const C = makeCourse({}), plan = planner(C, giantWay(C)), t0 = Date.UTC(2026, 11, 23, 8) / 1000; let c = [0,0,0,0,0,0,0], rooms = [], last = [], tm = 0;
for (let k = 0; k < 40; k++) { const n = Math.floor(t0 / LANES.pass.every) + k, s = performance.now(), a = plan('pass', n); tm = Math.max(tm, performance.now() - s); rooms.push(a.room.toFixed(1)); last.push(a.last.toFixed(0)); }
console.log('rooms', rooms.join(' ')); console.log('last', last.join(' '), 'slowest plan ms', tm.toFixed(1));
for (let t = 0; t < 86400; t += 10) c[acts((t0 + t) * 1000, plan).reduce((n, a) => n + a.bodies.length, 0)]++;
console.log('dragons at once', c.map(v => (v / 86.4).toFixed(0) + '%').join(' '));
