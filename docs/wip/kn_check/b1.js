const nums = async tag => { log(tag, await p.evaluate(() => JSON.stringify({ tabs: [...document.querySelectorAll('.dx-tabs button')].map(b => b.innerText.replace(/\s+/g, ' ')), bar: document.querySelector('.dx-bar')?.getAttribute('aria-label'), cells: document.querySelectorAll('.dx-c').length, s: [0, 1, 2].map(k => document.querySelectorAll('.dx-c.s' + k).length), line: document.querySelector('.dx-line')?.innerText }))); };
await go(3); log('gezien', await run('return JSON.stringify([g.store.state.book, g.store.state.pages, g.store.state.creatures.map(c=>c.species)])'));
// stand near a wild one
await run(`const L = [...P.wild.list].map(q => q[1]); const o = L.find(o => o.B?.body && o.b); if (o) { await __put(o.b.x + 4, o.b.y, o.b.z + 1, Math.atan2(-4, -1)); }`); await go(2.5); await shot('b_near'); log(await text()); log('gezien', await run('return JSON.stringify(g.store.state.pages)'));
await tap('.sky-round'); await go(1.5); await go(0.034, true); await p.waitForTimeout(1500); await go(1, true); await shot('b_book'); log(await text());
log(await p.evaluate(() => [...document.querySelectorAll('[role=tab], .sky-tabs button, nav button')].map(b => (b.innerText || b.getAttribute('aria-label')) + '/' + (b.dataset.tab || b.dataset.v)).join(' ; ')));
await nums('book');
