// ECHO ISLES: Soepbel, a jellyfish that is a soup dumpling on its own broth; grown up Baldakwal, a canopy with a spoon. What is special
// about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/soepbel.py
// It pulses like the lid of a pot on a small fire: the bell (bone chest) swells with its breath, the noodles open and close under it.
const both = (k, o) => ({ [`${k}_l`]: o, [`${k}_r`]: o }), soft = { stiff: 1.5, drag: 0.16, g: 0.05, wind: 0.5, max: 34 }, end = { stiff: 1.1, drag: 0.14, g: 0.08, wind: 0.7, max: 46 };
// blows on its own broth: leans over, three small breaths
const blow = { dur: 2.9, mood: 'closed', keys: [[0.5, { pitch: 10, up: -0.05, sq: 0.05 }], [0.8, { sq: -0.05, open: 0.5, pitch: 13 }, 'out'], [1.1, { sq: 0.05, open: 0 }], [1.4, { sq: -0.05, open: 0.5 }, 'out'], [1.7, { sq: 0.06, open: 0 }], [2.05, { sq: -0.06, open: 0.6, pitch: 15 }, 'out'], [2.9, { sq: 0, open: 0, pitch: 0, up: 0 }]] };
// a small round on its own axis, the noodles go out
const whirl = { dur: 2.2, mood: 'happy', keys: [[0.4, { spin: -20, sq: -0.05 }], [1.5, { spin: 360, up: 0.12, w: 34, sq: 0.04 }, 'io'], [2.2, { spin: 360, up: 0, w: 0, sq: 0 }]] };
// the lid rattles: small quick pulses
const rattle = { dur: 1.7, mood: 'happy', keys: [[0.2, { sq: 0.07, lean: 4 }], [0.36, { sq: -0.05, lean: -4 }], [0.52, { sq: 0.07, lean: 4 }], [0.68, { sq: -0.05, lean: -4 }], [0.86, { sq: 0.06, lean: 3 }], [1.05, { sq: -0.03, lean: -2 }], [1.7, { sq: 0, lean: 0 }]] };
// tastes from its own spoon: bows to it, thinks, is content
const sip = { dur: 2.6, mood: 'closed', keys: [[0.6, { pitch: 20, up: -0.03 }], [1.0, { pitch: 24, open: 0.6 }], [1.3, { pitch: 20, open: 0 }], [1.8, { pitch: -7, sq: 0.06, up: 0.05, lean: 4 }, 'back'], [2.6, { pitch: 0, sq: 0, up: 0, lean: 0 }]] };
const do_ = {
  call: { dur: 1.5, at: 0.5, mood: 'happy', keys: [[0.28, { sq: -0.10, up: -0.06, w: -8 }, 'out'], [0.55, { sq: 0.13, up: 0.14, w: 30, open: 0.9 }, 'back'], [0.85, { sq: -0.03, w: 6, open: 0.3 }], [1.05, { sq: 0.09, up: 0.12, w: 22, open: 0.8 }, 'out'], [1.5, { sq: 0, up: 0, w: 0, open: 0 }]] },
  // up in a spiral, the noodles flat out as the skirt of a dancer
  happy: { dur: 1.7, at: 0.6, mood: 'happy', keys: [[0.22, { up: -0.12, sq: -0.12, w: -10 }, 'out'], [0.9, { up: 0.5, spin: 360, sq: 0.08, w: 62 }, 'out'], [1.35, { up: 0.12, spin: 720, w: 40, sq: 0 }, 'lin'], [1.55, { up: -0.06, sq: -0.07, w: 4 }], [1.7, { spin: 720, up: 0, sq: 0, w: 0 }]] },
  // draws in the broth, swells, and squirts it: the blow comes at .55
  attack: { dur: 1.25, at: 0.55, mood: 'keen', keys: [[0.34, { fwd: -0.35, up: 0.18, sq: 0.17, pitch: -14, w: -12, glow: 0.5 }, 'out'], [0.55, { fwd: 0.85, up: 0.02, sq: -0.16, pitch: 34, w: 40, open: 1, glow: 1.2 }, 'in'], [0.72, { fwd: 0.7, up: 0.14, sq: 0.05, pitch: 10, w: 10 }, 'out'], [1.25, { fwd: 0, up: 0, sq: 0, pitch: 0, w: 0, open: 0, glow: 0 }, 'io']] },
  special: { dur: 2.3, at: 1.25, mood: 'closed', keys: [[0.6, { up: -0.08, sq: -0.10, w: -14, glow: 0.6 }], [1.25, { up: 0.5, spin: 180, sq: 0.14, w: 46, glow: 1.8, open: 0.8 }, 'back'], [1.75, { up: 0.42, spin: 300, sq: 0.03, w: 30, glow: 1.2 }, 'out'], [2.3, { up: 0, spin: 360, sq: 0, w: 0, glow: 0, open: 0 }]] },
  // sinks until the bell rests on its noodles, as a dumpling on a plate
  sleep: { dur: 2.0, hold: true, blend: 0.5, mood: 'closed', slow: 0.45, keys: [[2.0, { up: -0.72, w: 58, sq: -0.09, lean: 5, hr: 3 }]] },
  sit: { dur: 1.0, hold: true, blend: 0.3, keys: [[1.0, { up: -0.40, w: 30, sq: -0.03 }]] },
  hit: { dur: 0.6, mood: 'worried', keys: [[0.08, { fwd: -0.2, sq: -0.2, pitch: -14, roll: 8, w: 24 }, 'snap'], [0.2, { sq: 0.12, roll: -6 }, 'out'], [0.34, { sq: -0.06 }], [0.6, { fwd: 0, sq: 0, pitch: 0, roll: 0, w: 0 }, 'out']] },
  faint: { dur: 1.5, hold: true, blend: 0.3, mood: 'closed', slow: 0.6, keys: [[0.3, { up: 0.06, roll: 12, sq: 0.06 }], [1.1, { up: -0.74, roll: 11, w: 46, sq: -0.17 }, 'in'], [1.5, { sq: -0.14 }, 'out']] },
};
export default {
  glow: 0.6, breath: 0.62, puff: 2.6, do: do_, idles: { blow, whirl, rattle, roll: null, dip: null },
  young: { gait: { type: 'float', beat: 1.15, flap: 0.85, bob: 0.8 }, stance: { up: 0.62 }, face: { gaze: 0.1, line: 0.08 }, loose: { ...both('x_nf', soft), ...both('x_nf2', end), ...both('x_nb', soft), ...both('x_nb2', end), wl2: { stiff: 1.6, max: 40 }, wr2: { stiff: 1.6, max: 40 } } },
  grown: { gait: { type: 'float', beat: 0.85, flap: 0.7, bob: 0.7 }, stance: { up: 0.34, pitch: -4 }, face: { gaze: 0.08, line: 0.09 }, loose: { x_mid: { stiff: 3.4, drag: 0.2, g: 0, wind: 0.08, max: 7 }, x_top: { stiff: 3, drag: 0.18, g: 0, wind: 0.1, max: 9 }, x_spoon: { stiff: 4, drag: 0.22, g: 0.01, wind: 0.05, max: 9 }, ...both('x_nb', soft), ...both('x_nb2', end), ...both('x_nb3', end), wl2: end, wr2: end, wl3: end, wr3: end },
    idles: { blow, whirl, rattle: null, sip }, do: { ...do_, sleep: { ...do_.sleep, keys: [[2.0, { up: -0.265, w: 40, sq: -0.07, lean: 4, pitch: 5 }]] }, sit: { ...do_.sit, keys: [[1.0, { up: -0.24, w: 24, sq: -0.02 }]] }, faint: { ...do_.faint, keys: [[0.3, { up: 0.06, roll: 10, sq: 0.05 }], [1.1, { up: -0.255, roll: 6, w: 44, sq: -0.12 }, 'in'], [1.5, { sq: -0.10 }, 'out']] } } },
};
