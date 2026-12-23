const L = require('./lib.js'), fs = require('fs'), tr = fs.readFileSync(__dirname + '/trainer.js', 'utf8'), st = o => `const [X0, Y0, Z0, YAW] = ${JSON.stringify(o.at)}, MINE = ${JSON.stringify(o.mine)}, THEIRS = ${JSON.stringify(o.theirs)}, SEED = ${o.seed || 3}, F0 = {}, TR = '${o.tr}'; ${tr}`;
module.exports = [
  { name: 'b1', at: [8, 0, 30, 0.3], mine: [['vonkel', 0, 6]], theirs: [['lumi', 0, 12]], seed: 5, times: '-3.4,j3,0.2,j0,0.1,j1,0.2,j2,0.6x4,-1.6,0.6x4,-1.5,j3,0.3', js: [L.press('[data-tray=lantern]'), L.hold('[data-lantern=paper]'), L.up, L.ask] },
  { name: 'b2', start: st({ at: [66, 0.6, 26, 0.9], tr: 'ember.easy', mine: [['vonkel', 1, 16], ['porsela', 1, 16], ['bambas', 1, 15], ['mosso', 1, 14]], theirs: [['theepo', 1, 13], ['vonkel', 1, 14]] }), times: '1.4,-1.4,0.8,j3,0.3,j0,0.2,j1,0.4x5,-1,j2,0.4x6', js: [L.press('[data-tray=change]'), L.press('[data-change="1"]'), `${L.ask} return D.pick({ move: g.parts.duel.field.me.moves[0].id, style: 'strong' })`, L.ask] },
];
