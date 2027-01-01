// ONLY TO FIGHT: the Shearlynx. A lynx that a gardener clipped out of box, grown wild; the blades of the shears are its claws.
// Its shape: art/sky/forge/made/shearlynx.py. blow_<id>: 0 the sign begins, 1 it lands, after that seconds. Channels: _move.js.
const LOW = { y: -.14, pitch: 7, np: 10, hp: -14, ear: -24 };
export default {
  stern: true, many: true,
  grown: {
    gait: { type: 'quad', stride: 1.15, bob: .9, lift: 1.3, bound: true }, stance: { y: -.03, np: 6, hp: -4 }, breath: .4, loose: { tail2: { stiff: 2.2, drag: .16, weight: .04, wind: .2, max: 26 }, tail3: { stiff: 1.8, drag: .16, weight: .04, wind: .3, max: 34 } },
    do: {
      // It sits up on its hind legs and opens both pairs of blades, wide; snip, snip in the air; then they cross.
      blow_shearcross: { dur: 2.1, at: 1, mood: 'keen', keys: [[.25, { y: -.05, pitch: -14, np: 8, glow: .5 }, 'out'], [.5, { y: .04, pitch: -32, np: 16, hp: 10, fy: .30, fz: .10, fx: .16, fp: -50, glow: 1, open: .4 }, 'io'], [.62, { fx: .04 }, 'snap'], [.7, { fx: .18 }, 'out'], [.8, { fx: .04 }, 'snap'], [.92, { fx: .24, fy: .36, pitch: -38, open: .8, glow: 1.6 }, 'out'],
        [1, { y: -.10, pitch: 10, np: 8, hp: -8, fy: .10, fz: .30, fx: -.10, fp: 10, open: 1.1 }, 'snap'], [1.25, { y: -.12, pitch: 12, fy: 0, fz: .14, fx: -.04, fp: 0, open: .3, glow: .3 }, 'out'], [1.6, { y: -.06, fx: 0, fz: 0, np: 12 }], [2.1, {}, 'io']] },
      // Flat on the ground it is a low hedge; only its hindquarters move from side to side. Then it is above you.
      blow_hedgepounce: { dur: 2, at: 1, mood: 'keen', keys: [[.25, { ...LOW, glow: .4 }, 'out'], [.5, { ...LOW, y: -.18, hx: .03, lean: 4, tail: 20, taily: 20 }, 'io'], [.62, { lean: -4, taily: -20 }], [.72, { lean: 4, taily: 20, glow: 1.2 }], [.8, { ...LOW, y: -.20, z: -.06, lean: 0, taily: 0 }, 'in'], [.9, { y: .10, z: .06, pitch: -18, np: -8, hp: -6, fy: .16, fz: .24, fp: -36, hz: -.24, hfy: .06, open: 1, glow: 1.6 }, 'out'],
        [1, { y: -.13, z: .03, pitch: 13, np: 14, hp: -4, fy: 0, fz: .14, fp: 6, hz: .04, hfy: 0, open: .3, glow: .6 }, 'in'], [1.3, { y: -.09, pitch: 8, np: 18, hp: 8, fz: .05 }, 'out'], [1.6, { np: 10, hr: 10 }], [2, {}, 'io']] },
      call: { dur: 1.5, at: .45, mood: 'keen', keys: [[.3, { ...LOW }, 'out'], [.5, { y: -.04, np: -14, hp: -18, ear: -40, open: 1.3, glow: 1.2, bend: 10 }, 'snap'], [1, { hr: 12, open: 1.1 }], [1.5, {}, 'io']] },
      look: { dur: 1.9, mood: 'keen', keys: [[.3, { np: -14, hp: 4, ear: 14, glow: .5 }, 'snap'], [.8, { hy: 30, ear: 20 }], [1.3, { hy: -30 }], [1.9, {}, 'io']] },
      eat: { dur: 2.4, mood: 'keen', keys: [[.4, { fry: .22, frz: .10, frp: -40, np: 18, hp: 20 }, 'io'], [.7, { hr: 10, np: 22 }], [1, { hr: -6, np: 14 }], [1.3, { hr: 10, np: 22 }], [1.7, { fry: 0, frz: 0, frp: 0 }], [2.4, {}, 'io']] }, // it whets a blade on its teeth
      sit: { dur: .9, hold: true, mood: 'closed', keys: [[.9, { y: -.26, np: 16, hp: 6, fz: .14, hz: .08, ear: -8, glow: -.6 }, 'io']] },
      wake: { dur: .8, mood: 'keen', keys: [[.2, { y: -.16, np: -16, ear: 30, glow: 1, open: .4 }, 'snap'], [.8, {}, 'io']] },
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -8, lean: 9, np: -12, hr: 16, ear: -40, y: -.04, open: .8 }, 'snap'], [.42, {}, 'out']] },
      faint: { dur: 1.2, hold: true, blend: .06, mood: 'closed', keys: [[.15, { pitch: -14, np: -22, hp: -18, ear: -40, open: 1.2, glow: 1.4 }, 'snap'], [.5, { y: -.18, pitch: 8, lean: 16, np: 20, open: .4, glow: -.4 }, 'in'], [.9, { y: -.34, lean: 48, np: 20, hp: 18, open: .1, glow: -1.4 }, 'in'], [1.2, { y: -.33, lean: 52, glow: -2 }, 'out']] },
    },
    idles: { shake: { dur: 1, mood: 'keen', keys: [[.1, { lean: -6, hr: 14 }], [.22, { lean: 6, hr: -14 }], [.34, { lean: -5, hr: 10 }], [1, {}]] }, stretch: { dur: 2.2, mood: 'keen', keys: [[.7, { y: -.12, pitch: 14, fz: .22, np: -18, open: .6 }, 'io'], [1.2, { fz: .24, open: .9 }], [2.2, {}, 'io']] } },
  },
};
