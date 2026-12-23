await bot(); const cnt = () => ev(async () => { await VT.run(0.4); const l = await H.pass(200); return [l[0], l[1], ...l[3].filter(s => /grass|flowers/.test(s))]; });
await ev(() => H.at(0, 48, 2.6, Math.PI, 1)); log('now', await cnt()); await shot('c8_now', 1);
await ev(() => { const w = __sky.w; let v = 0; Object.defineProperty(w, 'hush', { get: () => 0, set: () => {}, configurable: true }); }); log('hush 0', await cnt()); await shot('c8_hush0', 1);
