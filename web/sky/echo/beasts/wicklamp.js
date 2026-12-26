// THE HUNDRED WICKS: the Gravelamp, body B, taller. Its shape: art/sky/beasts/wick_cantor.py. How it moves: _priest.js.
import priest from './_priest.js';
const G = priest.grown;
export default { ...priest, grown: { ...G, do: { ...G.do,
  // Felled: it holds its light up once more, as high as it can, and goes down straight like a candle that is blown out.
  faint: { dur: .9, hold: true, blend: .06, mood: 'closed', keys: [[.16, { y: .06, bend: -18, ap: 130, as: 20, hp: -24, glow: 2 }, 'snap'], [.42, { y: .14, bend: -24, ap: 160, as: 12, hp: -30, sq: .06, glow: 2.6 }, 'io'], [.7, { y: -.36, bend: 10, ap: 90, as: 6, sq: -.35, glow: .3 }, 'in'], [.9, { y: -.52, bend: 26, ap: 40, sq: -.6, glow: -.5 }, 'out']] },
} } };
