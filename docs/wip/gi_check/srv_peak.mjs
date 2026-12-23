// asks the rules as the SERVER runs them (its own world, not that of the land) for the wild ones and finds of the mountain
import { makeCourse } from '/home/user/prikklok-giants/web/sky/places/peak.js'; const R='/home/user/prikklok-giants/supabase/functions/echo/rules/';
const { createCore }=await import(R+'core.js'),{ wildsAt }=await import(R+'wilds.js'),{ memoryDb }=await import('/home/user/prikklok-giants/web/sky/echo/rules/memory.js');
const C=makeCourse({level:3}),db=memoryDb(),core=createCore(db); let now=1798030000000; const go=async(a,g={})=>{now+=4000;try{return await core.run({staff:'u',name:'u',action:a,args:g,now})}catch(e){return 'REFUSED '+(e.code||e.message)}};
await go('hello'); await go('start',{species:'bambas'}); const W=wildsAt(now,C.homes); console.log('wild ones on the mountain now',W.length,W.map(w=>w.species+' '+w.level).join(', '));
const c={}; for(const w of W.slice(0,6)){const r=await go('fight',{wild:w.id});const k=typeof r==='string'?r:'ok';c[k]=(c[k]||0)+1;if(k==='ok')await go('fightEnd',{fight:r.fight,choices:[]})} console.log('fight',c);
const d={}; const r0=await go('gather',{ids:C.finds.map(f=>f.id)}); console.log('gather',JSON.stringify(r0).slice(0,500));
