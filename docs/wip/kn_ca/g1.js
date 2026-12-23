log(await run('return g.state + " " + JSON.stringify(g.store.state).slice(0, 300) + " st " + g.store.started + " full " + g.G.full')); log(await text());
log(await run(`if (!g.store.state.started) await g.store.do('start', { species: 'mosso' }).catch(e => 'E ' + e.message); for (let i = 0; i < 60 && !P.wild; i++) { await go(0.5); await nap(50); } return !!P.wild + ' ' + [...(P.wild?.list || [])].length + JSON.stringify(g.store.state.creatures[0]).slice(0,200)`));
await shot('g1_0'); log(await info());
