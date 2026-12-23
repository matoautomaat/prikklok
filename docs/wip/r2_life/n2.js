S.me.x = 99; const C = S.crowd; for (const o of C.parties) { o.fun = o.cheer = o.tea = 999; o.stay = 9999; }
const s = C.servers[0], P = S.by('g04'); C.servers[1].rest_ = 9999; s.rest_ = 9999; const near = () => S.cam(...S.on(s, 3, 0.7, 1.4, 0.85)()); near();
const go = async (n, p, dt, d, a, h = 1.15, th = 0.8, fov = 30) => await out(n, S.strip({ n: 12, dt, w: 260, h: 300, fov, first: true, cam: S.on(p, d, a, h, th) }));
C.serve(P.at.id, 'duck'); let n = 0; while (s.pace < 0.9 && n++ < 200) { near(); S.run(0.1); } S.run(0.4); await go('p_walk', s, 0.085, 3.0, 1.35);
n = 0; while (!(s.things.dish.at === 'R') && n++ < 400) { near(); S.run(0.1); } await go('p_take', s, 0.14, 2.6, 0.8, 1.35);
n = 0; while (!(s.todo.length < 9) && n++ < 800) { near(); S.run(0.05); } await go('p_give', s, 0.27, 2.6, 0.75, 1.45);
n = 0; while (s.busy && n++ < 300) { near(); S.run(0.05); } log.push('served ' + n); 
C.jobs.push({ id: P.at.id, clear: true, age: 1 }); s.rest_ = 0; n = 0; while (!(s.todo.length && s.todo.length < 14) && n++ < 900) { near(); S.run(0.05); } log.push('clear ' + s.todo.length + ' ' + n); await go('p_clear', s, 0.27, 2.6, 0.75, 1.45);
