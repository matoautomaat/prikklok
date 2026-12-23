S.me.x = 99; const C = S.crowd; for (const o of C.parties) { o.fun = o.cheer = o.tea = 999; o.stay = 9999; } for (const s of C.servers) s.rest_ = 9999;
const go = async (n, p, dt, d, a, h = 1.1, th = 0.8, fov = 30) => await out(n, S.strip({ n: 12, dt, w: 260, h: 300, fov, first: true, cam: S.on(p, d, a, h, th) }));
for (const [id, n, a] of [['g02', 'u_g02', 1.2], ['g08', 'u_g08', 1.2]]) { const P = S.by(id); S.cam(...S.on(P, 3, a, 1.4, 0.8)()); S.run(0.5); C.now.sit(P); await go(n, P, 0.31, 2.9, a); S.run(1); }
const q = C.parties[3], P = q.who[0]; C.now.leave(C.parties[4]); C.now.leave(q); let k = 0; while (P.pace < 0.9 && k++ < 300) { S.cam(...S.on(P, 3, 1.3, 1.4, 0.8)()); S.run(0.1); } S.run(0.6); await go('u_w02', P, 0.09, 3.2, 1.35);
const Z = S.by('g18'); k = 0; while (Z.pace < 0.9 && k++ < 300) { S.cam(...S.on(Z, 3, 1.3, 1.4, 0.8)()); S.run(0.1); } S.run(0.4); await go('u_w18', Z, 0.09, 3.4, 1.35);
