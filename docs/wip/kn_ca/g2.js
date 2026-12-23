log(await run(`const s = g.store.state; return [g.state, s.started, s.creatures?.length, JSON.stringify(g.starters||0).slice(0,300), Object.keys(P).join(',')]`)); log(await text());
log(await run(`try { const r = await g.store.do('start', { species: 'mosso' }); return Object.keys(r||{}).join() + ' ' + g.store.state.creatures.length; } catch (e) { return 'E ' + e.message + ' ' + e.stack?.slice(0,300); }`));
for (let i=0;i<5;i++){ await go(2); log(await run('return g.store.state.creatures.length + " " + !!P.wild')); }
await shot('g2_0');
