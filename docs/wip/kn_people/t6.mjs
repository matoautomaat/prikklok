import { world, shot, sheet, paint } from './sim.mjs';
let G=await world({hour:.1,at:[1,2.2,60]}); let V=G.V; const l=[]; const away=P=>()=>{G.me.x=P.x+30;G.me.z=P.z;G.me.y=P.y;G.eye(P.x+6,P.y+2,P.z+6,P.x,P.y+.8,P.z);};
const A=G.nav.join({tag:'deer',r:.4,h:.95}); G.nav.put(A,5,2.2,8,1); A.off=false;
const two=(id,a,d=4.6,o={})=>shot(V,id,{a,d,w:260,h:300,...o});
G.run(9,away(V.by.v09.P)); l.push(two('v10',.3)); G.run(.3,away(V.by.v09.P)); l.push(two('v10',-.9)); G.run(2,away(V.by.v07.P)); l.push(two('v08',.4));
V.by.v20.go=null;V.by.v20.was=null; G.run(3,away(V.by.v20.P)); l.push(two('v20',.9,3.6)); G.run(7,away(V.by.v20.P)); l.push(two('v20',1.5,3.6)); console.log(V.by.v20.key,V.by.v20.P.x,V.by.v20.P.z);
G.sky.phase='night';G.setNight(1);V.now('v23',['fire','E0']);G.run(1,away(V.by.v23.P)); l.push(two('v23',.5,3.2,{mid:.4}));
sheet(l,6,'k7.jpg');
