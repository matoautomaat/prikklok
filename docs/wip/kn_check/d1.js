log(await run(`await __day(.87); return JSON.stringify(g.store.now()/1440000%1) + JSON.stringify(P.village.V?.say||P.village.say)`));
await at('bar'); await run('await go(1)');
log(await run(`const V = P.village.V || P.village; return V.folk.map(q => [q.id, q.key, q.in ? 'IN' : '', q.gone ? 'gone' : '', q.wet, q.under, q.P.on, q.P.x.toFixed(1), q.P.y.toFixed(1), q.P.z.toFixed(1), Object.keys(q.P.things).filter(k => q.P.things[k].on !== undefined ? q.P.things[k].on : 1).join(',')].join(' ')).join('\\n')`));
log(await run(`return JSON.stringify([g.p.x, g.p.y, g.p.z, g.cam.yaw]) + Object.keys(P.village)`));
