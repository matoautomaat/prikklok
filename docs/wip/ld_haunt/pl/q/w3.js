log(await ev(async () => [await H.candle('vault')])); await ev(() => VT.run(0.4)); await shot('w_3'); log(await ev(() => H.film(30))); await ev(() => VT.run(1)); 
log(await ev(async () => { const l = [__sky.offer?.label]; __sky.act(); await VT.run(3); l.push(BOT.info().busy, __sky.offer?.label); __sky.act(); await VT.run(1); return l; })); await shot('w_4');
