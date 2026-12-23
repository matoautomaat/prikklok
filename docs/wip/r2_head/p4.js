for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; }
await at('resto', 1500); say(every().map(p => p.r.id + (p.on ? '' : '-off') + (p.at ? ' sits' : '')).join(', '));
const T = every().filter(p => p.on && /^[gs]\d/.test(p.r.id)); let i;
const row = async (n, l, d, h, th, fov, a = .45) => { i = 0; let k = 0; await out(n, { n: l.length, dt: .03, fov, cam: () => { const P = l[Math.min(k >> 1, l.length - 1)]; k++; g.set(A.x + P.x + 1, A.y + .2, A.z + P.z + 1.2, 0); const s = P.size || 1, up = P.at ? P.seat + .60 * s : 1.05 * s; return on(P, d, a, up + h * s, up + th * s)(); } }); };
window.IDS = T.map(p => p.r.id); say(IDS.join(','));
await row('near1', T.slice(0, 8), 1.5, .28, .16, 30); await row('near2', T.slice(8, 16), 1.5, .28, .16, 30); await row('near3', T.slice(16, 22), 1.5, .28, .16, 30);
for (const P of T) if (P.at) P.busy = true;
await row('sit1', T.slice(0, 8), 2.6, .12, -.22, 30, .7); await row('sit2', T.slice(8, 17), 2.6, .12, -.22, 30, .7);
