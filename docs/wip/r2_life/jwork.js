S.me.x = 99; const C = S.crowd; for (const o of C.parties) { o.fun = o.cheer = o.tea = 99; o.stay = 999; }
const s = C.servers[0], P = S.by('g04'); C.servers[1].rest_ = 99; s.rest_ = 99; S.cam(...S.on(s, 3, 0.7, 1.4, 0.85)());
const walk = async (n, p, dt, d = 2.6, a = 1.2) => await out(n, S.strip({ n: 10, dt, w: 260, h: 380, first: true, cam: S.on(p, d, a, 1.15, 0.80) }));
C.serve(P.at.id, 'duck'); let n = 0; while (s.pace < 0.9 && n++ < 200) S.run(0.1); S.run(0.4); await walk('w_walk', s, 0.09);
n = 0; while (!(s.things.dish.at === 'R') && n++ < 400) { S.cam(...S.on(s, 3, 0.7, 1.4, 0.85)()); S.run(0.1); } await out('w_take', S.strip({ n: 10, dt: 0.16, w: 260, h: 380, first: true, cam: S.on(s, 2.2, 0.8, 1.35, 0.85) }));
n = 0; while (!(s.todo.length < 9) && n++ < 800) { S.cam(...S.on(s, 3, 0.7, 1.4, 0.85)()); S.run(0.05); } await out('w_give', S.strip({ n: 10, dt: 0.32, w: 260, h: 380, first: true, cam: S.on(s, 2.3, 0.75, 1.45, 0.80) }));
S.cam(...S.on(P, 3, 0.9, 1.4, 0.8)()); S.run(0.2); C.now.sit(P); await out('w_up', S.strip({ n: 10, dt: 0.2, w: 260, h: 380, first: true, cam: S.on(P, 2.6, 1.1, 1.3, 0.75) })); S.run(0.5); await out('w_sit', S.strip({ n: 10, dt: 0.22, w: 260, h: 380, first: true, cam: S.on(P, 2.6, 1.1, 1.3, 0.75) }));
