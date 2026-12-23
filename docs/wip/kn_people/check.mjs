import { makeCourse } from '/home/user/prikklok-kin/web/sky/places/isles.js';
import { createNav } from '/home/user/prikklok-kin/web/sky/echo/nav.js';
import { PLACES, VIEWS, ROUND, createRoads } from '/home/user/prikklok-kin/web/sky/echo/village_who.js';
const C=makeCourse({level:2}),N=createNav(C); const ok=(x,z,r=.3)=>{const y=N.floor(x,z,12);return y>-1e8&&N.free(x,y,z,r)?y.toFixed(2):'BAD '+y.toFixed(2)};
for(const k in PLACES){const p=PLACES[k];console.log(k,p.x,p.z,ok(p.x,p.z,p.r?.5:.35), p.r?[0,1,2,3,4,5,6,7].map(i=>ok(p.x+Math.sin(i*.785)*p.r,p.z+Math.cos(i*.785)*p.r)).join(' '):'');}
VIEWS.forEach(v=>console.log('view',v[0],v[1],ok(v[0],v[1])));ROUND.forEach(v=>console.log('round',v[0],v[1],ok(v[0],v[1])));
const R=createRoads(C);console.log(R.nodes.length,'nodes');
const mark=['camp>falls'];let bad=0;for(const v of VIEWS)for(const w of VIEWS){const l=R.route(v[0],v[1],w[0],w[1]);let p=[v[0],0,v[1]],L=0;for(const q of l){L+=Math.hypot(q[0]-p[0],q[2]-p[2]);p=q;}if(L>3*Math.hypot(v[0]-w[0],v[1]-w[1])+60||(l.length<2&&L>12))console.log('far',v,w,L.toFixed(0),bad++);}
console.log(R.route(0,20,-66,9).map(p=>p.map(n=>n==null?null:+n.toFixed(1)).join(',')).join(' | '));
