await open('lang=nl&place=fair&film=0&tier=medium&weather=clear&hour=0.9'); await ev(F2S);
const put=(x,z,yaw)=>ev(async([x,z,yaw])=>{const y=__sky.C.solids[0].top(x,z);__sky.set(x,y+.05,z,yaw);await VT.run(1);__sky.cam.yaw=yaw;await VT.run(.3);},[x,z,yaw]);
await put(-5.2,23.6,-Math.PI/2); await press('Spelen'); await run(1.6); await shot('d4'); await press('Stoppen'); await run(1); await shot('d4b');
await ev(async()=>{const g=__sky;g.set(36,0,-6,0);await VT.run(1);g.resto.enter('ghost');await VT.run(3);}); for (const n of [1,2,3,4,5]) { await run(4.5); await shot('g9'+n); } await press('Uitstappen'); await run(2); await shot('g96');
