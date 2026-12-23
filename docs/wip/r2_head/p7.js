for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; }
await at('resto', 1200); let k = 0; const sh = [['g07', 3, .5, 1.5, .75], ['g13', 3, .6, 1.5, .75], ['g08', 2.2, -.5, 1.2, .7], ['g05', 2.6, .4, 1.3, .7], ['g02', 2.4, .4, 1.3, .7], ['g15', 2.4, -.5, 1.3, .7], ['g14', 2.6, .3, 1.3, .65], ['g16', 2.4, .4, 1.3, .7]];
await out('st2', { n: sh.length, dt: .03, fov: 34, cam: () => { const [id, d, a, h, th] = sh[Math.min(k++ >> 1, sh.length - 1)], P = by(id); g.set(A.x + P.x + 1, A.y + .2, A.z + P.z + 1.4, 0); return on(P, d, a, h, th)(); } });
