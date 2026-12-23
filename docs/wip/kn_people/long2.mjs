import { world, C } from './sim.mjs';
let cu=process.cpuUsage(); const G=await world({hour:.1,at:[1,2.2,13]}); const V=G.V, me=G.me; const log=[]; let maxd=0; const last=new Map(), still=new Map(); let vanish=0, t=0, worst=0, sum=0, nf=0; const phases=[['morning',.1],['noon',.4],['dusk',.65],['night',.85],['morning',.1],['noon',.4]];
const route=[[1,13],[8,8],[0,-20],[0,-50],[-40,-50],[-60,-10],[-66,16],[-30,8],[1,13],[30,-5],[50,20],[60,30],[60,5],[60,-20],[33,-47],[1,13]]; let leg=0;
for(const [ph,h] of phases){G.sky.phase=ph;G.sky.hour=h;G.setNight(ph==='night'?1:ph==='dusk'?.4:0);G.sky.weather=ph==='dusk'&&t>200?'rain':'clear';
 for(let i=0;i<30*110;i++){const q=route[leg%route.length],dx=q[0]-me.x,dz=q[1]-me.z,d=Math.hypot(dx,dz);if(d<1)leg++;else{const v=3.4;me.vx=dx/d*v;me.vz=dz/d*v;me.x+=me.vx/30;me.z+=me.vz/30;me.y=G.nav.floor(me.x,me.z,me.y+1.5);if(me.y<-50)me.y=0;me.yaw=Math.atan2(dx,dz);}G.p.x=me.x;G.p.z=me.z;G.p.y=me.y;
  G.eye(me.x-Math.sin(me.yaw)*5,me.y+2.4,me.z-Math.cos(me.yaw)*5,me.x,me.y+1.2,me.z);const a=performance.now();G.run(1/30-1e-6,null,1/30);const ms=performance.now()-a;worst=Math.max(worst,nf>60?ms:0);if(nf>60&&ms>8)console.log("SLOW",ms.toFixed(1),"cpu",((process.cpuUsage(cu).user)/1000).toFixed(1),t.toFixed(1),ph);cu=process.cpuUsage();sum+=ms;nf++;t+=1/30;
  for(const Q of V.folk){const P=Q.P,l=last.get(Q.id);if(![P.x,P.y,P.z,P.yaw].every(Number.isFinite)){console.log('NaN',Q.id,Q.key,t);process.exit(1);}if(l){const j=Math.hypot(P.x-l[0],P.y-l[1],P.z-l[2]);if(j>.7&&(P.seen||l[3])&&P.d<100){vanish++;if(vanish<12)console.log('JUMP',Q.id,l[4],'->',Q.key,'d',P.d.toFixed(0),'j',j.toFixed(1),'t',t.toFixed(0));}}last.set(Q.id,[P.x,P.y,P.z,P.seen,Q.key]);
   if(Q.b.going&&Q.b.v<.05){const s=(still.get(Q.id)||0)+1/30;still.set(Q.id,s);if(s>6&&s<6.04)console.log('STUCK',Q.id,Q.key,P.x.toFixed(1),P.z.toFixed(1),'t',t.toFixed(0));}else still.set(Q.id,0);}
 }
 console.log(ph,G.sky.weather,V.folk.map(q=>q.id+':'+q.key+(q.out?'(out)':'')+(q.bad?'BAD':'')).join(' '));}
console.log('ms mean',(sum/nf).toFixed(2),'worst',worst.toFixed(1),'jumps',vanish);
