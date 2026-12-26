// THE HUNDRED WICKS: the Blister Wick, body A swollen with fire. Its shape: art/sky/beasts/wick_blister.py. It waddles at you with its arms
// wide; then it stops, trembles, swells and bursts (combat/rt_demons.js: burst). Felled in time it takes its friends along and spares you.
import imp from './wickimp.js';
const G = imp.grown;
export default { ...imp, grown: { ...G,
  gait: { ...G.gait, stride: .8, lean: 2.6, arms: .8, bob: 1.9 }, stance: { y: -.02, bend: -6, np: 6, hp: 4, as: 26, ae: 30, ap: 6 }, glow: 1.1, flicker: .8, breath: 2.4, loose: { x_flap: { stiff: 2, drag: .2, wind: .2, max: 22 }, x_rag: { stiff: 2, drag: .2, wind: .2, max: 22 }, x_belly: { stiff: 1, drag: .08, weight: .4, wind: 0, max: 26 } },
  do: { ...G.do,
    // Felled: it cannot hold the fire any longer. It swells once more and is an empty skin.
    faint: { dur: .62, hold: true, blend: .05, mood: 'closed', keys: [[.1, { bend: -20, as: 66, sq: .08, glow: 2 }, 'snap'], [.26, { y: .05, bend: -28, as: 96, ap: 30, sq: .2, glow: 3 }, 'io'], [.36, { y: -.34, bend: 24, as: 60, sq: -.55, glow: .2 }, 'snap'], [.62, { y: -.42, pitch: 20, bend: 34, as: 80, sq: -.72, glow: -.5 }, 'out']] },
    blow_burst: { dur: 1.3, at: 1, mood: 'keen', keys: [[.12, { y: -.12, bend: 22, as: 20, sq: -.1, glow: 1 }, 'snap'], [.3, { y: -.04, bend: -12, as: 50, sq: .03, hr: 10, glow: 1.6 }, 'io'], [.42, { bend: -8, as: 44, sq: -.02, hr: -12, glow: 1.2 }, 'io'], [.55, { bend: -18, as: 62, sq: .07, hr: 14, glow: 2.2 }, 'io'], [.66, { bend: -14, as: 56, sq: .02, hr: -14, glow: 1.7 }, 'io'], [.78, { bend: -24, as: 74, sq: .11, hr: 12, glow: 2.8 }, 'io'], [.88, { bend: -20, as: 70, sq: .07, hr: -10, glow: 2.4 }, 'io'], [1, { bend: -34, np: -26, hp: -30, as: 96, ap: 20, sq: .2, y: .04, glow: 3.6 }, 'in'], [1.3, { sq: .2, glow: 3 }, 'out']] },
  },
} };
