// ECHO ISLES: Lumi, the leaping mouse with a lantern on its tail; grown up Lumina, with ears like a butterfly and a row of lanterns.
// What is special about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/lumi.py
// Both stand on two legs and leap; the lanterns swing after them and burn up when they sing or fight.
const lamp = { stiff: 1.0, drag: 0.04, g: 0.6, wind: 0.8, max: 50 }, tail = (stiff, max) => ({ stiff, drag: 0.16, g: 0.03, wind: 0.2, max });
// it takes the lantern to its nose and looks into the light
const peek = { dur: 2.6, keys: [[0.4, { hy: 30, twist: 14, tail: 14, taily: 10, glow: 0.4, np: 4 }], [0.9, { hy: 34, hp: 6, glow: 1.0, hr: 8 }], [1.5, { hy: 32, hr: -5, glow: 0.8 }], [1.9, { hy: 0, twist: 0, y: -0.02, hr: 0, wide: 0.2, glow: 0.5 }], [2.6, { tail: 0, taily: 0, np: 0, hp: 0, y: 0, wide: 0, glow: 0 }]] };
const wash = { dur: 2.2, mood: 'closed', keys: [[0.3, { np: 12, hp: 10, ap: 40, ae: 60, as: -4 }], [0.5, { ap: 56, hr: 6 }], [0.7, { ap: 38, hr: -6 }], [0.9, { ap: 56, hr: 6 }], [1.1, { ap: 38, hr: -6 }], [1.35, { alp: 80, ale: 40, arp: 20, earl: 20, hr: 12 }], [1.6, { alp: 62, earl: 8 }], [2.2, { ap: 0, ae: 0, as: 0, np: 0, hp: 0, hr: 0, earl: 0 }]] };
const sit = y => ({ dur: 0.7, hold: true, blend: 0.25, keys: [[0.35, { y: y * 0.7, pitch: 6 }], [0.7, { y, pitch: -4, bend: 4, ap: 10, ae: 20 }, 'out']] }), sleep = y => ({ dur: 1.6, hold: true, blend: 0.4, mood: 'closed', slow: 0.55, keys: [[0.7, { y: y * 0.7, bend: 8 }], [1.2, { y, pitch: 6, bend: 14, np: 18, hp: 14, ear: -26, earo: 10, ap: 14, ae: 20, taily: 24 }], [1.6, { np: 22, hp: 18, hr: 8 }]] }), faint = y => ({ dur: 1.3, hold: true, blend: 0.3, mood: 'closed', slow: 0.6, keys: [[0.2, { pitch: -8, hp: -14, as: 16 }, 'out'], [0.7, { y: y * 0.8, pitch: 8, hr: 12 }], [1.0, { y, pitch: 12, bend: 20, np: 18, hp: 18, ear: -30, tail: -14, sq: -0.03 }, 'in'], [1.3, { y, np: 22 }]] });
const attack = { dur: 1.1, at: 0.5, mood: 'keen', keys: [[0.22, { fwd: -0.2, y: -0.1, pitch: 10, sq: -0.08, ear: -16 }, 'out'], [0.5, { fwd: 0.95, up: 0.42, y: 0, pitch: -26, hz: 0.24, hfy: 0.08, hfp: -30, ap: 30, sq: 0.06, ear: -24, glow: 0.7 }, 'in'], [0.66, { fwd: 0.85, up: 0.3, pitch: -6, hz: 0.1 }, 'out'], [0.84, { fwd: 0.4, up: 0, y: -0.09, sq: -0.08, pitch: 6, hz: 0, hfy: 0, hfp: 0, ear: 14, glow: 0.2 }, 'in'], [1.1, { fwd: 0, y: 0, sq: 0, pitch: 0, ap: 0, ear: 0, glow: 0 }, 'io']] };
// two leaps, the second one high, with all its light
const special = { dur: 2.1, at: 1.3, mood: 'keen', keys: [[0.25, { y: -0.1, np: 10, hp: 8, glow: 0.5, sq: -0.07 }, 'out'], [0.5, { up: 0.24, y: 0, np: 0, hp: 0, sq: 0.05, tail: 16, glow: 0.8, hfp: 26 }, 'out'], [0.72, { up: 0, y: -0.1, sq: -0.08, hfp: 0, glow: 0.9 }, 'in'], [1.3, { up: 0.75, y: 0, spin: 360, sq: 0.07, as: 60, ap: 20, tail: 34, tailc: 8, ear: -14, earo: 14, hfp: 34, hfy: 0.05, glow: 1.9, open: 0.6 }, 'out'], [1.7, { up: 0, spin: 360, y: -0.1, sq: -0.08, as: 10, hfp: 0, hfy: 0, glow: 0.8 }, 'in'], [2.1, { y: 0, sq: 0, as: 0, ap: 0, tail: 0, tailc: 0, ear: 0, earo: 0, glow: 0, open: 0 }, 'back']] };
export default {
  glow: 0.75, flicker: 0.05,
  young: {
    acts: 'two', gait: { type: 'both', stride: 1.0, bob: 1.25, arms: 0.3 }, do: { attack, special, sit: sit(-0.13), sleep: sleep(-0.17), faint: faint(-0.18) }, idles: { peek, wash, tap: null },
    loose: { ear_l: { stiff: 3.6, drag: 0.2, wind: 0.3, max: 24 }, ear_r: { stiff: 3.6, drag: 0.2, wind: 0.3, max: 24 }, ear_l2: { stiff: 2.4, drag: 0.16, wind: 0.6, max: 26 }, ear_r2: { stiff: 2.4, drag: 0.16, wind: 0.6, max: 26 }, tail1: tail(3.4, 20), tail2: tail(2.8, 24), tail3: tail(2.4, 26), tail4: tail(2, 28), x_glim: lamp },
  },
  grown: {
    gait: { type: 'both', stride: 0.9, bob: 0.9, arms: 0.3 }, arm: [0.5, 0.5], do: { attack, special, sit: sit(-0.12), sleep: sleep(-0.2), faint: faint(-0.24) }, idles: { peek, wash: null, tap: null },
    loose: { ear_l: { stiff: 3, drag: 0.2, wind: 0.4, max: 22 }, ear_r: { stiff: 3, drag: 0.2, wind: 0.4, max: 22 }, ear_l2: { stiff: 2, drag: 0.15, wind: 0.8, max: 26 }, ear_r2: { stiff: 2, drag: 0.15, wind: 0.8, max: 26 }, x_cape_l: { stiff: 1.6, drag: 0.16, g: 0.1, wind: 0.6, max: 24 }, x_cape_r: { stiff: 1.6, drag: 0.16, g: 0.1, wind: 0.6, max: 24 }, tail1: tail(3, 16), tail2: tail(2.6, 20), tail3: tail(2.1, 28), x_glim1: lamp, x_glim2: lamp, x_glim3: lamp },
  },
};
