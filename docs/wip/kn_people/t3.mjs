import { world, shot, sheet } from './sim.mjs';
// film strips of the gaits, from the side; feet must stand: how far a standing foot slides
const G=await world({hour:.4,at:[1,2.2,60]}); G.run(.1); const V=G.V; const l=[];
const strip=(id,v,gap,n=8)=>{const Q=V.by[id],P=Q.P; Q.go=(function*(){V.folk;let b=Q.b; G.nav.put(b,-30,1,-18,Math.PI/2); while(true){G.nav.go(b,b.x+5,-18,v);G.nav.move(b,Q.dt,G.me);P.x=b.x;P.y=b.y;P.z=b.z;P.yaw=b.yaw;P.goals();P.quick=P.calm=1;P.g[6]=Q.old?.1:.01;P.foot[0]=P.foot[1]=null;P.put('basket',null);yield;}})();Q.key=Q.plan.join(' ');Q.out=false;
 const follow=()=>{G.eye(P.x,P.y+1.2,P.z+5,P.x,P.y+.8,P.z);G.me.x=P.x+30;}; G.run(.1);Q.fast=true;G.run(1.5,follow); let slip=0,m=0,prev=null; const imgs=[];
 for(let i=0;i<n;i++){G.run(gap,()=>{follow();for(const f of P.ft){if(f.on&&f.px!==undefined&&f.pon)slip+=Math.hypot(f.x-f.px,f.z-f.pz);f.px=f.x;f.pz=f.z;f.pon=f.on;}});imgs.push(shot(V,id,{a:Math.PI/2,w:130,h:210,fov:24,mid:.8*P.size+.05,high:.3,only:[id]}));} console.log(id,v,'speed',(Q.b.v).toFixed(2),'rn',P.rn.toFixed(2),'T',P.beat.toFixed(2),'slip',slip.toFixed(3)); l.push(...imgs);};
strip('v13',1.22,.13);strip('v06',3.05,.075);strip('v09',.78,.15);strip('v03',1.15,.09);strip('v03',3.0,.065);strip('v11',2.9,.08);
sheet(l,8,'k2.jpg');
