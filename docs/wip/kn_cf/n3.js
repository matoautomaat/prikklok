await p.waitForFunction(() => window.__sky.G?.full, null, { timeout: 40000 }).catch(() => log('not full')); await p.evaluate(() => __hand()); log(await run('return Object.keys(P).join()'));
