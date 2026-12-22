const told = k => g.save.told('al.' + k), R = {}, sleep = nap, near = o => [g.offer?.label, a.near?.id].join('/'); const w2 = (x, z, y) => g.set(x, y ?? 6, z, 0);
S(2.2, 7.5); await nap(1200); R.catNear = near(); for (let i = 0; i < 4; i++) { a.near?.use?.(); await nap(1900); } R.cat = told('cat');
const t = a.part('tortoise').b; g.set(t.x + 1.2, A.y + .2, t.z, 0); await nap(900); g.set(t.x + 1.0, A.y + .2, t.z + .3, 0); await nap(900); R.tNear = near(); if (a.near?.id === 'tortoise') a.near.use(); await nap(500); R.tortoise = told('tortoise');
S(-33.4, 12.6); await nap(900); R.kNear = near(); if (a.near?.id === 'kite') a.near.use(); await nap(4200); R.kite = told('kite');
const D = a.part('drums'); for (const i of [0, 2, 4, 1]) { S([-34.4, -33.2, -32, -30.8, -29.6][i], 18.9, 0, 0.5); await nap(700); S(-32, 17.2, 0, .3); await nap(500); } await nap(4500); R.drums = told('drums'); R.drumY = D.l[0].b.y - A.y; R.solid = !!g.C.near(D.l[0].b.x, D.l[0].b.z).find(s => s.kind === 'cyl' && Math.abs(s.r - .43) < .01);
S(-41.2, -2.9); await nap(900); R.sNear = near(); R.lens = !!a.part('scope').b;
for (const s of a.part('spoons').l) { const n = [s.b.x, s.b.z]; g.set(n[0], s.y0 - .5, n[1], 0); await nap(1300); R['sp' + s.i] = [told('sp' + s.i), +(g.p.x - n[0]).toFixed(2), +(g.p.z - n[1]).toFixed(2), +(g.p.y - A.y).toFixed(2)]; } await nap(2500); R.spoons = told('spoons');
R.bad = a.parts.filter(p => p.bad).map(p => p.name); R.found = a.found(); return R;
