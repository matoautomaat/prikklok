log(await walk('tower')); await shot('t0'); log(await press('Instap')); await ev(()=>VT.run(20,()=>__sky.resto.busy==='tower')); await run(1.5); log(await info()); await shot('t1');
const st = await ev(()=>{const g=__sky,R=g.resto.R,i=g.resto.ride.on.i,out=[];let last=0;for(let u=0;u<R.TOWER.T;u+=.5){const o=R.cabin(i,g.resto.T+u,R.place());out.push(+o.y.toFixed(0));}return out;}); log(st);
await ev(()=>VT.run(30,()=>{const g=__sky,o=g.resto.R.cabin(g.resto.ride.on.i,g.resto.T,g.resto.R.place());return o.y>14;})); await shot('t2');
await ev(()=>VT.run(30,()=>{const g=__sky,o=g.resto.R.cabin(g.resto.ride.on.i,g.resto.T,g.resto.R.place());return o.y>24.5;})); await run(1); await shot('t3'); await eyes(); await shot('t4'); log(await info()); await eyes();
await ev(()=>VT.run(30,()=>{const g=__sky,o=g.resto.R.cabin(g.resto.ride.on.i,g.resto.T,g.resto.R.place());return o.y<14;})); await shot('t5');
await run(4); log(await press('Uitstap')); await after('tower full'); await shot('t6');
log(await walk('tower')); log(await press('Instap')); await ev(()=>VT.run(20,()=>__sky.resto.busy==='tower')); await ev(()=>VT.run(30,()=>{const g=__sky,o=g.resto.R.cabin(g.resto.ride.on.i,g.resto.T,g.resto.R.place());return o.y>10;})); log(await press('Uitstap')); await after('tower early, up high');
