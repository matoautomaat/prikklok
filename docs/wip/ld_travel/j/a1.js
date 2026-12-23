await fresh(); await open('lang=nl&hour=0.4&weather=clear&tier=medium');
await ev(() => { const g = __sky; window.J_ = g.store.state.owned; });
log('state', await ev(() => H.state())); log('owned', await ev(() => JSON.stringify(__sky.store.state.owned).slice(0, 300)));
await shot('home0'); log('mem', await ev(() => H.mem()));
