module.exports = [
  // beaten: one blow, then the offer, the lantern works; the store of the game is asked for 'fight' and 'fightEnd', 'catch' is mine
  { name: 'h1', at: [8, 0, 30, 0.3], mine: [['vonkel', 1, 16]], theirs: [['mosso', 0, 4, { left: 0.1 }]], seed: 5, times: 'j0,0.55x9,j1,0.5x15', js: [`const d0 = g.store.do; g.store.do = async (n, a) => n === 'catch' ? { ok: true, sways: 3 } : d0.call(g.store, n, a); await ask(); return D.pick({ move: D.field.me.moves[0].id })`, `const l = JSON.stringify(g.store.state.bag.lanterns); await ask(); await run(0.3); return [l, D.field.done, D.phase, D.pick({ lantern: 'paper' })]`] },
  { name: 'h2', at: [-61, -2, 26, 1.2], mine: [['mosso', 0, 5, { left: 0.05 }]], theirs: [['vonkel', 1, 16]], seed: 4, times: '-3.4,0.5x12', js: [] },
];
