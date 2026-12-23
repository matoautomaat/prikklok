await open('lang=zh&place=fair&film=0&tier=medium&weather=clear&hour=0.4'); await ev(F2S); await WHF();
const go=k=>ev(async k=>{const s=__sky.resto.stalls.list.find(s=>s.key===k),x=s.x<0?-5.2:5.2;__sky.set(x,0,s.z,s.x<0?-Math.PI/2:Math.PI/2);await VT.run(1.2);},k);
await go('buns'); await shot('z0'); log(await press('.*尝')); await run(1.6); await shot('z1'); await tap(195,420); await run(.28); await shot('z2'); await run(2); await tap(195,420); await run(3); log(await press('不玩'));
await go('noodles'); log(await press('.*尝')); await run(1.6); await tap(195,420); await run(.22); await shot('z3'); await run(1); log(await press('不玩')); await run(1);
await ev(async()=>{const w=__sky.resto.where('fast');__sky.set(w.x+3,0.95,w.z,0);await VT.run(1);}); await shot('z4');
await go('lanterns'); log(await press('来玩')); await run(1.6); await shot('z5');
await go('gifts'); await shot('z6'); for (const k of ['ghost','boats','tower','wheel']) { await walk(k); await shot('z_'+k); }
