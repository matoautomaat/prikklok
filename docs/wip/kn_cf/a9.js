log(await saveNow()); const tabs = await p.evaluate(() => [...document.querySelectorAll('[data-tab]')].map(b => b.dataset.tab)); log(tabs);
await tap('[data-tab=me]'); await go(1.5); await shot('p_me'); await p.evaluate(() => { const r = document.querySelector('.sky-roll'); if (r) r.scrollTop = 500; }); await go(.4); await shot('p_me2');
await tap('[data-tab=twelve]'); await go(1); await shot('p_tw'); log((await btns()).filter(b => !/data/.test(b)).slice(0, 60).join(' | '));
