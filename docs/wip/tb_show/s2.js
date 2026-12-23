const lamp = k => `await ask(); g.store.state.bag.lanterns = { paper: 5, jade: 2, gold: 1, sky: 3 }; await __go(0.1); return D.pick({ lantern: '${k}' })`;
module.exports = [
  { name: 'e1', at: [8, 0, 30, 0.3], mine: [['vonkel', 0, 8]], theirs: [['lumi', 0, 14]], seed: 5, times: 'j0,0.45x18', js: [lamp('paper')] },
  { name: 'e2', at: [-61, -2, 26, 1.2], mine: [['tingel', 0, 18]], theirs: [['bambas', 0, 3, { left: 0.2 }]], seed: 6, times: 'j0,0.45x18', js: [`g.store.state.bag.lanterns = { paper: 5, jade: 2, gold: 1, sky: 3 }; ` + lamp('sky')] },
];
