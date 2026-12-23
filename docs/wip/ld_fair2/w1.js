await ev(async()=>{__sky.set(5.3,0,17.8,Math.PI/2);await VT.run(1.2);}); log(await press('Proeven')); await run(1.5); log(await ev(()=>H.what(30))); log(await press('Stoppen'));
await ev(async()=>{__sky.set(0,0,42.4,Math.PI);__sky.cam.yaw=Math.PI;await VT.run(1.2);}); log(await ev(()=>H.what(30)));
await ev(async()=>{__sky.set(-14,0,26,0);await VT.run(1.2);}); log(await ev(()=>H.look([['-14,26',-14,0,26,0]],8)));
