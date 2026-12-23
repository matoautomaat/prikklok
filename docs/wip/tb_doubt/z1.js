const L = require('./lib.js'), fs = require('fs'), tr = fs.readFileSync(__dirname + '/trainer.js', 'utf8'), st = o => `const [X0, Y0, Z0, YAW] = ${JSON.stringify(o.at)}, MINE = ${JSON.stringify(o.mine)}, THEIRS = ${JSON.stringify(o.theirs)}, SEED = ${o.seed || 3}, F0 = {}, TR = '${o.tr}'; ${tr}`;
module.exports = [
  { name: 'z1', start: st({ at: [66, 0.6, 26, 0.9], tr: 'ember.easy', mine: [['vonkel', 1, 6], ['porsela', 1, 16], ['bambas', 1, 15]], theirs: [['theepo', 1, 13]] }), times: '1.4,-2,0.6,j0,0.2,j1,j2,0.2,j1,j3,0.4x3', js: [L.hold('[data-move]'), L.up, L.press('[data-tray=change]'), `${L.ask} return D.pick(D.field.advice())`] },
];
