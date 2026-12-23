const fs = require('fs'), tr = fs.readFileSync(__dirname + '/trainer.js', 'utf8'), st = o => `const [X0, Y0, Z0, YAW] = ${JSON.stringify(o.at)}, MINE = ${JSON.stringify(o.mine)}, THEIRS = ${JSON.stringify(o.theirs)}, SEED = ${o.seed || 3}, F0 = {}, TR = '${o.tr}'; ${tr}`;
const calls = `const I = (g.w.renderer || g.w.r)?.info?.render; const see = async () => { await __go(0.034); return [I?.calls, I?.triangles]; };`;
module.exports = [
  { name: 'k1', start: st({ at: [66, 0.6, 26, 0.9], tr: 'ember.easy', mine: [['vonkel', 1, 16], ['porsela', 1, 16], ['bambas', 1, 15]], theirs: [['theepo', 1, 13], ['vonkel', 1, 14]] }), times: '0.9x3,0.8x2,j0,0.1,j1,0.4x5', js: [`await ask(); await run(0.5); document.querySelector('[data-tray=change]').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })); return Object.keys(g.w).join()`, `return D.pick({ change: 1 })`] },
  { name: 'k2', at: [38, 15, -63, 2.2], mine: [['lumi', 1, 18]], theirs: [['geodor', 1, 17]], seed: 7, times: '1.2,1.2,j0,0.35x10', js: [`await ask(); await run(0.5); const l = D.field.me.moves.map(m => m.id); D.pick({ move: l.at(-1), style: 'strong' }); return l.join()`] },
];
