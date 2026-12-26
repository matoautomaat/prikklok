// ECHO ISLES: the Gongback, a great crab with a gate house on its back (The Living World, page 13). What is special about it; all numbers:
// _move.js (channels), _acts.js (crab). Its shape and paint: art/sky/forge/gongback.py. Not in rules/species.js yet: it has no fight rules.
// `alp` = the big claw comes down in front (0 = up, as it stands), `ale` minus = its elbow goes along, `als` = it leans to the house;
// `earo` plus = the finger of the big claw shuts on its own gong. `arp` = the small claw goes up. The open joint is the red elbow of pl2.
const stiff = { stiff: 6, drag: 0.14, g: 0, wind: 0, max: 2 };
const down = { alp: 42, ale: -56, als: 4, arp: 19 }, up = { alp: 0, ale: 0, als: 0, arp: 0 };                    // the claw flat on the ground, the gong under it
const bow = { dur: 2.6, hold: true, blend: 0.4, mood: 'closed', slow: 0.5, keys: [[0.8, { y: -0.03, hp: 4, alp: 12, ale: -14 }], [1.8, { y: -0.13, pitch: 5, alp: 38, ale: -52, als: 8, arp: 27, hp: 8 }, 'io'], [2.6, { y: -0.14, lean: -3, alp: 40, ale: -55, earo: -6 }]] };
const tap = { dur: 1.7, at: 0.5, mood: 'keen', keys: [[0.3, { als: 5, alp: -7, earo: -20 }, 'io'], [0.5, { als: 13, earo: 7, sq: -0.015 }, 'in'], [0.72, { als: 5, earo: -18, sq: 0 }, 'out'], [0.95, { als: 13, earo: 7, sq: -0.015 }, 'in'], [1.2, { als: 6, earo: 0, sq: 0 }], [1.7, { als: 0, alp: 0, earo: 0 }]] };
const slam = { dur: 2.6, at: 0.95, mood: 'keen', keys: [[0.25, { alp: -8, y: -0.02, sq: -0.02 }, 'out'], [0.7, { alp: -17, ale: 10, pitch: -8, y: 0.03, als: -6, open: 0.6, glow: 0.4 }, 'io'], [0.95, { ...down, pitch: 7, y: -0.05, sq: -0.04, open: 1.1, glow: 0.9 }, 'in'], [1.1, { alp: 39, y: -0.035, sq: 0 }, 'out'], [1.9, { ...down, pitch: 5, y: -0.04, open: 0.3, glow: 0.7 }], [2.6, { ...up, pitch: 0, y: 0, open: 0, glow: 0 }, 'io']] };
const do_ = {
  tap, special: slam, sit: bow, bow, faint: { ...bow, mood: 'worried' }, sleep: { ...bow, slow: 0.35 },
  attack: { dur: 1.1, at: 0.45, mood: 'keen', keys: [[0.25, { yaw: 12, arp: 20, ars: 14, y: -0.02 }, 'io'], [0.45, { yaw: -14, arp: 8, ars: -16, fwd: 0.07, earo: 4 }, 'in'], [0.65, { yaw: -11, ars: -8 }, 'out'], [1.1, { yaw: 0, arp: 0, ars: 0, y: 0, fwd: 0, earo: 0 }]] },
  roar: { dur: 2, at: 0.6, mood: 'keen', keys: [[0.4, { y: -0.05, hp: 5, sq: -0.03 }, 'io'], [0.62, { y: 0.04, pitch: -10, hp: -8, open: 1.5, arp: 26, ars: 10, glow: 1, sq: 0.03 }, 'out'], [0.95, { lean: 3, open: 1.3 }], [1.3, { lean: -3, open: 1.5 }], [2, { y: 0, pitch: 0, hp: 0, open: 0, arp: 0, ars: 0, glow: 0, lean: 0, sq: 0 }]] },
  open: { dur: 2.2, loop: [0.8, 2.2], blend: 0.2, mood: 'worried', keys: [[0.4, { ...down, y: -0.06, pitch: 6, lean: 4, open: 0.5, glow: 1 }, 'in'], [0.8, { alp: 40, lean: 4 }], [1.5, { alp: 38, lean: 3, open: 0.8, glow: 1.3 }], [2.2, { alp: 40, lean: 4, open: 0.5, glow: 1 }]] },
  hit: { dur: 0.6, mood: 'worried', keys: [[0.08, { fwd: -0.03, pitch: -5, als: -6, hr: 5, sq: -0.02, glow: 0.4 }, 'snap'], [0.26, { als: 3, pitch: 2 }], [0.6, { fwd: 0, pitch: 0, als: 0, hr: 0, sq: 0, glow: 0 }, 'out']] },
  happy: { dur: 2, at: 0.6, mood: 'happy', keys: [[0.4, { lean: 4, als: 10, earo: 6 }], [0.8, { lean: -4, als: 0, earo: -14 }], [1.2, { lean: 4, als: 10, earo: 6 }], [2, { lean: 0, als: 0, earo: 0 }]] },
  hop: { dur: 0.9, at: 0.5, keys: [[0.3, { y: -0.05, sq: -0.02 }], [0.5, { up: 0.05, y: 0.02 }, 'out'], [0.62, { up: 0, y: -0.05 }, 'in'], [0.9, { y: 0, sq: 0 }]] },
};
do_.call = do_.roar;
const look = { dur: 4.6, keys: [[1, { yaw: 7, lean: 2, als: -4 }], [2.2, { yaw: 8, open: 0.2 }], [3.4, { yaw: -7, lean: -2, als: 4, open: 0 }], [4.6, { yaw: 0, lean: 0, als: 0 }]] };
const snip = { dur: 2.2, keys: [[0.5, { arp: 14, ars: 6, earo: 12 }], [0.7, { earo: -5 }, 'in'], [0.95, { earo: 12 }], [1.15, { earo: -5 }, 'in'], [2.2, { arp: 0, ars: 0, earo: 0 }]] };
export default {
  acts: 'crab', glow: 0.55, flicker: 0.1, breath: 0.18, puff: 0.4, arm: [-1, 1], loose: { ear_l: false, ear_r: false, x_house: stiff },
  grown: { gait: { type: 'crab', stride: 0.9, bob: 0.8, lift: 1 }, face: { gaze: 0.04, line: 0.05, dark: '#10121f' }, do: do_, idles: { sniff: null, shake: null, scratch: null, polish: null, wave: null, look, snip } },
};
