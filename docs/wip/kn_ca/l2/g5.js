// walk along, stroke, grow: the seven, by the store's own actions; then look
const N = ['kwaki','lotil','snippo','trommo','zegella','oeli','lampio'];
log(await run(`const c = g.store.state.creatures, id = k => c.find(q => q.species === k)?.id; window.__ids = ${JSON.stringify(N)}.map(id); return JSON.stringify(window.__ids) + ' ' + (P.pack ? Object.keys(P.pack).join() : '-')`));
