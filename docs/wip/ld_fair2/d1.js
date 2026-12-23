await open('lang=nl&place=fair&film=0&tier=medium&weather=clear&hour=0.9'); await ev(F2S);
const put=(x,z,yaw)=>ev(async([x,z,yaw])=>{const y=__sky.C.solids[0].top(x,z);__sky.set(x,y+.05,z,yaw);await VT.run(1);__sky.cam.yaw=yaw;await VT.run(.3);},[x,z,yaw]);
await put(0,30,Math.PI); await shot('d0'); await put(3,4,Math.PI); await shot('d1'); await put(-14,-2,-1.2); await shot('d2');
await put(5.2,17.2,Math.PI/2); await press('Proeven'); await run(1.6); await shot('d3'); await press('Stoppen'); await run(1); await put(-5.2,23.6,-Math.PI/2); await press('Spelen'); await run(1.6); await shot('d4'); await press('Stoppen'); await run(1);
for (const [k,s,n] of [['carousel',5,'d5'],['fast',12,'d6'],['ghost',9,'d7']]) { await ev(async([k,s])=>{__sky.resto.enter(k);await VT.run(s);},[k,s]); await shot(n); await press('Uitstappen'); await run(3); } log(await info());
