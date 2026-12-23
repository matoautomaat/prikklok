import { world } from './sim.mjs';
const G=await world({hour:+process.argv[2]||.4,at:[1,2.2,13]}); const V=G.V; V.update(1/60,G.cam,0);
console.log(V.folk.filter(q=>/eat|with/.test(q.key)).map(q=>q.id+' '+q.key+' '+[q.P.x,q.P.z].map(v=>v.toFixed(0))).join(' | '));
const ev=[],was={}; let t=0,on=0,n=0; const near=new Map();
G.eye(60,8,60,2,1,90); // looks from afar
for(let i=0;i<30*480;i++){V.update(1/30,G.cam,G.sky.hour>.78?1:0);t+=1/30;for(const q of V.folk){const s=(q.gone?'gone ':'')+(q.in?'in ':'')+(q.box?'box ':'')+(q.plan?.[0]||'');if(was[q.id]!==s){if(/eat|with/.test(q.key))ev.push(t.toFixed(0)+' '+q.id+' '+s+' @'+[q.P.x+4.5,q.P.z-90].map(v=>v.toFixed(1)));was[q.id]=s;}
 if(q.b.going&&q.b.v<.05){const u=(near.get(q.id)||0)+1/30;near.set(q.id,u);if(u>5&&u<5.03)console.log('STUCK',q.id,q.key,(q.P.x+4.5).toFixed(1),(q.P.z-90).toFixed(1),t.toFixed(0));}else near.set(q.id,0);}
 if(i%300==0){on+=V.folk.filter(q=>/eat|with/.test(q.key)&&q.b.v>.3).length;n++;}}
console.log(ev.join('\n')); console.log('walking at once',(on/n).toFixed(1),'bad',V.folk.filter(q=>q.bad).map(q=>q.id));
