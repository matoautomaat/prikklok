for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; }
await at('resto', 1200); let k = 0; const shots = [['s1', .55, .1, .30], ['g14', .55, .1, .22], ['g03', .55, .1, .22], ['g15', .55, .3, .22]];
await out('z2', { n: shots.length, dt: .03, fov: 34, cam: () => { const [id, d, a, th] = shots[Math.min(k++ >> 1, shots.length - 1)], P = by(id); g.set(A.x + P.x + 1, A.y + .2, A.z + P.z + 1.2, 0); const s = P.size || 1, y = P.yaw + a, Y = P.y + (P.at ? P.seat + .60 * s - .05: 1.05 * s) + th * s; return [P.x + Math.sin(y) * d, Y, P.z + Math.cos(y) * d, P.x, Y, P.z]; } });
