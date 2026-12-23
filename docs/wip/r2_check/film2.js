for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; }
await at('kitchen', 1200); const c = C.cooks[0], c2 = C.cooks[1]; say(C.cooks.map(p => p.r.id + ' ' + p.x.toFixed(1) + ',' + p.z.toFixed(1)).join(' '));
await spot(c.x + 2.4, c.z + 1.4, -2, 700); await out('k_wok', { n: 8, w: 200, h: 340, dt: 0.4, fov: 40, cam: () => [c.x + 1.7, c.y + 1.7, c.z + 1.5, c.x - .3, c.y + 1.0, c.z] });
await out('k_chop', { n: 8, w: 200, h: 340, dt: 0.25, fov: 36, cam: () => [c2.x - 1.6, c2.y + 1.6, c2.z - 1.3, c2.x, c2.y + 1.0, c2.z] });
const P = C.parties.find(q => q.who.every(p => p.at)), ps = P.who; say('party ' + ps.map(p => p.r.id)); const m = [ps.reduce((a, p) => a + p.x, 0) / ps.length, ps.reduce((a, p) => a + p.z, 0) / ps.length]; await spot(m[0] - 2.1, m[1] + .4, 1.5, 800); C.now.toast(P); await out('p_toast', { n: 8, w: 260, h: 260, dt: 0.5, fov: 50, cam: () => [m[0] - 1.9, 2.0, m[1] + 1.2, m[0], 1.0, m[1]] });
