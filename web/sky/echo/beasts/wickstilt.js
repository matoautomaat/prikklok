// THE DEMON CASTLE: the Cage Stilter. Its shape and paint: art/sky/forge/made/wickstilt.py; what it does: combat/rt_castle.js. Channels: _move.js.
// Two iron poles for legs, a third in its right hand (x_club on pr3), a cage with fire where the head should be. blow_<id>: 0 the sign begins, 1 it lands.
// Long steps, and it hangs still between them: that is in the rules (its pace), so the feet follow by themselves.
export default {
  both: true, // the robe is one sheet
  horde: true,
  grown: {
    gait: { stride: 1.35, lean: 1.2, arms: .5, bob: 1.6 }, stance: { bend: 9, np: 8, hp: -8, ale: 10, are: 14, alp: 8 }, glow: .8, flicker: .6, breath: 1.2,
    loose: { x_club: { stiff: 7, drag: .05, g: 0, wind: 0, max: 5 }, x_rag: { stiff: 1.6, drag: .2, wind: .5, max: 32 }, x_chain: { stiff: 1.2, drag: .12, weight: .3, wind: .1, max: 60 } },
    do: {
      // The hook goes back beside it, the cage turns to you; one step and it stabs.
      blow_stab: { dur: 1.7, at: 1, mood: 'keen', keys: [[.4, { yaw: -22, twist: -20, arp: -30, ars: 10, are: -36, alp: 30, ale: 20, hy: 20, glow: .8 }, 'out'], [.85, { yaw: -30, twist: -26, arp: -46, are: -34, z: -.06, hy: 28, glow: 1.4 }, 'io'], [1, { yaw: 8, twist: 22, arp: 8, ars: -6, are: -82, alp: -16, bend: 14, z: .13, hrz: -.04, hlz: .09, hy: 0, glow: 1.2 }, 'in'], [1.2, { z: .12, arp: 8, are: -82, glow: .3 }, 'out'], [1.7, {}, 'io']] },
      // It bows deep, and the burning cage goes round once, low over the floor.
      blow_swing: { dur: 2.1, at: 1, mood: 'keen', keys: [[.35, { y: -.03, bend: -16, twist: -30, lean: -6, np: -14, as: 24, glow: 1.2 }, 'out'], [.8, { y: -.05, bend: -8, twist: -44, lean: -12, np: -6, as: 44, glow: 2 }, 'io'], [.9, { bend: 40, twist: -20, np: 30, spin: 0, as: 70 }, 'in'], [1, { y: -.10, bend: 58, twist: 10, lean: 6, np: 34, spin: 180, as: 74, glow: 2 }, 'lin'], [1.12, { bend: 54, spin: 360, glow: 1.4 }, 'out'], [1.4, { bend: 30, np: 10, twist: 6, as: 30, glow: .4 }, 'out'], [2.1, { spin: 360 }, 'io']] },
      // The cage shakes, embers fly out of its lid and come down where you walk.
      blow_drip: { dur: 1.6, at: 1, mood: 'keen', keys: [[.3, { bend: -10, np: -18, hp: -16, als: 26, glow: 1.2 }, 'out'], [.5, { hr: 22, glow: 1.6 }, 'snap'], [.65, { hr: -22 }, 'snap'], [.8, { hr: 18, np: -26, glow: 2 }, 'snap'], [1, { hr: 0, np: 14, hp: 8, bend: 14, y: -.03, glow: 1.2 }, 'in'], [1.6, {}, 'io']] },
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -8, bend: -12, np: -18, hr: 16, twist: 12, as: 18, glow: 1.4 }, 'snap'], [.42, {}, 'out']] },
      // One pole slides away and all of it comes down, the cage last.
      faint: { dur: 1, hold: true, blend: .06, mood: 'closed', keys: [[.14, { pitch: -9, bend: -16, as: 40, np: -20, glow: 1.6 }, 'snap'], [.4, { lean: 14, y: -.10, hrx: .10, as: 60 }, 'in'], [.8, { lean: 46, pitch: 30, y: -.42, bend: 40, np: 40, as: 50, glow: .3 }, 'in'], [1, { lean: 58, pitch: 34, y: -.52, sq: -.25, glow: -.6 }, 'out']] },
      call: { dur: 1.2, at: .5, keys: [[.3, { bend: 14, np: 14, glow: .4 }, 'out'], [.5, { bend: -14, np: -26, hp: -20, arp: 20, als: 46, ale: 30, glow: 2 }, 'snap'], [.8, { hr: 12, glow: 1.6 }], [1.2, {}, 'io']] },
      sit: { dur: .6, hold: true, keys: [[.6, { y: -.10, bend: 24, np: 20, glow: -.3 }, 'out']] },
    },
    idles: { shake: null, stretch: null, tap: null, twitch: { dur: 1.2, keys: [[.1, { hr: 26, hy: 12 }, 'snap'], [.4, { hr: 22 }], [.5, { hr: -10 }, 'snap'], [1.2, {}]] } },
  },
};
