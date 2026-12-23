import { world, shot, sheet } from './sim.mjs';
const G=await world({hour:.4}); G.V.update(1/60,G.cam,0); console.log(G.V.folk.map(q=>q.id+' '+q.key+' '+[q.P.x,q.P.y,q.P.z].map(v=>v.toFixed(1))+(q.bad?' BAD':'')).join('\n'));
const t0=performance.now(); G.run(10); console.log('10 s took',performance.now()-t0,'ms');
