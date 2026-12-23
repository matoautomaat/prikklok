{"query":"hour=0.4","save":"new"}
//=c1_empty.png
await nap(1500); await g.openBook('twelve'); await until(() => $('.dx-grid')); await nap(5000); return { st: g.store.state.started, tabs: $$('.dx-tabs button').map(b => b.innerText.replace(/\s+/g, ' ')), mark: g.save.dex };
@@
//=c2_first.png
g.closeBook(); await until(() => g.starters.length); await g.choose(g.starters[0]); await until(() => g.state === 'play' && !g.scene, 30000); await until(() => g.parts.nametag, 60000); await g.openBook('twelve'); await nap(4000); return { mark: g.save.dex, fresh: g.parts.book.debug.dex.fresh, all: $$('.dx-tabs button').map(b => b.innerText.replace(/\s+/g, ' ')) };
