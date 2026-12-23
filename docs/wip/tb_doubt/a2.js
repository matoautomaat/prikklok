const L = require('./lib.js');
module.exports = [{ name: 'a2', start: `return 'goes on: ' + g.parts.duel.phase`, times: '0.3,j0,0.1,j1,0.6x5,-2,0.5x5,j2,-1,j2,0.4', js: [L.hold('[data-lantern]'), L.up, L.state] }];
