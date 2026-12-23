const P0 = by('s1'); say(JSON.stringify([P0.x, P0.z, P0.yaw])); for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; }
await at('resto', 1200); let k = 0; const sh = []; for (const id of ['s1', 's2', 's5']) sh.push([id, 3, .5, 1.45, .85], [id, 1.6, .5, 1.45, 1.2]);
await out('st1', { n: sh.length, dt: .03, fov: 40, cam: () => { const [id, d, a, h, th] = sh[Math.min(k++ >> 1, sh.length - 1)], P = by(id); g.set(A.x + P.x + 1.1 * Math.cos(P.yaw), A.y + .2, A.z + P.z - 1.1 * Math.sin(P.yaw), P.yaw); return on(P, d, a, h, th)(); } });
