// ECHO ISLES: Kwaki, the frog in a tea bowl; grown up Kwakketel, a toad who wears a teapot and has a small stream of water on his
// lotus hat. What is special about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/kwaki.py
const hat = { x_hat: { stiff: 3.6, drag: 0.16, g: 0.01, wind: 0.22, max: 11 } };
const lift = { dur: 2.4, mood: 'happy', keys: [[0.3, { np: 8, hp: 6 }], [0.7, { np: -8, hp: -10, alp: 118, als: 14, ale: 40, sq: 0.03 }, 'back'], [1.1, { hr: 7, ale: 70 }], [1.4, { hr: -5, ale: 40 }], [1.7, { hr: 5, ale: 70 }], [2.4, { np: 0, hp: 0, hr: 0, alp: 0, als: 0, ale: 0, sq: 0 }]] }; // lifts his hat: good day
const sip = { dur: 2.8, mood: 'closed', keys: [[0.5, { bend: 13, np: 12, hp: 10 }], [0.9, { hp: 15, open: 0.35 }], [1.2, { hp: 11, open: 0.1 }], [1.5, { hp: 15, open: 0.35 }], [1.9, { bend: -4, np: -10, hp: -10, open: 0, sq: 0.03 }, 'back'], [2.8, { bend: 0, np: 0, hp: 0, sq: 0 }]] }; // drinks from his own bowl
const rock = { dur: 2.2, mood: 'happy', keys: [[0.3, { lean: 7, hr: -6 }], [0.7, { lean: -7, hr: 6 }], [1.1, { lean: 6, hr: -6 }], [1.5, { lean: -5, hr: 5 }], [2.2, { lean: 0, hr: 0 }]] };
const call = { dur: 1.7, at: 0.4, mood: 'closed', keys: [[0.22, { np: 5, hp: 5, y: -0.03, sq: -0.03 }, 'out'], [0.42, { np: -5, hp: -9, open: 1, sq: 0.06, y: 0.01 }, 'back'], [0.72, { np: -2, hp: -3, open: 0.15, sq: 0.0, hr: 5 }], [0.95, { np: -6, hp: -10, open: 1, sq: 0.07, hr: -5 }, 'out'], [1.3, { np: -1, hp: -2, open: 0.1, sq: 0.01, hr: 0 }], [1.7, { np: 0, hp: 0, open: 0, y: 0, sq: 0 }]] }; // two croaks from a round throat; the hat stays on
const puff = { dur: 2.0, keys: [[0.5, { sq: 0.07, np: -6, hp: -4 }], [0.75, { sq: 0.02, open: 0.5 }, 'snap'], [1.2, { sq: 0.07, open: 0 }], [1.45, { sq: 0.02, open: 0.5, hp: -8 }, 'snap'], [2.0, { sq: 0, np: 0, hp: 0, open: 0 }]] };
const drink = { dur: 1.8, at: 0.95, mood: 'closed', keys: [[0.45, { y: -0.05, sq: -0.06, np: 10, bend: 8, glow: 0.4 }, 'out'], [0.95, { up: 0.1, y: 0.02, sq: 0.09, np: -16, hp: -14, bend: -8, ap: 60, as: 24, open: 0.9, glow: 1.2 }, 'back'], [1.3, { up: 0, np: -10, open: 0.4, sq: 0.03 }], [1.8, { y: 0, sq: 0, np: 0, hp: 0, bend: 0, ap: 0, as: 0, open: 0, glow: 0 }]] };
export default {
  young: { acts: 'two', gait: { type: 'both', stride: 1.15, bob: 0.9 }, face: { gaze: 0.12, line: 0.08, mouth: { at: [0, 0.392, 0.2], w: 0.085, h: 0.05, deep: 0.09, up: 8, color: '#6E2430', tongue: '#EF9A90' } }, loose: hat,
    do: {
      call,
      attack: { dur: 1.05, at: 0.5, mood: 'keen', keys: [[0.24, { fwd: -0.16, y: -0.07, sq: -0.1, pitch: 6, ap: -8 }, 'out'], [0.4, { fwd: 0.5, up: 0.42, sq: 0.09, pitch: -14, ap: 40, as: 20, hfp: 30, open: 0.5 }, 'out'], [0.52, { fwd: 0.95, up: 0.02, pitch: 10, sq: -0.12, hfp: 0 }, 'in'], [0.72, { fwd: 0.7, up: 0.08, pitch: 0, sq: 0.03, ap: 0, as: 0, open: 0 }, 'out'], [1.05, { fwd: 0, up: 0, sq: 0, y: 0 }, 'io']] }, // he comes down on it, bowl and all
      special: drink, sit: { dur: 0.7, hold: true, blend: 0.25, keys: [[0.7, { y: -0.035, bend: 4, np: -3, sq: -0.02 }, 'back']] },
      sleep: { dur: 1.7, hold: true, blend: 0.4, mood: 'closed', slow: 0.5, keys: [[0.6, { y: -0.03, np: -6, hp: -6, open: 0.5 }], [1.0, { open: 0 }], [1.7, { y: -0.035, bend: 8, np: 12, hp: 12, hr: 9, sq: -0.05 }]] },
      faint: { dur: 1.2, hold: true, blend: 0.3, mood: 'closed', slow: 0.6, keys: [[0.2, { np: -14, hp: -8, lean: 5 }, 'out'], [0.7, { y: -0.03, lean: -8, bend: 12, np: 16, hp: 16, hr: -12, ap: 10 }], [1.2, { lean: -5, np: 20, hp: 20, sq: -0.06 }, 'back']] } },
    idles: { lift, sip, rock, puff, scratch: null } },
  grown: { acts: 'four', gait: { type: 'quad', stride: 0.9, bob: 1.0, bound: false, lift: 0.9 }, stance: { lid: 0.24 }, flicker: 0.25, face: { gaze: 0.1, line: 0.09, mouth: { at: [0, 0.862, 0.565], w: 0.16, h: 0.085, deep: 0.16, up: 8, color: '#6E2430', tongue: '#EF9A90' } }, loose: { x_hat: { stiff: 4.2, drag: 0.16, g: 0.01, wind: 0.14, max: 7 }, x_water: { stiff: 2.2, drag: 0.14, g: 0.05, wind: 0.4, max: 13 } },
    do: {
      call,
      attack: { dur: 1.2, at: 0.55, mood: 'keen', keys: [[0.32, { fwd: -0.14, pitch: -9, np: 6, sq: 0.03, fy: 0.08 }, 'out'], [0.55, { fwd: 0.6, up: 0.1, pitch: 9, np: -4, fy: 0, sq: -0.06, open: 0.8 }, 'in'], [0.75, { fwd: 0.5, up: 0, y: -0.05, pitch: 2, sq: -0.04 }, 'out'], [1.2, { fwd: 0, y: 0, pitch: 0, np: 0, sq: 0, open: 0 }, 'io']] },
      special: { ...drink, dur: 2.0, keys: [[0.5, { y: -0.05, sq: -0.05, np: 8, glow: 0.6 }, 'out'], [0.95, { y: 0.03, sq: 0.06, pitch: -8, np: -10, hp: -10, open: 0.9, glow: 1.4 }, 'back'], [1.4, { np: -6, open: 0.4, glow: 1 }], [2.0, { y: 0, sq: 0, pitch: 0, np: 0, hp: 0, open: 0, glow: 0 }]] },
      sleep: { dur: 2.0, hold: true, blend: 0.5, mood: 'closed', slow: 0.45, keys: [[0.7, { np: -7, hp: -7, open: 0.7 }], [1.1, { open: 0 }], [2.0, { y: -0.05, np: 8, hp: 10, hr: 7, sq: -0.04 }]] } },
    idles: { puff, rock: { ...rock, keys: rock.keys.map(([t, p]) => [t, Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v * 0.55]))]) }, scratch: null, shake: null } },
};
