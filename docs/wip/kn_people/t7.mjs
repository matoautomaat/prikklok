import { world, shot, sheet, paint } from './sim.mjs';
let G=await world({hour:.4,at:[1,2.2,60]}); let V=G.V; const l=[]; G.run(.5);
// waving back: walker, sitter, child
for(const [id,a] of [['v22',.3],['v08',.2],['v04',.3]]){const Q=V.by[id],P=Q.P;const stand=()=>{G.me.x=P.x+Math.sin(P.yaw)*2.6;G.me.z=P.z+Math.cos(P.yaw)*2.6;G.me.y=P.y;G.eye(P.x+Math.sin(P.yaw)*6,P.y+2,P.z+Math.cos(P.yaw)*6,P.x,P.y+.8,P.z);};stand();const mx=G.me.x,mz=G.me.z,my=G.me.y;const fix=()=>{G.me.x=mx;G.me.z=mz;G.me.y=my;};
 G.run(.5,fix);for(let i=0;i<6;i++){G.run(.3,fix);l.push(shot(V,id,{a,d:4,w:220,h:260}));}G.me.x=1;G.me.z=70;G.run(1);}
// a run in a bend: child, from the front
const Q=V.by.v03,P=Q.P;Q.hold=true;Q.go=(function*(){let b=Q.b;G.nav.put(b,-30,1,-18,0);let a=0;while(true){a+=Q.dt*1.5;G.nav.go(b,-30+Math.sin(a+.9)*2.2,-18+Math.cos(a+.9)*2.2,2.8);G.nav.move(b,Q.dt,G.me);P.x=b.x;P.y=b.y;P.z=b.z;P.yaw=b.yaw;P.goals();P.quick=P.calm=1;P.foot[0]=P.foot[1]=null;P.g[25]=0;yield;}})();
G.run(3,()=>{G.eye(-30,P.y+3,-10,-30,P.y,-18);});for(let i=0;i<6;i++){G.run(.09,()=>{G.eye(-30,P.y+3,-10,-30,P.y,-18);});l.push(shot(V,'v03',{a:0,d:3.6,w:220,h:260,only:['v03']}));}
sheet(l,6,'k8.jpg');
