for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; }
await at('front', 1500); let k = 0; const sh = [['g02', 2.3, .3, 1.3, .7], ['g05', 2.3, .3, 1.3, .7], ['g15', 2.4, .3, 1.3, .7], ['g18', 2.2, .3, 1.3, .7]];
await out('st4', { n: sh.length, dt: .03, fov: 34, cam: () => { const [id, d, a, h, th] = sh[Math.min(k++ >> 1, sh.length - 1)], P = by(id); g.set(A.x + P.x + 1, A.y + .2, A.z + P.z + 1.4, 0); return on(P, d, a, h, th)(); } });
// the player beside a seated guest, inside
const Q = by('g04'), y = Q.yaw + .9; await spot(Q.x + Math.sin(y) * 1.15, Q.z + Math.cos(y) * 1.15, Q.yaw + Math.PI + .9, 1200); const M = [Q.x + Math.sin(y) * .6, Q.z + Math.cos(y) * .6], y2 = y - 1.5;
await out('st5', { n: 2, dt: .05, first: true, fov: 38, cam: (j => () => { const d = [2.0, 3.2][Math.min(1, j++ >> 1)]; return [M[0] + Math.sin(y2) * d, 1.75, M[1] + Math.cos(y2) * d, M[0], 1.15, M[1]]; })(0) });
