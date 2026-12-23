await fresh(); await open('lang=nl&film=0&weather=clear&hour=0.4&tier=medium&place=isles'); 
log(await ev(async () => { const r = await VT.run(3); return [r, BOT.info()]; })); await shot('home');
log(await ev(async () => { const g = __sky; return [Object.keys(g.save), g.C.start]; }));
log(await ev(async () => BOT.go({ x: 23.2, y: 0, z: 40 })));
await shot('home_jetty');
