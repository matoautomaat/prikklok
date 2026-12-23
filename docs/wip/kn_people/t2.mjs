import { world, shot, sheet } from './sim.mjs';
const G=await world({hour:.4,at:[1,2.2,60]}); G.run(4); const V=G.V; const see=(id,o)=>{const P=V.by[id].P; G.me.x=P.x+30;G.me.z=P.z;G.me.y=P.y; G.eye(P.x+Math.sin(P.yaw)*5,P.y+1.6,P.z+Math.cos(P.yaw)*5,P.x,P.y+.8,P.z); G.run(1.2); return shot(V,id,o);};
const l=[]; for(const id of ['v09','v07','v11','v12','v13','v14','v15','v17','v20','v21','v22','v04','v05','v23','v01','v06']) l.push(see(id,{a:.7}));
sheet(l,8,'k1.jpg'); console.log(V.folk.filter(q=>q.bad).map(q=>q.id));
