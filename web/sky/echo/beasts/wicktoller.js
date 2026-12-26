// THE HUNDRED WICKS: the Bronze Toller, body C in horde form. Its shape: art/sky/beasts/wick_knell.py. How it moves: _bell.js.
import body from './_bell.js';
const G = body.grown;
export default { horde: true, ...body, grown: { ...G, do: { ...G.do,
  // Felled: its own bell pulls it round and down. (Old Knell takes 2.4 seconds for his; this one has a crowd behind it.)
  faint: { dur: .95, hold: true, blend: .06, mood: 'closed', keys: [[.14, { pitch: -12, bend: -16, twist: -24, as: 60, ap: 30, hp: -14, glow: 1.6 }, 'snap'], [.42, { y: -.18, twist: 46, yaw: 40, bend: 22, as: 70, ap: 40, hp: 16, glow: .8 }, 'in'], [.7, { y: -.36, twist: 60, yaw: 60, pitch: 48, bend: 26, ap: 60, glow: .1 }, 'in'], [.95, { y: -.44, yaw: 64, pitch: 62, bend: 30, sq: -.3, glow: -.5 }, 'out']] },
} } };
