const real = require('fs').readFileSync(__dirname + '/real.js', 'utf8');
module.exports = [
  { name: 'p1', at: [91, -12, -103, 0.4], mine: [['dakko', 1, 18]], theirs: [['vliero', 1, 17]], seed: 11, times: '1.4,j0,0.35x5', js: [`await ask(); await run(0.5); const l = D.field.me.moves.map(m => m.id); D.pick({ move: l.at(-1), style: 'normal' }); return l.join()`] },
  { name: 'p2', at: [-6, 0, -29, 2.2], mine: [['theepo', 0, 10]], theirs: [['bambas', 0, 9, { left: 0.45 }]], seed: 5, times: '0.6x2,1.4,j0,0.3x15', js: [`await ask(); await run(0.4); const l = D.field.me.moves.map(m => m.id); D.pick({ move: l[2], style: 'strong' }); return l.join()`] },
];
