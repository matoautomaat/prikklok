window.until = async (f, ms = 20000) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await nap(60); } return false; }; const l = a.part('spoons').l;
S(3.2, -8.4, -1.57); L(4.2, 1.5, -7.6, 1.7, .6, -8.6, 44); await until(() => l[0].b.on); await nap(900); const i = g.resto.part('inn'); return [!!i, typeof i?.bow, Object.getOwnPropertyDescriptor(i || {}, 'bow')?.writable];@@
for (const s of a.part('spoons').l) { g.set(s.b.x, s.y0 - .5, s.b.z, 0); await until(() => s.got); } const ok = await until(() => g.save.told('al.spoons')); S(-9, 8.6, 1.4, .3); await nap(2500); S(-7, 6.4, 1.2, .3); L(-7.6, 1.75, 6.2, -4.4, 1.15, 8.05, 46); await nap(900); return [ok, a.parts.filter(p => p.bad).map(p => p.name)];@@
await nap(700);@@
S(-3.4, -16.4, 0); L(-1.2, 1.6, -18.6, -3.4, .2, -21.3, 46); await until(() => a.part('leaves').l[0].b); await nap(1200); return a.parts.filter(p => p.bad).map(p => p.name);
