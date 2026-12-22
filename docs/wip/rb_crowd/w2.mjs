const P='/home/user/prikklok/web/sky/'; const plan=await import(P+'places/resto_plan.js'), yard=await import(P+'places/resto_yard.js'), {createWay,groundOf,GATE}=await import(P+'echo/crowd_way.js');
let inn,garden; try{inn={solids:(await import(P+'echo/resto_in.js')).SOLIDS};}catch(e){console.log('inn',e.message);} try{const g=await import(P+'echo/resto_garden.js');garden={solids:g.SOLIDS,seats:g.SEATS};}catch(e){console.log('garden',e.message);}
const S=[...plan.SEATS,...(garden?.seats||[])].map(s=>({...s})),W=createWay({solids:groundOf(plan,yard,inn,garden),seats:S,plan,box:[-34,-9,15,21],start:GATE}); const o={};
for(const s of S){const b=W.beside(s),d=W.stand(s);(o[s.table||'sofa']??=[]).push(Math.hypot(b[0]-s.x,b[1]-s.z).toFixed(1)+(W.way(...GATE,...b)?'':'!')+'/'+Math.hypot(d[0]-s.x,d[1]-s.z).toFixed(1));}
for(const k in o)console.log(k,o[k].join('  ')); console.log('WALL_W',plan.WALL_W,'service',plan.DOORS.service,'bar.h',plan.BAR.h);
