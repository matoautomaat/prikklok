S.me.x = 99; const C = S.crowd, P = S.by('g04'), Q = S.by('g05'); S.cam(...S.on(P, 2.2, 0.6, 1.45, 0.85)()); S.run(3);
for (const p of C.people) p.party && (p.party.fun = p.party.cheer = p.party.tea = 99);
P.party.talker = null; C.now.eat(P); await out('s_eat', S.strip({ n: 10, dt: 0.27, w: 240, h: 330, first: true, cam: S.on(P, 1.9, 0.75, 1.35, 0.92) }));
S.cam(...S.on(Q, 2, 0.6, 1.35, 0.85)()); C.now.drink(Q); await out('s_drink', S.strip({ n: 10, dt: 0.36, w: 240, h: 330, first: true, cam: S.on(Q, 1.8, 0.6, 1.3, 0.85) }));
const T = S.by('g11'); S.cam(...S.on(T, 2, 0.4, 1.35, 0.85)()); T.party.talker = T; C.now.tell(T); await out('s_tell', S.strip({ n: 10, dt: 0.3, w: 240, h: 330, first: true, cam: S.on(T, 2.1, 0.35, 1.4, 0.95) }));
