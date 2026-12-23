await fresh(); await open('lang=nl&film=0&weather=clear&hour=0.4&tier=medium&place=castle', { empty: true });
await shot('castle_0');
log(await ev(async () => { const a = await BOT.go({ x: 3, y: 0, z: 24 }, { sec: 40, real: 14000 }); return [a, BOT.info()]; })); await shot('castle_1');
