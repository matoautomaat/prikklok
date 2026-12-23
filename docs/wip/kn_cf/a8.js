for (const id of ['k_falls4', 'k_crags2', 'k_crags3', 'k_moon1', 'k_meadow2', 'k_resto2', 'k_resto5']) {
 await run(`window.__tr = []; const W = g.W; const s0 = W.step.bind(W); W.step = h => { s0(h); const p = g.p; __tr.push([p.x.toFixed(1), p.y.toFixed(2), p.z.toFixed(1), h.me.x.toFixed(1), h.me.z.toFixed(1), W.ev.map(e => e.type).join('/')].join(' ')); }; window.__un = () => { W.step = s0; };`);
 const ok = await catRun(id, 7); const l = await run('__un(); return __tr'); log(ok ? '' : l.filter((v, k) => k % 14 === 0).slice(0, 16).join(' | ')); }
for (const id of ['k_falls4', 'k_crags2', 'k_crags3', 'k_moon1', 'k_meadow2', 'k_resto2', 'k_resto5']) if (!(await run(`return g.store.state.cats.includes('${id}')`))) for (const [d, a] of [[5, 1.5], [4, 3], [3, 4.5], [2.4, 0]]) if (await catRun(id, d, a)) break;
await tap('.sky-round'); await go(1); await shot('book0'); log(await btns());
