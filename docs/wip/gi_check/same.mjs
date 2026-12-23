import { readFileSync } from 'node:fs';
const O='/tmp/claude-0/s/315604982439/scratchpad/gi_check/old/web/sky/echo/rules/',N='/home/user/prikklok-giants/web/sky/echo/rules/';
const of=await import(O+'field.js'),nf=await import(N+'field.js'),{SPECIES}=await import(O+'species.js'),oc=await import(O+'core.js'),nc=await import(N+'core.js'),om=await import(O+'memory.js'),nm=await import(N+'memory.js');
let s=1;const R=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff,pick=l=>l[R()*l.length|0];let diff=0,n=600,ends={};
const ids=SPECIES.map(q=>q.id),one=(i,L)=>({id:'c'+i,species:pick(ids),stage:R()<.5?0:1,level:L+(R()*4|0),temper:pick(['calm','brave','playful']),hue:'plain'});
for(let i=0;i<n;i++){const L=3+R()*24|0,kind=i%2?'trainer':'wild',o={seed:1e6*R()|0,mine:[0,1,2].map(k=>one(k,L)),theirs:(kind==='wild'?[0]:[0,1,2]).map(k=>one('t'+k,L)),kind,skill:pick(['easy','good','master'])};
 const a=of.createField(structuredClone(o)),b=nf.createField(structuredClone(o));let k=0;while(!a.done&&k++<200){const c=R()<.6?a.advice():(a.need==='change'?a.advice():{move:pick(a.me.moves).id,style:'normal'});let ra,rb;try{ra=a.act(c)}catch(e){ra=e.message}try{rb=b.act(c)}catch(e){rb=e.message}if(JSON.stringify(ra)!==JSON.stringify(rb)){diff++;break}}
 if(JSON.stringify(a.result)!==JSON.stringify(b.result))diff++;ends[a.result?.how]=(ends[a.result?.how]||0)+1}
console.log('ordinary fights',n,'different',diff,ends);
// an old save through the new rules and back through the old ones (a roll-back): nothing may go
const db0=om.memoryDb({demo:true}),c0=oc.createCore(db0);let now=1798030000000;const run=(c,a,g={})=>c.run({staff:'u',name:'u',action:a,args:g,now:now+=4000});
await run(c0,'hello');await run(c0,'start',{species:'bambas'});const before=structuredClone(db0.dump());
const db1=nm.memoryDb({data:structuredClone(before)}),c1=nc.createCore(db1);await run(c1,'hello');await run(c1,'lair',{id:'nian'});const f=await run(c1,'fight',{giant:'nian'});await run(c1,'fightEnd',{fight:f.fight,choices:[]}).catch(e=>console.log('end',e.code));const after=db1.dump();
const P=before.players.u,Q=after.players.u;console.log('keys gone',Object.keys(P).filter(k=>!(k in Q)),'keys new',Object.keys(Q).filter(k=>!(k in P)),'changed',Object.keys(P).filter(k=>JSON.stringify(P[k])!==JSON.stringify(Q[k])),'friends',Object.keys(before.creatures).length,Object.keys(after.creatures).length);
const c2=oc.createCore(om.memoryDb({data:structuredClone(after)}));const h=await run(c2,'hello');console.log('old rules read the new save',!!h,'fight left open:',JSON.stringify(Q.fight));
