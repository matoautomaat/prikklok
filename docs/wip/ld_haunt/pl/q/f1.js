const fs = process.getBuiltinModule('fs'); const { p: P } = get(); await ev(() => localStorage.removeItem('wolkentuin.haunt.1'));
await open('lang=zh&film=0&hour=0.9&tier=medium&place=haunt'); await ev('(async () => {' + fs.readFileSync('plan.js', 'utf8') + '})()');
log(await ev(async () => { BOT.speed = 0.3; const a = await H.walk({ n: 'slow to the sign', x: 0, y: 0, z: 30 }); await VT.run(1); return [a, BOT.info()]; })); await shot('f_ask');
const b = await P.locator('.ht-ask button[data-k="true"]').last().boundingBox().catch(() => null); log('soft button', b); if (b) await tap(b.x + 40, b.y + 20); await ev(() => VT.run(1));
log(await ev(async () => { const l = [__sky.resto.state.soft]; l.push(await H.walk({ n: 'slow through the front door', x: 0, y: 0.6, z: -9.8 }, { sec: 60 })); l.push(await H.candle('library')); l.push(await H.candle('music')); return l; })); await shot('f_music');
log(await ev(async () => { const l = []; BOT.speed = 1; l.push(await H.candle('child')); l.push(await H.candle('attic')); return l; })); await shot('f_attic');
log(await ev(async () => [await H.candle('vault'), await H.film(30)])); await ev(() => VT.run(1)); await shot('f_table');
log(await ev(async () => { const l = [__sky.offer?.label]; __sky.act(); await VT.run(3); l.push(BOT.info().busy, __sky.offer?.label); return l; })); await shot('f_sit');
log(await ev(async () => { const l = []; __sky.act(); await VT.run(1); l.push(await H.walk({ n: 'boat', x: 0, y: 0, z: 47.6 }, { near: 0.8, sec: 90 })); await VT.run(1); l.push(BOT.info(), localStorage.getItem('wolkentuin.haunt.1')); return l; })); await shot('f_boat');
