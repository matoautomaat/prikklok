const go = (i, st = 'normal') => `return D.pick({ move: D.field.me.moves[${i}].id, style: '${st}' })`, sig = id => `return D.pick({ move: '${id}' })`;
module.exports = [
  { name: 'd1', at: [8, 0, 30, 0.3], mine: [['vonkel', 0, 8]], theirs: [['mosso', 0, 8]], times: '-3.2,j0,0.3x6', js: [`const r = D.field.me.moves.map(m => m.id).join(); D.pick({ move: 'wickdash' }); return r`] },
  { name: 'd2', at: [-61, -2, 26, 1.2], mine: [['tingel', 0, 8]], theirs: [['bambas', 0, 8]], f0: '{ luck: {} }', times: '0.8,-2.4,0.1,j0,0.45x16', js: [`return D.pick({ lantern: 'paper' })`] },
  { name: 'd3', at: [60, 3, 38, 0.6], mine: [['porsela', 1, 16]], theirs: [['geodor', 1, 15]], times: '0.8,-2.4,0.1,j0,0.35x10', js: [`const r = D.field.me.moves.map(m => m.id).join(); D.pick({ move: D.field.me.moves[0].id, style: 'strong' }); return r`] },
];
