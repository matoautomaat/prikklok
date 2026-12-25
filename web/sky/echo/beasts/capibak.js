// ECHO ISLES: Capibak, the capybara who is as calm as a brick; grown up Capibarricade, a piece of old garden wall on four feet. They
// do everything slowly and never look worried. All numbers: _move.js (channels), _acts.js. Its shape: art/sky/beasts/capibak.py
const brick = { stiff: 7, drag: 0.3, g: 0, wind: 0, max: 3.2 }, ears = { ear_l: { stiff: 5, max: 12 }, ear_r: { stiff: 5, max: 12 } }; // every brick lies loose in its bed: they tick one after another
const mouth = { color: '#5A2A2E', tongue: '#E79A8E' };
// chews sideways, slowly, and looks at nothing
const chew = { dur: 4.2, keys: [[0.5, { np: 3, hp: 2 }], ...[0, 1, 2, 3, 4, 5].flatMap(i => [[0.8 + i * 0.46, { hr: 3.2, hy: 1.5, open: 0.22 }], [1.03 + i * 0.46, { hr: -2.4, hy: -1.5, open: 0.02 }]]), [3.7, { hr: 0, hy: 0, open: 0, lid: 0.45 }], [4.2, { np: 0, hp: 0, lid: 0 }]] };
// sinks into himself for a while, eyes almost shut: this is happiness
const doze = { dur: 5.0, keys: [[1.0, { lid: 0.55, y: -0.025, np: 5 }], [2.4, { lid: 0.62, np: 9, hp: 4, y: -0.03 }], [2.9, { np: 11, hp: 6 }], [3.15, { lid: 0.1, np: -3, hp: -3, ear: 10 }, 'snap'], [3.6, { lid: 0.12, hy: 14 }], [4.2, { hy: -12, lid: 0.25 }], [5.0, { hy: 0, np: 0, hp: 0, y: 0, lid: 0, ear: 0 }]] };
// looks round at the wall on his back, stone by stone, and finds that it is good
const inspect = { dur: 3.4, keys: [[0.6, { ny: 22, hy: 34, hr: -7, bend: -2, twist: 7 }], [1.2, { hy: 38, hp: -5 }], [1.5, { hp: 3 }], [1.8, { hp: -4 }], [2.4, { hy: 34, lid: 0.5 }], [2.7, { lid: 0.1, hp: 5 }], [3.4, { ny: 0, hy: 0, hr: 0, hp: 0, twist: 0, bend: 0, lid: 0 }]] };
const push = (k, w) => ({ dur: 1.25, at: 0.52, mood: 'keen', keys: [[0.34, { fwd: -0.26, y: -0.05, np: 14, hp: 10, pitch: 3, sq: -0.05, hz: 0.04, ear: -16 }, 'out'], [0.52, { fwd: 0.62 * k, y: -0.03, pitch: 2, np: 16, hp: 8, sq: 0.05, fz: 0.10, hz: -0.12 }, 'in'], [0.62, { fwd: 0.56 * k, pitch: -5 * w, sq: -0.06, y: -0.05 }, 'out'], [0.8, { fwd: 0.5 * k, pitch: 0, sq: 0.02, fz: 0, hz: 0 }], [1.25, { fwd: 0, y: 0, np: 0, hp: 0, sq: 0, ear: 0 }, 'io']] }); // one short push with all of the wall behind it
const call = (k) => ({ dur: 1.9, at: 0.45, mood: 'closed', keys: [[0.28, { np: 6, hp: 5, y: -0.03, sq: -0.03 }, 'out'], [0.5, { np: -9 * k, hp: -10 * k, open: 0.8, sq: 0.03, ear: -8 }, 'io'], [0.95, { np: -10 * k, hp: -12 * k, open: 0.65, hr: 4 }], [1.3, { open: 0.2, hr: 0, hp: -6 }], [1.9, { np: 0, hp: 0, open: 0, y: 0, sq: 0, ear: 0 }]] });
const happy = (h) => ({ dur: 2.1, at: 0.34, mood: 'happy', keys: [[0.18, { y: -0.07, sq: -0.07, ear: 10 }, 'out'], [0.34, { up: h, sq: 0.05, y: 0.01, ear: -18, fy: 0.05, hfy: 0.05, hp: -6 }, 'out'], [0.5, { up: 0, y: -0.07, sq: -0.08, fy: 0, hfy: 0, ear: 12 }, 'in'], [0.7, { y: 0, sq: 0.02, hp: 0, ear: 0 }, 'back'], [1.05, { hy: 30, ny: 10, hr: -4 }], [1.35, { hy: 30 }], [1.65, { hy: -24, ny: -8 }], [2.1, { hy: 0, ny: 0, hr: 0, sq: 0 }]] }); // a small hop with four feet at once; then he looks whether anybody saw it
const wall = { dur: 1.8, at: 0.85, mood: 'closed', keys: [[0.4, { up: 0.06, y: 0.03, sq: 0.05, pitch: -6, np: -6, fy: 0.07, glow: 0.3 }, 'out'], [0.62, { up: 0, y: -0.06, pitch: 1, fy: 0, sq: -0.07, np: 6, hp: 4, fx: 0.03, hx: 0.03 }, 'in'], [0.85, { y: -0.05, sq: 0.0, glow: 1, np: 4 }, 'back'], [1.35, { y: -0.05, glow: 0.8, lid: 0.3 }], [1.8, { y: 0, np: 0, hp: 0, glow: 0, sq: 0, fx: 0, hx: 0, lid: 0 }]] }; // plants four feet, and there he stands
export default {
  young: { gait: { stride: 0.86, bob: 0.75, lift: 0.85, bound: false }, stance: { lid: 0.08 }, breath: 0.32, face: { gaze: 0.08, line: 0.07, mouth: { at: [0, 0.232, 0.359], w: 0.047, h: 0.025, deep: 0.053, up: 4, ...mouth } }, loose: { ...ears, x_t0: brick, x_t1: { ...brick, stiff: 6 }, x_t2: { ...brick, stiff: 5.2 }, x_leaf: { stiff: 1.6, drag: 0.14, g: 0.01, wind: 0.8, max: 24 } },
    do: { call: call(1), attack: push(1, 1), special: wall, happy: happy(0.16),
      sit: { dur: 0.9, hold: true, blend: 0.3, keys: [[0.9, { y: -0.075, pitch: -11, np: 5, hp: 5, hz: 0.07, lid: 0.12 }, 'io']] },
      sleep: { dur: 1.9, hold: true, blend: 0.5, mood: 'closed', slow: 0.45, keys: [[0.8, { y: -0.07, np: 6, hp: 4 }], [1.9, { y: -0.150, np: 15, hp: 6, fz: 0.05, hz: 0.03, ear: -12, sq: -0.02 }, 'io']] } }, // legs in, chin down: a low wall in the grass
    idles: { chew, doze, inspect, shake: null, scratch: null } },
  grown: { gait: { stride: 0.8, bob: 0.6, lift: 0.7, bound: false }, stance: { lid: 0.18 }, breath: 0.26, face: { gaze: 0.07, line: 0.08, mouth: { at: [0, 0.369, 0.911], w: 0.081, h: 0.045, deep: 0.107, up: 4, ...mouth } }, loose: { ...ears, x_pot: { stiff: 4.5, drag: 0.2, g: 0.01, wind: 0.1, max: 4 } },
    do: { call: call(0.9), attack: push(0.85, 0.7), special: wall, happy: happy(0.09),
      sit: { dur: 1.0, hold: true, blend: 0.3, keys: [[1.0, { y: -0.06, pitch: -7, np: 4, hp: 4, hz: 0.05, lid: 0.1 }, 'io']] },
      sleep: { dur: 2.2, hold: true, blend: 0.6, mood: 'closed', slow: 0.4, keys: [[1.0, { y: -0.05, np: 5, hp: 4 }], [2.2, { y: -0.115, np: 13, hp: 6, fz: 0.05, hz: 0.03, ear: -10, sq: -0.02 }, 'io']] } },
    idles: { chew, doze, inspect: { ...inspect, dur: 4.2 }, shake: null, scratch: null } },
};
