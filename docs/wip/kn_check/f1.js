log(await run('return g.state + " " + JSON.stringify(g.store.state).slice(0, 400) + " st " + g.store.started')); log(await info()); await shot('f0');
log(await text());
