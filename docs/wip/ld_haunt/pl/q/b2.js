log(await ev(() => H.candle('music'))); await shot('b_music');
log(await ev(() => H.walk({ n: 'landing', x: 3, y: 5, z: -19 }))); await shot('b_landing');
log(await ev(() => H.candle('child'))); await shot('b_child');
log(await ev(() => H.candle('attic'))); await shot('b_attic');
log(await ev(() => H.candle('vault'))); await shot('b_vault');
log(await ev(() => H.film(30))); await shot('b_end'); log(await ev(() => BOT.info()));
