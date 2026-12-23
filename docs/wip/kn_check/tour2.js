await run(`__cost.length = 0`); const W = {};
for (const h of [0.72, 0.87, 0.99]) for (const k of ['camp', 'meadow', 'grove', 'falls', 'crags', 'road', 'terrace', 'bar']) {
  await run(`await __day(${h});`); await at(k); const r = []; await run(`await __day(${h}); await go(1.5);`); await shot(`n_${k}_${Math.round(h * 100)}`); r.push(await info());
  for (let i = 1; i < 4; i++) { await run(`g.cam.yaw += Math.PI / 2; await go(0.2); await __calm(); await go(0.034, true);`); r.push((await info()).split(' geo')[0]); if (h === 0.87 && i === 2) await shot(`n2_${k}_87`); }
  log(h, k, (await run('return "dark " + g.w.look.U.dark.value.toFixed(2) + " near " + (P.nametag.now?.wild.species||"-")')), r.join(' / '));
}
log('js per frame', await run(`const l = [...__cost].sort((a, b) => a - b); return [l.length, l[l.length >> 1], l[l.length * .95 | 0], l[l.length * .99 | 0], l.slice(-6)].map(q => Array.isArray(q) ? q.map(v => v.toFixed(0)).join() : q.toFixed(1))`));
