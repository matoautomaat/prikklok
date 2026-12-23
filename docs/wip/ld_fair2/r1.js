await open('lang=nl&place=fair&film=0&tier=medium&weather=clear&hour=0.4'); await ev(F2S);
const walk = k => ev(async k => { const g=__sky,R=g.resto.rides[k]; const r= await BOT.go({x:R.at[0],y:R.at[1],z:R.at[2]},{near:R.r*0.7}); await VT.run(1); return [k,r.ok,r.t,r.why,r.re,BOT.at(),g.offer?.key,g.offer?.label]; }, k);
log(await walk('swing')); await shot('sw0'); log(await press('Instap')); await run(3); log(await info()); await shot('sw1'); log('drag',await drag()); await shot('sw2'); await ev(async()=>{BOT.jump(true);await VT.run(.1);BOT.jump(false);await VT.run(1.5);}); await shot('sw3'); log(await info());
log(await press('Uitstap')); await after('swing early'); await shot('sw4');
