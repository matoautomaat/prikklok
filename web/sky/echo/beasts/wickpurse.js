// THE HUNDRED WICKS: the Purse Gremlin, body A in old gold with a stolen sack on its back. Its shape: art/sky/beasts/wick_blister.py. It
// never strikes: it runs, looks round, trips (combat/rt_demons.js: flee).
import imp from './wickimp.js';
const G = imp.grown;
export default { ...imp, grown: { ...G,
  gait: { ...G.gait, stride: 1, lean: 2.2, arms: 2.1, bob: 2 }, stance: { y: -.03, bend: 24, np: -16, hp: -14, ap: -34, as: 20, ae: 60 }, glow: .4, loose: { ...G.loose, x_sack: { stiff: .9, drag: .08, weight: .5, wind: 0, max: 34 } },
  do: { ...G.do,
    // Felled: over its own feet, flat on its face, and the sack goes on without it.
    faint: { dur: .7, hold: true, blend: .05, mood: 'closed', keys: [[.12, { y: .06, pitch: 14, ap: 90, as: 40, hp: -26, glow: 1 }, 'snap'], [.34, { y: -.28, pitch: 82, bend: -10, ap: 150, as: 50, np: -26, z: .16 }, 'in'], [.44, { y: -.24, pitch: 74, ap: 140, as: 56 }, 'out'], [.7, { y: -.42, pitch: 86, ap: 150, as: 70, sq: -.4, glow: -.5 }, 'in']] },
    sit: { dur: .9, hold: true, blend: .05, keys: [[.18, { y: -.26, pitch: 62, bend: 20, ap: 120, as: 30, z: .12 }, 'in'], [.32, { y: -.33, pitch: 78, ap: 140, as: 46, np: -30 }, 'out'], [.9, { y: -.3, pitch: 58, ap: 70, ae: 30, np: -34, hr: 18 }, 'io']] } },
} };
