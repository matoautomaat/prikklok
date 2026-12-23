const fs = require('fs'), tr = fs.readFileSync(__dirname + '/trainer.js', 'utf8'), st = o => `const [X0, Y0, Z0, YAW] = ${JSON.stringify(o.at)}, MINE = ${JSON.stringify(o.mine)}, THEIRS = ${JSON.stringify(o.theirs)}, SEED = ${o.seed || 3}, F0 = {}, TR = '${o.tr}'; ${tr}`;
module.exports = [
  // a trainer in the warm hills: his line, then changing the one in front
  { name: 'f1', start: st({ at: [66, 0.6, 26, 0.9], tr: 'ember.easy', mine: [['vonkel', 1, 16], ['porsela', 1, 16], ['bambas', 1, 15]], theirs: [['theepo', 1, 13], ['vonkel', 1, 14]] }), times: '0.7x4,-1.4,0.1,j0,0.4x7', js: [`await ask(); return D.pick({ change: 1 })`] },
  // losing: mine is nearly out
  { name: 'f2', at: [-61, -2, 26, 1.2], mine: [['mosso', 0, 5, { left: 0.05 }]], theirs: [['vonkel', 1, 16]], seed: 4, times: 'j0,0.5x9', js: [`await ask(); return D.pick({ move: D.field.me.moves[0].id })`] },
  // leaving
  { name: 'f3', at: [8, 0, 30, 0.3], mine: [['vonkel', 0, 8]], theirs: [['lumi', 0, 8]], seed: 5, times: 'j0,0.45x5', js: [`await ask(); return D.pick({ leave: true })`] },
];
