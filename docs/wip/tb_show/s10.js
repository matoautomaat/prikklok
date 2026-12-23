module.exports = [
  { name: 'r1', at: [-6, 0, -29, 2.2], mine: [['theepo', 0, 10]], theirs: [['bambas', 0, 9]], seed: 5, times: '1.4,1.6,j0,0.35x8', js: [`await ask(); await run(0.6); const l = D.field.me.moves.map(m => m.id); D.pick({ move: l[2], style: 'strong' }); return l.join()`] },
  { name: 'r2', at: [70, 0.6, 23, 0.4], mine: [['vonkel', 0, 14], ['mosso', 0, 9], ['lumi', 0, 9]], theirs: [['dakko', 0, 12]], seed: 6, times: '1.4,1.6,j0,0.1,j1,0.4x6', js: [`await ask(); await run(0.6); document.querySelector('[data-tray=change]').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));`, `return D.pick({ change: 1 })`] },
];
