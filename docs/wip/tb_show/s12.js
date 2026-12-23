const real = require('fs').readFileSync(__dirname + '/real.js', 'utf8');
const turn = `const q = g.parts.duel; if (!q?.on) return 'over'; if (q.phase !== 'ask') return q.phase; const F = q.field; if (F.done) { const b = g.store.state.bag.lanterns, k = Object.keys(b).find(k => b[k] > 0); return 'throws ' + k + ' ' + q.pick(k ? { lantern: k } : { leave: true }); } const c = F.advice(); return JSON.stringify(c) + q.pick(c);`;
module.exports = [
  { name: 'z3', start: `return 'goes on'`, times: Array(9).fill('j0,-1.6,1.2').join(',') + ',j0,1,1,1,1,1,1,1,1,1,-1,1,j1', js: [turn, `return JSON.stringify([g.parts.duel.on, g.store.state.creatures.map(c => [c.species, c.level, c.xp, c.left]), g.store.state.bag.lanterns, g.store.state.gone.length, g.state, g.scene])`] },
];
