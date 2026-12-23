import { makeCourse } from './cand/web/sky/places/isles.js'; import { floorAt, P } from './cand/web/sky/sim.js';
const C=makeCourse(); const f=x=>x.toFixed(1);
for(const q of [...C.cats,...C.treasures]){ const y=floorAt(C,q.x,q.z,q.y+0.3); const inn=[]; for(const s of C.near(q.x,q.z)){ if(s.kind==='land'||q.id===s.id) continue; if(q.x<s.x0-.05||q.x>s.x1+.05||q.z<s.z0-.05||q.z>s.z1+.05) continue; const top=s.cy,foot=top-s.h; if(foot<q.y+0.55&&top>q.y+0.12) inn.push(`${s.kind||''}/${s.look} ${f(foot)}..${f(top)} d=${f(Math.hypot(q.x-s.x,q.z-s.z))} r=${s.r||s.hx}`);} 
 const near=[]; for(const h of C.homes){const d=Math.hypot(h.x-q.x,h.z-q.z); if(d<1.5&&Math.abs(h.y-q.y)<2) near.push(h.id)}
 console.log(q.id.padEnd(12),f(q.x),f(q.y),f(q.z),'floor',f(y),Math.abs(y-q.y)>.15?'!!':'',inn.length&&q.id[0]==='k'?'IN '+inn.join(' ; '):'',near.join()); }
console.log(C.pads.map(p=>[p.id,p.look,p.area,f(p.x),f(p.y),f(p.z),p.v,p.to.map(f)].join(' ')).join('\n')); console.log(C.tea);
