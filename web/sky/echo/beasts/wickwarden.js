// THE HUNDRED WICKS: the Bell Warden, behind half a temple bell. Its shape: art/sky/beasts/wick_warden.py. The bell hangs on its chest and its left
// arm lies behind it; it walks small and slow. blow_<id>: 0 the sign begins, 1 it lands, after that seconds (combat/rt_demons.js).
export default {
  horde: true, both: true, // the bell is a shell: you see its inside
  grown: {
    gait: { stride: .62, lean: .4, arms: .25, bob: 1.5 }, stance: { y: -.04, bend: 4, alp: 34, als: 4, ale: 40, arp: 22, ars: 2, are: 12, hp: -6 }, glow: .6, flicker: .3, breath: 1.6,
    loose: { x_shield: { stiff: 3.4, drag: .06, weight: .2, wind: 0, max: 9 }, x_apron: { stiff: 2, drag: .2, wind: .1, max: 34 }, x_club: { stiff: 6, drag: .05, wind: 0, max: 8 } },
    do: {
      // It sinks behind the bell, draws back, and runs it into you with all its weight.
      blow_shove: { dur: 2.2, at: 1, mood: 'keen', keys: [[.34, { y: -.12, bend: 16, z: -.12, arp: -30, ars: 40, hp: 6, glow: .8 }, 'out'], [.84, { y: -.17, bend: 10, pitch: -8, z: -.24, arp: -46, ars: 50, hp: 10, glow: 1.8 }, 'io'], [1, { y: -.06, bend: 10, pitch: 16, z: .24, alp: 26, ale: -24, arp: -60, hp: -8, glow: 1.4 }, 'in'], [1.2, { z: .2, pitch: 12, glow: .3 }, 'out'], [2.2, {}, 'io']] },
      // The blow on its own shield: it calls, and shows that the front does not give way.
      block: { dur: .45, mood: 'keen', keys: [[.05, { z: -.05, y: -.04, bend: 5, glow: 1 }, 'snap'], [.45, {}, 'out']] },
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -10, bend: -10, hp: 16, twist: -14, arp: 30, ars: 30, glow: 1 }, 'snap'], [.42, {}, 'out']] },
      faint: { dur: .9, hold: true, blend: .06, mood: 'closed', keys: [[.14, { pitch: -14, bend: -14, arp: 60, ars: 60, hp: -16, glow: 1.6 }, 'snap'], [.55, { y: -.26, pitch: 26, bend: 20, hp: 26, arp: 30, glow: .2 }, 'in'], [.9, { y: -.42, pitch: 62, bend: 24, sq: -.3, glow: -.5 }, 'in']] },
      sit: { dur: .5, hold: true, keys: [[.5, { y: -.2, bend: 26, hp: 20, hr: 10 }, 'out']] },
      call: { dur: 1, at: .45, keys: [[.3, { arp: 20, ars: 60, are: 20, twist: -26, glow: .8 }, 'out'], [.45, { arp: 74, ars: -26, are: 40, twist: 18, z: .03, glow: 2 }, 'in'], [1, {}, 'io']] },
    },
    idles: { shake: null, stretch: null, tap: null },
  },
};
