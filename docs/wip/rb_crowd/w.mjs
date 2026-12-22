const P='/home/user/prikklok/web/sky/'; const plan=await import(P+'places/resto_plan.js'), yard=await import(P+'places/resto_yard.js'), {createWay,groundOf,GATE}=await import(P+'echo/crowd_way.js');
const solids=groundOf(plan,yard),W=createWay({solids,seats:plan.SEATS,plan,box:[-34,-9,15,21],start:GATE});
const K=W.near(-9.45,plan.DOORS.service[1]+.45),s=plan.SEATS.find(q=>q.id==='f4.2'),at=W.near(s.x-Math.sin(s.yaw)*.66,s.z-Math.cos(s.yaw)*.66,2.2);
console.log(plan.TABLES.filter(t=>/^f/.test(t[0])).map(t=>t.join(' ')),s,at,W.way(...K,...at).map(v=>+v.toFixed(1)).join(' '));
for(let z=-6;z<9;z+=.4){let l='';for(let x=-13;x<.4;x+=.2){const q=plan.SEATS.some(s=>Math.hypot(s.x-x,s.z-z)<.2);l+=q?'s':W.free(x,z)?'.':'#';}console.log(l,z.toFixed(1));}
