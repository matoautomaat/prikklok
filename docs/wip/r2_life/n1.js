S.me.x = 99; const C = S.crowd; for (const o of C.parties) { o.fun = o.cheer = o.tea = 999; o.stay = 9999; }
const P = S.by('g04'), Q = S.by('g05'); S.cam(...S.on(P, 2.2, 0.3, 1.45, 0.85)()); S.run(2); P.party.talker = null;
C.now.eat(P); await out('n_eat', S.strip({ n: 12, dt: 0.2, w: 260, h: 300, fov: 22, first: true, cam: S.on(P, 2.0, 0.45, 1.35, 1.12) }));
P.r.fork; const bowlP = S.by('g03'); S.cam(...S.on(bowlP, 2.2, 0.3, 1.45, 0.85)()); S.run(0.5); const rr = Math.random; Math.random = () => 0.3; C.now.eat(bowlP); Math.random = rr; await out('n_bowl', S.strip({ n: 12, dt: 0.2, w: 260, h: 300, fov: 22, first: true, cam: S.on(bowlP, 1.9, -0.5, 1.3, 1.0) }));
const q = C.parties[2], mid = () => { const x = q.who.reduce((a, p) => a + p.x / 4, 0), z = q.who.reduce((a, p) => a + p.z / 4, 0); return [x + 2.6, 2.1, z + 2.3, x, 0.95, z]; };
S.cam(...mid()); S.run(1); C.now.toast(q); await out('n_toast', S.strip({ n: 12, dt: 0.3, w: 260, h: 300, fov: 30, first: true, cam: mid }));
C.now.laugh(q); await out('n_laugh', S.strip({ n: 12, dt: 0.2, w: 260, h: 300, fov: 30, first: true, cam: mid }));
const g = S.by('g12'), o = S.by('g08'); C.now.pour(g, q.who.find(p => p !== g && p.r.drink === 'cup') || g); await out('n_pour', S.strip({ n: 12, dt: 0.38, w: 260, h: 300, fov: 28, first: true, cam: S.on(g, 2.0, 0.6, 1.6, 0.95) }));
