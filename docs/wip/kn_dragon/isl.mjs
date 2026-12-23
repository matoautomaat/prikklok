import { makeCourse } from '/home/user/prikklok-kin/web/sky/places/isles.js';
import { giantWay } from '/home/user/prikklok-kin/web/sky/echo/wonders.js';
const C = makeCourse({});
console.log(Object.keys(C).join(' '));
console.log(C.areas.map(a => [a.key, a.mood, a.x|0, a.y|0, a.z|0, a.r|0].join(',')).join('\n'), C.start);
const L = C.solids.filter(s => s.kind === 'land'); let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y1=-1e9,y0=1e9; for (const s of C.solids){ x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);z0=Math.min(z0,s.z);z1=Math.max(z1,s.z);y1=Math.max(y1,s.y);y0=Math.min(y0,s.y)}
console.log(x0,x1,z0,z1,y0,y1, C.solids.length, L.length);
console.log(L.map(s=>[s.area,s.x|0,s.y|0,s.z|0,s.hx|0,s.hz|0,s.h].join(',')).join(' | '));
const W=giantWay(C),o={}; for(let t=0;t<1440;t+=120){W.at(t,o);console.log(t,o.x|0,o.y|0,o.z|0)}
