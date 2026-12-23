// ECHO ISLES: Trommo, the little badger with a drum round his belly; grown up Trommelgrom, broad and white-bearded, with a drum on
// each shoulder. They cannot keep their paws still: everything is a rhythm. All numbers: _move.js (channels), _acts.js. Its shape: art/sky/beasts/trommo.py
const loose = { tail1: { stiff: 2.6, drag: 0.2, g: 0.04, max: 16 }, tail2: { stiff: 2.0, drag: 0.18, g: 0.04, max: 24 }, ear_l: { stiff: 5, max: 10 }, ear_r: { stiff: 5, max: 10 } };
const mouth = { color: '#5A2436', tongue: '#EE9A94' };
// beats: [seconds, left or right]; up = the paw in the air, on = the paw on the drum; between two beats it lifts again
function beat(list, { up, on, end, dur, mood = 'happy', at, bob = 0.03, more = {} }) {
  const keys = [[0.22, { ...up, ...more }, 'out']];
  for (const [t, s] of list) { const o = s === 'l' ? ['al', 'ar'] : ['ar', 'al'], hit = {}, lift = {}; for (const k in on) { hit[o[0] + k[1]] = on[k]; lift[o[0] + k[1]] = up[k]; } keys.push([t, { ...hit, y: -bob, hr: s === 'l' ? 7 : -7 }, 'in'], [t + 0.09, { ...lift, y: bob * 0.4 }, 'out']); }
  keys.push([dur, { ap: 0, as: 0, ae: 0, y: 0, hr: 0, ...Object.fromEntries(Object.keys(more).map(k => [k, 0])), ...end }]); return { dur, mood, at, keys };
}
const belly = { up: { ap: 84, as: -6, ae: 26 }, on: { ap: 58, as: -30, ae: 2 } }, high = { up: { ap: 104, as: 84, ae: 48 }, on: { ap: 95, as: 62, ae: 82 } }; // young: over the edge of his belly drum; grown: arms wide, on the skins of the drums on his shoulders
const run = (t, n, d) => Array.from({ length: n }, (_, i) => [t + i * d, i % 2 ? 'r' : 'l']);
const listen = { dur: 2.4, keys: [[0.3, { hy: 26, hr: 14, np: 4, earl: 14, y: -0.02 }, 'snap'], [0.8, { hy: 28, hr: 16 }], [1.0, { hr: 6, y: -0.05 }], [1.15, { hr: 15, y: -0.02 }], [1.35, { hr: 6, y: -0.05 }], [1.5, { hr: 15, y: -0.02 }], [2.4, { hy: 0, hr: 0, np: 0, earl: 0, y: 0 }]] }; // hears a rhythm far away and nods along
export default {
  young: { acts: 'two', gait: { type: 'two', stride: 0.92, bob: 1.5, lean: 1.4, arms: 0.8 }, face: { gaze: 0.14, line: 0.08, mouth: { at: [0, 0.704, 0.262], w: 0.075, h: 0.048, deep: 0.09, up: 6, ...mouth } }, loose,
    do: {
      call: beat([...run(0.42, 2, 0.2), [0.86, 'l'], [0.96, 'r'], [1.06, 'l']], { ...belly, dur: 1.6, at: 0.42, mood: 'closed', more: { np: -10, hp: -8, open: 0.8 } }), // tam, tam, tatata
      attack: { dur: 1.0, at: 0.46, mood: 'keen', keys: [[0.24, { fwd: -0.2, y: -0.07, pitch: -10, bend: -8, ap: -24, as: 24, sq: -0.05 }, 'out'], [0.46, { fwd: 0.8, up: 0.14, y: 0.02, pitch: 10, bend: -10, ap: -34, as: 34, np: -6, sq: 0.06, open: 0.6 }, 'in'], [0.58, { fwd: 0.55, up: 0.04, pitch: -8, sq: -0.07, bend: 0 }, 'out'], [0.74, { fwd: 0.4, up: 0, y: -0.04, pitch: 0, sq: 0.02 }], [1.0, { fwd: 0, y: 0, ap: 0, as: 0, np: 0, sq: 0, open: 0 }, 'io']] }, // bumps with the drum in front
      special: beat([...run(0.36, 6, 0.09), [1.0, 'l'], [1.0, 'r']], { ...belly, dur: 1.7, at: 1.0, mood: 'keen', bob: 0.04, more: { bend: 6, np: 8 } }),
      sleep: { dur: 1.7, hold: true, blend: 0.4, mood: 'closed', slow: 0.5, keys: [[0.7, { y: -0.08, np: 8, hp: 6, open: 0.5, hz: 0.08 }], [1.1, { open: 0 }], [1.7, { y: -0.14, pitch: -6, bend: 5, np: 14, hp: 14, hr: 9, hz: 0.15, hx: 0.03, hfp: -12, ap: 34, as: -8, ae: 30, sq: -0.03 }]] }, // both paws on his drum
      sit: { dur: 0.8, hold: true, blend: 0.25, keys: [[0.4, { y: -0.09, pitch: 5, hz: 0.09, ap: 10 }], [0.8, { y: -0.13, pitch: -6, hz: 0.15, hx: 0.03, hfp: -14, ap: 34, ae: 26, as: 2 }, 'out']] } },
    idles: { roll: beat([...run(0.5, 4, 0.22), ...run(1.4, 5, 0.12), [2.2, 'l'], [2.2, 'r']], { ...belly, dur: 2.9 }), listen, tap: null } },
  grown: { acts: 'two', gait: { type: 'two', stride: 0.98, bob: 1.0, lean: 1.2, arms: 0.6 }, stance: { lid: 0.16 }, face: { gaze: 0.12, line: 0.09, mouth: { at: [0, 0.785, 0.228], w: 0.052, h: 0.036, deep: 0.08, up: 6, ...mouth } }, loose: { ...loose, x_ends: { stiff: 2.2, drag: 0.18, g: 0.08, wind: 0.3, max: 16 } },
    do: {
      call: beat([[0.45, 'l'], [0.45, 'r'], [0.8, 'l'], [0.98, 'r'], [1.16, 'l'], [1.16, 'r']], { ...high, dur: 1.8, at: 0.45, mood: 'closed', bob: 0.02, more: { np: -8, hp: -8, open: 0.9 } }),
      attack: { dur: 1.15, at: 0.52, mood: 'keen', keys: [[0.32, { fwd: -0.1, y: 0.02, pitch: -8, bend: -14, ap: 150, as: 10, ae: 30, np: -6, sq: 0.03 }, 'out'], [0.52, { fwd: 0.5, y: -0.10, pitch: 14, bend: 24, ap: 52, as: 4, ae: 10, np: -10, sq: -0.05, open: 0.8 }, 'in'], [0.7, { y: -0.08, bend: 20 }, 'out'], [1.15, { fwd: 0, y: 0, pitch: 0, bend: 0, ap: 0, as: 0, ae: 0, np: 0, sq: 0, open: 0 }, 'io']] }, // both fists down
      special: beat([...run(0.4, 6, 0.1), [1.1, 'l'], [1.1, 'r']], { ...high, dur: 1.9, at: 1.1, mood: 'keen', bob: 0.03, more: { bend: -5, np: 6 } }),
      sleep: { dur: 1.9, hold: true, blend: 0.5, mood: 'closed', slow: 0.45, keys: [[0.7, { y: -0.10, np: 8, hp: 6, open: 0.6, hz: 0.08 }], [1.1, { open: 0 }], [1.9, { y: -0.20, pitch: -4, bend: 10, np: 14, hp: 16, hr: 7, hz: 0.17, hx: 0.04, hfp: -12, ap: 22, ae: 30, sq: -0.02 }]] } },
    idles: { drums: beat([...run(0.5, 4, 0.26), [1.7, 'l'], [1.7, 'r']], { ...high, dur: 2.5, bob: 0.02 }), listen, tap: null } },
};
