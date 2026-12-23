const nums = async tag => { log(tag, await p.evaluate(() => JSON.stringify({ tabs: [...document.querySelectorAll('.dx-tabs button')].map(b => b.innerText.replace(/\s+/g, ' ')), bar: document.querySelector('.dx-bar')?.getAttribute('aria-label'), cells: document.querySelectorAll('.dx-c').length, s: [0, 1, 2].map(k => document.querySelectorAll('.dx-c.s' + k).length), line: document.querySelector('.dx-line')?.innerText }))); };
const book = async () => { await p.evaluate(() => __sky.openBook ? __sky.openBook('twelve') : 0); await go(1, true); await p.waitForTimeout(700); await go(1, true); };
await tap('/Toch zo'); await go(1); await tap('.sky-round'); await go(1.2, true); await tap('[data-tab=twelve]'); await go(1, true); await p.waitForTimeout(900); await go(1.2, true); await shot('o_dex'); await nums('oud');
log(await run(`const m = await import('/sky/echo/dex.js'); return JSON.stringify(m.countOf(g.store.state))`));
await tap('.dx-tabs button:nth-child(4)'); await go(.6, true); await nums('gevangen'); await tap('.dx-tabs button:nth-child(3)'); await go(.6, true); await nums('niet gevangen'); await shot('o_leeg'); await tap('.dx-tabs button:nth-child(1)'); await go(.4, true);
for (const k of ['friends', 'map', 'home', 'me']) { await tap(`[data-tab=${k}]`); await go(1, true); await p.waitForTimeout(400); log(k, ((await text()).match(/[^|]*\b\d+\s*(van|\/)\s*\d+[^|]*/g) || []).join(' ; '), (await text()).slice(0, 260)); await shot('o_' + k); }
await tapAt(371, 32); await go(1);
// dragons: near one in the photo
log(await run(`const D = P.dragons; return Object.keys(D) + ''`));
