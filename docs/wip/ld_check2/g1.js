const fs = process.getBuiltinModule('fs'), { p: P } = get(); await bot(); await ev('(async () => {' + fs.readFileSync('plan.js', 'utf8') + '})()');
log(await ev(() => H.walk({ n: 'sign', x: 0, y: 0, z: 30 }, { sec: 8 }))); await ev(() => VT.run(1)); await shot('h_ask');
const b = await P.locator('.ht-ask button[data-k="false"]').last().boundingBox().catch(() => null); log('scary button', b); if (b) await tap(b.x + b.width / 2, b.y + b.height / 2); await ev(() => VT.run(1.5)); log(await ev(() => __sky.resto.state));
log(await ev(async () => await H.walk({ n: 'porch', x: 0, y: 0, z: 0 }, { real: 9000 }))); log(await ev(() => H.candle('library'))); await shot('h_library'); log(await ev(() => BOT.info()));
