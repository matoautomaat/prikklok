log(await run(`const r = await g.store.do('start', { species: 'bambas' }); return Object.keys(r||{}).join() + ' ' + g.store.state.creatures.length + ' ' + localStorage.length`)); for (let i=0;i<4;i++) await go(1.5);
log(await run(`return Object.keys(localStorage).join() + ' ' + (localStorage['echo.world.ca']||'').length + (localStorage['echo.world.ca']||'').slice(-900)`)); await shot('g3'); log(await info(), await text());
log(await run('return Object.keys(P).join() + " | " + Object.keys(g).join()'));
