await bot(); await ev(() => { H.ride = (0, eval)('(' + H.ride.toString().replace('near: 1.2', 'near: 2.1').replace(': 100', ': 34').replace('mx = Math.max(mx, q);', 'if (t > 1.6) mx = Math.max(mx, q);').replace('real: 8000', 'real: 14000') + ')'); });
for (const k of ['swing', 'tower', 'fast', 'ghost']) log(await ev(k => H.ride(k), k)); await shot('fair_1');
