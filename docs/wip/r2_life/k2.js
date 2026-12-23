await at('kitchen', 1500); const c = by('s3'), j = by('s4'); await spot(-20.5, -3.2, -1.2, 1200); let n;
await out('k_wok', { n: 10, dt: 0.13, first: true, fov: 30, cam: on(c, 2.0, 1.75, 1.5, 1.08) });
n = 0; while (j.act !== 'chop' && n++ < 400) sim(0.2, 1 / 30); sim(0.8);
await out('k_chop', { n: 10, dt: 0.07, first: true, fov: 30, cam: on(j, 1.5, -1.0, 1.6, 1.02) });
n = 0; while (j.act !== 'fold' && n++ < 400) sim(0.2, 1 / 30); sim(1);
await out('k_fold', { n: 10, dt: 0.35, first: true, fov: 30, cam: on(j, 1.5, -0.9, 1.6, 1.02) });
const b = by('s5'); await at('bar', 1500); log.push([b.x, b.z, b.yaw, b.act]);
await out('k_bar', { n: 10, dt: 0.35, first: true, fov: 30, cam: on(b, 2.6, 0.35, 1.5, 1.15) });
