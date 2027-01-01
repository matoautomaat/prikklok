// ONLY TO FIGHT: the Shroudwing of the haunted garden. A moth as wide as a door, its wings old funeral cloth with a pale eye on each. It hangs in the air and makes no sound.
// Its shape: art/sky/forge/made/shroudwing.py. blow_<id>: 0 the sign begins, 1 it lands, after that seconds. Channels: _move.js. No walking legs.
const rag = (stiff, max) => ({ stiff, drag: .2, wind: .35, weight: .04, max });
export default {
  stern: true, many: true, both: true, // the wings are flat
  grown: {
    gait: { type: 'float', flap: 1, beat: 1.25, glide: .4, stand: .9 }, stance: { up: .14, pitch: -6, hp: 6 }, glow: .5, breath: 1,
    loose: { wl3: rag(3, 24), wr3: rag(3, 24), vl1: rag(2.2, 26), vr1: rag(2.2, 26), x_rib_l: rag(1.2, 46), x_rib_r: rag(1.2, 46), x_feel_l: rag(2, 22), x_feel_r: rag(2, 22), tail2: rag(2.2, 16), tail3: rag(1.8, 22) },
    do: {
      // Both wings go far back and stay there, all four eyes at you; then they shut in front of it.
      blow_shroudsweep: { dur: 2.1, at: 1, mood: 'keen', keys: [[.25, { up: .08, z: -.07, pitch: -14, w: 30, wt: -16, glow: .7 }, 'out'], [.55, { up: .15, z: -.13, pitch: -24, w: 62, wt: -34, np: -10, hp: -8, glow: 1.4 }, 'io'], [.88, { up: .16, z: -.14, pitch: -26, w: 66, wt: -38, glow: 1.9 }],
        [1, { up: -.10, z: .15, pitch: 20, w: -48, wt: 36, np: 12, hp: -8, glow: 1.3 }, 'snap'], [1.25, { up: -.12, z: .08, pitch: 12, w: -30, wt: 14, glow: .4 }, 'out'], [1.6, { up: -.04, z: 0, pitch: 2, w: 26, wt: 0 }, 'io'], [2.1, {}, 'io']] },
      // It rises and trembles, faster and faster; then one great beat and the dust rolls over the ground.
      blow_duskdust: { dur: 2.2, at: 1, mood: 'keen', keys: [[.2, { up: .14, pitch: -10, bend: 12, w: 12, glow: .5 }, 'out'], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [.28 + i * .075, { w: i % 2 ? 4 : 32, up: .18 + i * .015, glow: .7 + i * .15 }]), [.9, { w: 70, up: .34, pitch: -22, bend: -8, np: -14, glow: 2 }, 'out'],
        [1, { w: -44, up: .10, pitch: 17, bend: 14, np: 12, wt: 14, glow: 1.5 }, 'snap'], [1.3, { w: -16, up: .04, pitch: 8, glow: .6 }, 'out'], [1.65, { w: 24, up: -.05, wt: 0, pitch: 0, bend: 0, glow: 0 }, 'io'], [2.2, {}, 'io']] },
      call: { dur: 1.2, at: .4, mood: 'keen', keys: [[.25, { w: -22, bend: 14, np: 12 }, 'out'], [.45, { w: 60, bend: -10, pitch: -18, np: -14, up: .1, glow: 1.6 }, 'snap'], [.75, { w: 52, hr: 8 }], [1.2, {}, 'io']] },
      look: { dur: 1.8, mood: 'keen', keys: [[.3, { np: -8, glow: .5 }, 'snap'], [.7, { hy: 30, hr: 14 }], [1.2, { hy: -30, hr: -14 }], [1.8, {}, 'io']] },
      eat: { dur: 2.2, mood: 'keen', keys: [[.6, { up: -.16, pitch: 20, np: 22, hp: 14 }, 'io'], [1.1, { up: -.18, hr: 8 }], [1.5, { hr: -8 }], [2.2, {}, 'io']] },
      sit: { dur: .9, hold: true, mood: 'closed', keys: [[.9, { up: -.20, w: -30, pitch: 10, np: 12, glow: -.5 }, 'io']] },
      wake: { dur: .8, mood: 'keen', keys: [[.25, { up: 0, w: 54, pitch: -16, glow: 1.2 }, 'snap'], [.8, {}, 'io']] },
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -24, roll: 14, w: 40, hp: 16, up: .07, z: -.06, glow: .9 }, 'snap'], [.18, { pitch: -10, roll: 7, w: 8 }], [.42, {}, 'out']] },
      faint: { dur: 1.3, hold: true, blend: .06, mood: 'closed', keys: [[.15, { up: .12, pitch: -24, w: 62, hp: 16, glow: 1.4 }, 'snap'], [.6, { up: -.22, pitch: 20, w: 18, roll: 14, glow: .1 }, 'io'], [1, { up: -.42, pitch: 42, w: 34, roll: 8, np: 14, glow: -1 }, 'in'], [1.3, { up: -.44, pitch: 46, w: 12, glow: -1.8 }, 'out']] }, // it sinks like a cloth
    },
    idles: { shake: null, stretch: null, tap: null, sniff: null, scratch: null },
  },
};
