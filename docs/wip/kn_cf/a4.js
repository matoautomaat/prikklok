await run('g.p.vx=0'); for (const i of (process.env.L || '0').split(',')) { await padRun(+i); await go(0.6); log((await saveNow())); await shot('b_pad' + i); }
