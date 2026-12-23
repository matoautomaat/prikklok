await ev(async()=>{__sky.set(-14,undefined,26,3.6);await VT.run(.6);}); log('NaN place', await ev(()=>VT.pics(2).then(()=>F2.info())));
// tower roof: outside lens, at the top, looking level, up and down
await open('lang=nl&place=fair&film=0&tier=medium&weather=clear&hour=0.4'); await ev(F2S);
await ev(async()=>{const g=__sky,R=g.resto;g.set(37.8,.35,19.2,0);await VT.run(1);R.enter('tower');await VT.run(.5);BOT.jump(true);await VT.run(.1);BOT.jump(false);await VT.run(30,()=>R.R.cabin(R.ride.on.i,R.T,R.R.place()).y>25.9);await VT.run(1.2);});
await shot('r0'); await ev(async()=>{__sky.resto.ride.look.pitch=-.5;__sky.resto.ride.look.idle=0;await VT.pics(1);}); await shot('r1'); await ev(async()=>{__sky.resto.ride.look.pitch=-.9;__sky.resto.ride.look.idle=0;await VT.pics(1);}); await shot('r2'); log(await info());
