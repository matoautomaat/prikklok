for (let i = 0; i < 3; i++) { if (!await p.evaluate(() => !!document.querySelector('.dx-tabs, .dx-line, [data-tab=twelve]')?.checkVisibility())) break; await tapAt(371, 32); await go(1, true); await go(.5); }
log(await run('return g.state'), (await text()).slice(0, 200)); await shot('closed');
