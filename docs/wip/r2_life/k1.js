await at('kitchen', 1500); const c = by('s3'), j = by('s4'); await spot(-20.5, -3.2, -1.2, 1200);
await out('k_wok', { n: 10, dt: 0.2, first: true, cam: on(c, 2.0, 1.15, 1.45, 1.0) });
await out('k_wok2', { n: 10, dt: 0.12, first: true, cam: on(c, 1.7, 0.5, 1.55, 1.05) });
await out('k_chop', { n: 10, dt: 0.13, first: true, cam: on(j, 1.8, 1.0, 1.5, 1.0) });
let n = 0; while (j.act !== 'fold' && n++ < 400) sim(0.2, 1 / 30); log.push(['fold after', n, j.act]);
await out('k_fold', { n: 10, dt: 0.3, first: true, cam: on(j, 1.5, 0.6, 1.6, 1.0) });
