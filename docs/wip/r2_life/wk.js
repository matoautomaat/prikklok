S.me.x = -20; S.me.z = -3; const C = S.crowd, c = C.cooks[0]; let n = 0; const near = () => S.cam(-21.5, 1.9, -2.2, -24, 1, -4); near(); S.run(1);
const f = (a, d = 3, h = 1.5, th = 1.15) => S.on(c, d, a, h, th);
n = 0; while (c.sn !== 3 && n++ < 300) { near(); S.run(0.05); } S.run(0.3); await out('wk_c', S.strip({ n: 12, dt: 0.16, w: 300, h: 300, fov: 24, first: true, cam: f(1.75) }));
n = 0; while (c.sn !== 8 && n++ < 300) { near(); S.run(0.05); } 
await out('wk_a', S.strip({ n: 12, dt: 0.082, w: 300, h: 300, fov: 24, first: true, cam: f(1.75) }));
await out('wk_b', S.strip({ n: 12, dt: 0.082, w: 300, h: 300, fov: 24, first: true, cam: f(2.5, 3, 2.0) }));
