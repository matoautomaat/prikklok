import * as m from '/home/user/prikklok-giants/web/sky/places/peak.js';
const C=m.makeCourse({}), f=v=>v.map(q=>+q.toFixed(1)).join();
console.log(Object.keys(C).filter(k=>C[k]?.rests||k=='peak').join()); const Q=Object.values(C).find(v=>v?.rests); for(const r of Q.rests){console.log(r.key,f([r.x,r.y,r.z]),C.inside(r.x,r.y+.3,r.z)||'outside', C.guards.map(g=>g.id+Math.hypot(g.x-r.x,g.y-r.y,g.z-r.z).toFixed(0)).join(' '))}
