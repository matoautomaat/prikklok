const L = require('./lib.js');
module.exports = [
  { name: 'g1', at: [8, 0, 30, 0.3], mine: [['vonkel', 0, 6]], theirs: [['lumi', 0, 12]], seed: 5, times: '-3.4,j3,0.2,j0,0.1,j1,0.2,j2,0.6x3,-1.9,0.6x4,0.4x6', js: [L.press('[data-tray=lantern]'), L.hold('[data-lantern=paper]'), L.up, L.ask] },
  { name: 'g2', at: [-61, -2, 26, 1.2], mine: [['mosso', 0, 5, { left: 0.05 }]], theirs: [['vonkel', 1, 16]], seed: 4, times: '-2.6,0.6x9', js: [] },
];
