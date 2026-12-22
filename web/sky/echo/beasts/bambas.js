// ECHO ISLES: Bambas, the bamboo rabbit; grown up Bambazar, who stands on two legs and kicks. What is special about it; all
// numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/bambas.py
export default {
  young: {
    gait: { stride: 1.05, bob: 1.1 },
    loose: { ear_l: { stiff: 3.4, drag: 0.2, wind: 0.3, max: 26 }, ear_r: { stiff: 3.4, drag: 0.2, wind: 0.3, max: 26 }, ear_l2: { stiff: 1.9, drag: 0.15, wind: 0.6, max: 34 }, ear_r2: { stiff: 1.9, drag: 0.15, wind: 0.6, max: 34 }, tail1: { stiff: 3, max: 24 }, tail2: { stiff: 2.4, max: 30 } },
    do: {
      attack: { dur: 1.0, at: 0.42, mood: 'keen', keys: [[0.22, { fwd: -0.26, y: -0.16, pitch: 5, sq: -0.09, ear: -24, hp: 10 }, 'out'], [0.42, { fwd: 1.1, up: 0.34, y: 0.02, pitch: -16, sq: 0.08, ear: -36, hz: 0.24, hfp: -30, fy: 0.08, hp: 6 }, 'in'], [0.55, { fwd: 0.95, up: 0.14, pitch: -4, sq: 0.02, ear: 10 }, 'out'], [0.7, { up: 0, y: -0.12, sq: -0.1, pitch: 0, hz: 0, hfp: 0, fy: 0, ear: 16 }, 'in'], [1.0, { fwd: 0, y: 0, sq: 0, ear: 0, hp: 0 }, 'io']] },
      special: { dur: 1.7, at: 1.0, mood: 'keen', keys: [[0.35, { y: -0.14, np: 14, hp: 10, ear: 22, glow: 0.4, sq: -0.06 }, 'out'], [0.65, { up: 0.4, spin: 180, ear: -20, earo: 16, glow: 1, y: 0, np: 0, hp: 0, sq: 0.08, fy: 0.06, hfy: 0.04 }, 'out'], [1.0, { up: 0.34, spin: 540, earo: 26, glow: 1.4 }, 'lin'], [1.25, { up: 0, spin: 720, y: -0.13, sq: -0.1, earo: 0, ear: 16, glow: 0.4, fy: 0, hfy: 0 }, 'in'], [1.7, { spin: 720, y: 0, sq: 0, ear: 0, glow: 0 }, 'back']] },
    },
    idles: { listen: { dur: 1.9, keys: [[0.25, { np: -16, hp: -6, y: 0.03, earl: 18, earr: -10, sq: 0.03 }, 'snap'], [0.8, { hy: 22, earl: -8, earr: 20 }], [1.2, { hy: -14, earl: 16, earr: 4 }], [1.9, { np: 0, hp: 0, y: 0, hy: 0, earl: 0, earr: 0, sq: 0 }]] } },
  },
  grown: {
    gait: { stride: 1.05, lean: 1.1, arms: 0.8 }, stance: { ale: 22, als: 4 },
    loose: { ear_l: { stiff: 4, drag: 0.22, max: 18 }, ear_r: { stiff: 4, drag: 0.22, max: 18 }, ear_l2: { stiff: 2.4, drag: 0.16, wind: 0.5, max: 26 }, ear_r2: { stiff: 2.4, drag: 0.16, wind: 0.5, max: 26 }, tail1: { stiff: 2.6, max: 26 }, tail2: { stiff: 2, max: 30 }, tail3: { stiff: 1.7, max: 34 } },
    do: { // a turning kick
      attack: { dur: 1.05, at: 0.44, mood: 'keen', keys: [[0.22, { fwd: -0.12, y: -0.1, pitch: 6, twist: -34, yaw: -20, ap: 26, ae: 50, sq: -0.05, ear: -12 }, 'out'], [0.44, { fwd: 0.5, up: 0.16, y: 0.02, yaw: 34, twist: 24, pitch: -20, hrz: 0.4, hry: 0.34, hrp: -50, alp: -40, arp: 30, sq: 0.04, ear: -26, tail: 26 }, 'in'], [0.58, { fwd: 0.52, up: 0.05, yaw: 48, hrz: 0.3, hry: 0.3 }, 'out'], [0.76, { fwd: 0.4, up: 0, y: -0.07, yaw: 10, twist: 0, pitch: 6, hrz: 0, hry: 0, hrp: 0, ap: 10, sq: -0.05, ear: 12 }, 'in'], [1.05, { fwd: 0, y: 0, yaw: 0, pitch: 0, ap: 0, ae: 0, sq: 0, ear: 0, tail: 0 }, 'io']] },
      special: { dur: 1.9, at: 1.1, mood: 'keen', keys: [[0.4, { y: -0.12, bend: 16, ap: 30, ae: 80, np: 12, glow: 0.5, sq: -0.06 }, 'out'], [0.7, { up: 0.42, bend: -10, spin: 180, as: 80, ap: 0, ae: 10, np: -8, sq: 0.07, glow: 1.2, hfy: 0.08, hfp: 30 }, 'out'], [1.1, { up: 0.4, spin: 720, as: 88, glow: 1.6 }, 'lin'], [1.35, { up: 0, spin: 1080, y: -0.12, bend: 14, as: 20, sq: -0.07, glow: 0.4, hfy: 0, hfp: 0 }, 'in'], [1.9, { spin: 1080, y: 0, bend: 0, as: 0, ae: 0, np: 0, sq: 0, glow: 0 }, 'back']] },
    },
  },
};
