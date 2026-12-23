import { world, C } from './sim.mjs'; const G=await world({}); G.V.update(1/60,G.cam,0); const N=G.nav,pl=G.V.places;
for(const k in pl){const p=pl[k],c=Math.cos(p.yaw||0),s=Math.sin(p.yaw||0);const f=(a,b)=>N.floor(p.x+a*c+b*s,p.z-a*s+b*c,p.y+1).toFixed(2);console.log(k,p.y.toFixed(2),'|',f(-1.3,0),f(1.3,0),f(0,.7),f(0,-.7),f(-1,.6),f(1,.6));}
