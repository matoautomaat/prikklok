S.me.x = 99; const C = S.crowd, q = C.parties[2], P = q.who[0]; for (const o of C.parties) o.fun = o.cheer = o.tea = 99;
const mid = () => { const x = q.who.reduce((a, p) => a + p.x / 4, 0), z = q.who.reduce((a, p) => a + p.z / 4, 0); return [x + 2.6, 2.1, z + 2.3, x, 0.95, z]; };
S.cam(...mid()); S.run(3); C.now.toast(q); await out('s_toast', S.strip({ n: 10, dt: 0.36, w: 300, h: 300, first: true, cam: mid }));
C.now.laugh(q); await out('s_laugh', S.strip({ n: 10, dt: 0.25, w: 300, h: 300, first: true, cam: mid }));
const g = S.by('g12'), Q = S.by('g17'), o = S.by('g08'); C.now.pour(g, g); await out('s_pour', S.strip({ n: 10, dt: 0.45, w: 300, h: 300, first: true, cam: S.on(g, 2.0, 0.6, 1.5, 0.85) }));
S.cam(...S.on(o, 2, 0.6, 1.3, 0.7)()); S.run(1); C.now.wave(o); await out('s_kid', S.strip({ n: 10, dt: 0.27, w: 300, h: 300, first: true, cam: S.on(o, 1.7, 0.9, 1.15, 0.72) }));
