const L = require('./lib.js'), fs = require('fs'), tr = fs.readFileSync(__dirname + '/trainer.js', 'utf8'), st = o => `const [X0, Y0, Z0, YAW] = ${JSON.stringify(o.at)}, MINE = ${JSON.stringify(o.mine)}, THEIRS = ${JSON.stringify(o.theirs)}, SEED = ${o.seed || 3}, F0 = {}, TR = '${o.tr}'; ${tr}`;
module.exports = [
  { name: 'l1', size: [844, 390], at: [8, 0, 30, 0.3], mine: [['vonkel', 0, 6], ['tingel', 0, 5], ['mosso', 0, 5], ['porsela', 0, 5], ['bambas', 0, 5], ['lumi', 0, 5]], theirs: [['mosso', 0, 6]], seed: 5, times: '-3.1,j4,1,j5,0.3', js: [L.press('[data-style=strong]'), L.press('[data-style=strong]'), L.hold('[data-move]'), L.up, L.ask, L.press('[data-tray=change]'), L.press('[data-change="1"]')] },
  { name: 'l2', size: [844, 390], at: [8, 0, 30, 0.3], mine: [['vonkel', 1, 16]], theirs: [['mosso', 0, 4, { left: 0.1 }]], seed: 5, times: 'j0,-2.4,j1,1.2', js: [L.best, L.ask] },
];
