import { world, shot, sheet, paint } from './sim.mjs';
let G=await world({hour:.4,at:[1,2.2,60]}); let V=G.V; const l=[]; const away=P=>()=>{G.me.x=P.x+30;G.me.z=P.z;G.me.y=P.y;G.eye(P.x+6,P.y+2,P.z+6,P.x,P.y+.8,P.z);};
G.run(3,away(V.by.v01.P)); const F=V.places.tag; for(let i=0;i<6;i++){G.run(1.3,away(V.by.v01.P)); l.push(paint(V,{eye:[F.x+9,4.2,F.z+9],to:[F.x,.6,F.z],w:260,h:260,fov:42,ground:0}));} console.log('tag it',V.TAG.it?.id,V.TAG.n,['v01','v02','v03'].map(k=>V.by[k].b.v.toFixed(1)));
// sitting down: rise and sit, seen from the side
const Q=V.by.v08,P=Q.P; Q.out=true; for(let i=0;i<6;i++){Q.hold=true;G.run(i?.28:.12,away(P));l.push(shot(V,'v08',{a:-1.1,d:4.4,w:260,h:260,only:['v08']}));}
Q.hold=false;Q.go=null;Q.key='';let t=0;while(!Q.seat&&t<20){G.run(.1,away(P));t+=.1;}for(let i=0;i<6;i++){l.push(shot(V,'v08',{a:-1.1,d:4.4,w:260,h:260,only:['v08']}));G.run(.24,away(P));}
G=await world({hour:.1,at:[1,2.2,60]});V=G.V;G.run(1,away(V.by.v17.P));for(let i=0;i<6;i++){G.run(3.2,away(V.by.v17.P));l.push(shot(V,'v17',{a:.35,d:5,w:260,h:260,dx:.5}));}
sheet(l,6,'k6.jpg');
