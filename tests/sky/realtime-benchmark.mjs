// Fixed-step benchmark. Run with node --expose-gc tests/sky/realtime-benchmark.mjs
// Wall clock covers simulation/CPU, with rendering disabled. A rational clock feeds
// the same button events at 30, 60 and 120 virtual displays per second.
import { createCombat } from '../../web/sky/combat/rules.js';
import { newRunner, createRace } from '../../web/sky/sim.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { combatGround } from '../../web/sky/combat/profile_ground.js';
import { heroOf,statsOf } from '../../web/sky/echo/rules/hero.js';
import { cpus } from 'node:os';
import assert from 'node:assert/strict';
const C=makeCourse(); C.late?.(); const ground=combatGround(C);
const p=newRunner('me'); const W=createRace({course:C, runners:[p], countdown:0});
const spawn={x:54,z:-13.6,y:ground.floor(54,-13.6,2.4),yaw:Math.PI};
const e={id:'raijin',species:'inkra',boss:'raijin',x:54,z:-20,y:ground.floor(54,-20,2.4),level:12};
const h=heroOf({});h.skills=[1,6,7,19];
const setup={...ground,seed:321,stats:statsOf(h),player:p,enemies:[e],companions:[{species:'porsela'}]};
const edges=new Map([[130,{dodge:true}],[156,{attack:true}],[174,{attack:true}],[194,{attack:true}],[222,{skill:1}],[298,{skill:19}]]);
function round(hz,costs) {
  Object.assign(p,newRunner('me'),spawn);
  const F=createCombat(setup);
  assert.equal(F.hero.hp,F.hero.max); assert.ok(!F.warnings.length&&!F.fields.length);
  const marks={};
  let lock=false,hover=false,motion=false,acc=0,input=null;
  for(let f=0;!F.result&&f<60*hz;f++){
    const wall=f*60/hz;
    if(edges.has(wall)) input=edges.get(wall);
    acc+=60;
    while(acc>=hz&&!F.result){
      acc-=hz;
      const t=F.frame,a=F.hero,e=F.primary;
      const d=Math.hypot(p.x-e.x,p.z-e.z),dir=Math.atan2(e.x-p.x,e.z-p.z);
      const moving=!a.dodge&&d>2.1&&t<222;
      const stick={x:moving?Math.sin(dir):0,z:moving?Math.cos(dir):0,runScale:a.speed};
      const next={...input,held:t>=222&&t<290?1:0,move:Math.PI/2};
      input=null;
      const start=performance.now();
      W.step({me:stick});
      F.step(next);
      costs.push(performance.now()-start);
      if(!lock&&F.warnings[0]?.locked){marks.lock=F.frame;lock=true;}
      if(a.hover&&!hover){hover=true;marks.takeoff=F.frame;}
      if(hover&&!a.hover&&p.ground&&!marks.landing) marks.landing=F.frame;
      if(a.action?.kind==='swing'&&!motion){marks.swing_start=F.frame; motion=true;}
      for(const ev of F.events){
        if(ev.type==='warn'&&ev.shape.move==='beam'&&!marks.warn) marks.warn=F.frame;
        if(ev.type==='impact'&&ev.shape?.move==='beam'&&!marks.beam) marks.beam=F.frame;
        if(['dodge','perfect','death'].includes(ev.type)) marks[ev.type]=F.frame;
        if(ev.type==='hit'&&ev.combo) marks['hit'+ev.combo]=F.frame;
        if(ev.type==='arc'&&!marks.lightning) marks.lightning=F.frame;
        if(ev.type==='reaction'&&ev.name==='surge'&&!marks.surge) marks.surge=F.frame;
      }
    }
  }
  assert.equal(F.result,'lose');
  assert.equal(p.dead,0);
  assert.ok(!F.fields.length&&!F.warnings.length);
  return marks;
}
const rounds=10, report={
  cpu:cpus()[0].model, vCPUs:cpus().length,node:process.version,
  scene:'Isles · Raijin and a level 1 runner with Porsela. Existing race.step and combat.step, no rendering or network.',
  controls:'After tick 130 sidestep; 156,174,194 attack; 222 hold lightning; 298 levitate. Stop attacking, take defeat, restore runner at checkpoint, repeat.',
  warmup:3,rounds, schedules:[]};
let ref=round(60,[]);
for(let i=1;i<report.warmup;i++) assert.deepEqual(round(60,[]),ref);
for(const hz of [30,60,120]){
  global.gc?.();const before=process.memoryUsage().heapUsed;
  const samples=[]; const cpu=process.cpuUsage();
  for(let i=0;i<rounds;i++) assert.deepEqual(round(hz,samples),ref);
  const used=process.cpuUsage(cpu);
  samples.sort((a,b)=>a-b);
  const ms={};
  for(const p of [50,95,99,100]) ms['p'+p]=+samples[Math.ceil(samples.length*p/100)-1].toFixed(5);
  ms.mean=+(samples.reduce((a,b)=>a+b)/samples.length).toFixed(5);
  report.schedules.push({hz,ticks:samples.length,ms_per_simulation_step:ms,process_cpu_ms_per_session:+((used.user+used.system)/1000/rounds).toFixed(3)});
  samples.length=0;global.gc?.();
  Object.assign(report.schedules.at(-1),{heap_before_MiB:+(before/1048576).toFixed(2),heap_after_MiB:+(process.memoryUsage().heapUsed/1048576).toFixed(2)});
}
report.common_ticks=ref;
console.log(JSON.stringify(report,null,2));
