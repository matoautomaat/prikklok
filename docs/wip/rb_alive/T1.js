const told = k => g.save.told('al.' + k), R = {}, until = async (f, ms = 15000) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await nap(100); } return false; };
S(2.2, 7.5); for (let i = 0; i < 3; i++) { await until(() => a.near?.id === 'cat'); a.near?.use?.(); await nap(200); } R.cat = await until(() => told('cat'), 3000);
R.spoons = []; const l = a.part('spoons').l; for (const s of l) { g.set(s.b.x, s.y0 - .5, s.b.z, 0); const ok = await until(() => told('sp' + s.i), 6000); R.spoons.push([s.i, ok, +(g.p.x - A.x).toFixed(2), +(g.p.z - A.z).toFixed(2), +(g.p.y - A.y).toFixed(2)]); } R.all5 = await until(() => told('spoons'), 9000);
S(-41.2, -2.9); R.scopeNear = await until(() => a.near?.id === 'scope'); a.near?.use?.(); await nap(1500); R.looking = a.part('scope').looking; R.lensOn = !!g.G.lens;
R.scope = await until(() => told('scope'), 60000); R.lensOff = !g.G.lens; const D = a.part('drums').l[0].b; R.solid = !!g.C.near(D.x, D.z).find(s => s.kind === 'cyl' && Math.abs(s.r - .43) < .02); R.line = document.body.innerText.slice(-160);
R.bad = a.parts.filter(p => p.bad).map(p => p.name); R.found = a.found(); return R;
