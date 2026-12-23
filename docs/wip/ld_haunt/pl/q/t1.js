const { p: P } = get();
log('boat', await ev(async () => { const g = __sky; const a = await H.walk({ n: 'boat', x: 0, y: 0, z: 49 }, { near: 0.6, sec: 20 }); await VT.run(1); return [a, g.offer?.label, BOT.at()]; })); await shot('t_boat');
log('sign', await ev(async () => { const a = await H.walk({ n: 'sign', x: 1.9, y: 0, z: 21.5 }, { near: 0.8, sec: 40 }); await VT.run(1); const l = [a, __sky.offer?.label, BOT.at()]; __sky.act(); await VT.run(0.6); return [...l, [...document.querySelectorAll('.ht-ask button')].map(b => b.textContent)]; })); await shot('t_sign');
