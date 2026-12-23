for (const h of [0.02, 0.2, 0.42, 0.66, 0.73, 0.87]) for (const k of ['camp', 'meadow', 'grove', 'falls', 'crags', 'road', 'terrace']) {
  await run(`__day(${h}); g.w.look.time({}, true);`); await at(k); const r = [];
  await run(`g.now_?.(); await go(1.5);`); await shot(`t_${k}_${Math.round(h * 100)}`); r.push(await info());
  for (let i = 1; i < 4; i++) { await run(`g.cam.yaw += Math.PI / 2; await go(0.2); await __calm(); await go(0.034, true);`); r.push((await info()).split(' geo')[0]); }
  log(h, k, (await run('return (g.store.now() % 1440000 / 1440000).toFixed(3) + " dark " + g.w.look.U.dark.value.toFixed(2) + " near " + (P.nametag.now?.wild.species||"-")')), r.join(' / '));
}
