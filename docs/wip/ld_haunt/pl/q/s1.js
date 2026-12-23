const fs = process.getBuiltinModule("fs"); const { p: P } = get(); 
await ev(() => localStorage.removeItem('wolkentuin.haunt.1')).catch(() => {});
await open('lang=zh&film=0&hour=0.9&tier=medium&place=haunt', {empty: true}); await ev('(async () => {' + fs.readFileSync('plan.js', 'utf8') + '})()');
await ev(() => H.walk({ n: 'sign', x: 0, y: 0, z: 30 }, { sec: 4 })); await ev(() => VT.run(0.5));
const b = await P.locator('.ht-ask button[data-k="true"]').last().boundingBox().catch(() => null); log('soft button', b); if (b) await tap(b.x + 40, b.y + 20); await ev(() => VT.run(1)); log(await ev(() => __sky.resto.state));
