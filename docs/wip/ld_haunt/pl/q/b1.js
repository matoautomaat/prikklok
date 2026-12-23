const { p: P } = get(); const fs = process.getBuiltinModule('fs'); await bot(); await ev('(async () => {' + fs.readFileSync('plan.js', 'utf8') + '})()');
const b = await P.locator('.ht-ask button[data-k="false"]').last().boundingBox().catch(() => null); log('scary button', b); if (b) await tap(b.x + 40, b.y + 20); await ev(() => VT.run(1.5)); log(await ev(() => [__sky.resto.state, BOT.info().wish])); await shot('b_choice');
log(await ev(() => H.walk({ n: 'gate', x: 0, y: 0, z: 18 }))); await shot('b_garden');
log(await ev(() => H.walk({ n: 'porch', x: 0, y: 0.6, z: -6 }))); await shot('b_porch');
log(await ev(() => H.walk({ n: 'hall', x: 0, y: 0.6, z: -9.8 }))); await shot('b_hall');
log(await ev(() => H.candle('library'))); await shot('b_library');
