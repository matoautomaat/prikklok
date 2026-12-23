import { world, shot, sheet } from './sim.mjs';
const [,, out='k3.jpg', hour='.4', weather='clear', ...jobs]=process.argv; // job: id:sec:a:d:mid:high[:do,args]
const G=await world({hour:+hour,weather,at:[1,2.2,60]}); G.look.U.rain.value=/rain|storm/.test(weather)?1:0; G.run(.2); const V=G.V,l=[];
for(const j of jobs){const [id,sec='1',a='.7',d='4.2',mid='.75',high='1',act]=j.split(':');if(act)V.now(id,act.split(','));const P=V.by[id].P;const f=()=>{G.me.x=P.x+30;G.me.z=P.z;G.me.y=P.y;G.eye(P.x+Math.sin(P.yaw)*6,P.y+1.6,P.z+Math.cos(P.yaw)*6,P.x,P.y+.8,P.z);};G.run(+sec,f);l.push(shot(V,id,{a:+a,d:+d,mid:+mid,high:+high,w:260,h:300}));console.log(id,V.by[id].key,P.x.toFixed(1),P.z.toFixed(1),V.by[id].P.own.filter(e=>e.at).map(e=>e.name).join());}
sheet(l,Math.min(6,l.length),out);console.log(V.folk.filter(q=>q.bad).map(q=>q.id));
