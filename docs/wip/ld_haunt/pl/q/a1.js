await open('lang=nl&film=0&hour=0.4&tier=medium&place=haunt', {empty: true}); await shot('a_start');
log(await ev(async () => { const l = []; l.push(await H.walk({ x: 0, y: 0, z: 29 })); await VT.run(1); l.push(BOT.info()); return l; })); await shot('a_ask');
log(await ev(() => Object.entries(__sky.parts).map(([k, v]) => k + (v ? '' : '(none)')).join(' ')));
log(await ev(() => __sky.w.lampsOf ? [__sky.w.look.U.dark?.value, __sky.w.look.U.night?.value] : 0));
