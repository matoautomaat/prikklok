// a: grow by the real button (lotil), the rest by the same action; stroke; walk along by day
await tap('/Toch zo'); await go(1); log(await run(`return g.state + ' ' + g.store.state.creatures.length + ' ' + !!P.pack + !!P.beasts`));
await tap('.sky-round'); await go(1.2, true); await tap('[data-tab=friends]'); await go(.8, true); await tap('[data-c=c14]'); await go(1, true); await p.waitForTimeout(600); await go(.6, true); await shot('G_1'); log((await text()).slice(0, 200));
await tap('[data-grow]'); await go(1.4, true); await shot('G_2'); await go(2.5, true); await p.waitForTimeout(300); await go(.5, true); await shot('G_3'); log((await text()).slice(0, 260));
log(await run(`const r = []; for (const id of ['c13','c15','c16','c17','c18','c19']) { try { const q = await g.store.do('grow', { id }); r.push(q.creature.species + q.creature.stage + ' lv' + q.creature.level); } catch (e) { r.push('NO ' + e.message); } } return r.join() + ' ' + JSON.stringify((await import('/sky/echo/dex.js')).countOf(g.store.state))`));
await tapAt(371, 32); await go(1, true); await go(1);
await at('meadow'); await go(3); await shot('W_day0'); log('walk', await run(`return g.store.state.team.walk.join() + ' ' + (g.offer?.key || '-')`), await info());
await stick(0, -48, 2.5); await go(.3); await shot('W_day1'); await go(2.5); await shot('W_day2'); log(await info(), await run('return g.offer?.key')); await tap('.sky-do'); await go(1.6); await shot('W_pet'); await go(5);
await run(`await g.store.do('team', { walk: ['c16', 'c18', 'c19'] })`); await go(1); await run('await __day(.72)'); await go(4); await stick(0, -48, 2); await go(.4); await shot('W_dusk'); await go(2); await run('await __day(.95)'); await go(2); await stick(20, -44, 2); await go(2); await shot('W_night'); log(await info());
