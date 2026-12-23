for (let i=0;i<8;i++){ await go(1); await p.waitForTimeout(500); } log(await run('return Object.keys(P).join() + g.store.state.creatures.length + " " + g.state'), await text());
