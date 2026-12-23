const fs = process.getBuiltinModule('fs'); const { p: P } = get(); await ev(() => localStorage.removeItem('wolkentuin.haunt.1'));
await open('lang=zh&film=0&hour=0.9&tier=medium&place=haunt'); await ev('(async () => {' + fs.readFileSync('plan.js', 'utf8') + '})()');
await ev(() => H.walk({ n: 'sign', x: 0, y: 0, z: 30 }, { sec: 5 })); await ev(() => VT.run(0.5));
const b = await P.locator('.ht-ask button[data-k="true"]').last().boundingBox().catch(() => null); log('soft button', b); if (b) await tap(b.x + 40, b.y + 20); await ev(() => VT.run(1));
log(await ev(async () => { BOT.speed = 0.3; const l = [__sky.resto.state.soft]; l.push(await H.walk({ n: 'slow through the front door', x: 0, y: 0.6, z: -9.8 }, { sec: 60, real: 9000 })); l.push(await H.candle('library')); return l; })); 
