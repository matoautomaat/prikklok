import { makeCourse } from '/home/user/prikklok-kin/web/sky/places/isles.js';
import { createNav } from '/home/user/prikklok-kin/web/sky/echo/nav.js';
import { createRoads } from '/home/user/prikklok-kin/web/sky/echo/village_who.js';
const C = makeCourse({ level: 2 }), r = createRoads(C), nav=createNav(C);
for (const t of C.trails) console.log(t.key||t.id||'', t.w||'', t.pts.map(p=>p.map(v=>+v.toFixed(1)).join(',')).join(' | '));
console.log(Object.keys(C)); console.log(C.areas.map(a=>[a.key,a.x,a.z,a.r].join(' ')));
console.log(JSON.stringify(C.resto||C.garden||null)?.slice(0,3000));
