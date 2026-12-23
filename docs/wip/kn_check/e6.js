log(await run(`const k = 'echo.world.old2', o = JSON.parse(localStorage[k]); return JSON.stringify([o.players.old2.done, o.players.old2.pages, o.players.old2.trials, Object.keys(g.store.state)])`));
