for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; }
await at('resto', 1500); let k = 0; const sh = [['g08', 2.0, .6, 1.2, .7], ['g05', 2.3, .3, 1.3, .7], ['g02', 2.3, .3, 1.3, .7], ['g03', 2.3, -.3, 1.3, .7], ['g14', 2.4, .3, 1.3, .65], ['g16', 2.2, -.4, 1.3, .7], ['g17', 2.3, .4, 1.3, .7], ['s2', 2.6, .5, 1.45, .9]];
const hide = []; await out('st3', { n: sh.length, dt: .03, fov: 34, cam: () => { const [id, d, a, h, th] = sh[Math.min(k++ >> 1, sh.length - 1)], P = by(id); g.set(A.x + P.x + 1, A.y + .2, A.z + P.z + 1.4, 0); return on(P, d, a, h, th)(); } });
