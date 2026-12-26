// THE DEMON CASTLE: the Ash Halberdier, elite guard. Its shape and paint: art/sky/forge/halberdier.py. Not in rules/species.js yet: it has no fight
// rules. The bones are those of the Hundred Wicks, so their moves fit too. blow_<id>: 0 the sign begins, 1 it lands, after that seconds.
// The halberd hangs on x_club, in its right hand (pr3), upright while the arm rests: `arp` minus tips it forward, plus lays it back over the shoulder.
const G = { glow: .5 };
export default {
  both: true, // the cloak is one sheet: you see its inside. No `horde`: an elite is one of a few, so it keeps its own shadow and outline
  grown: {
    gait: { stride: .8, lean: .5, arms: .3, bob: 1.1 }, stance: { y: -.012, bend: 2, alp: 6, als: 5, ale: 12, hp: 3 }, glow: .5, flicker: .18, breath: 1.2,
    loose: { x_club: { stiff: 7, drag: .05, g: 0, wind: 0, max: 5 }, x_cloak: { stiff: 2.4, drag: .16, weight: .1, wind: .16, max: 20 }, x_flap: { stiff: 2, drag: .2, wind: .12, max: 30 } },
    do: {
      // It lays the shaft back over its shoulder, hangs there, and hews down.
      blow_hew: { dur: 2.2, at: 1, mood: 'keen', keys: [[.4, { y: -.03, twist: -18, yaw: -8, arp: 60, ars: 14, are: 20, alp: 30, ale: 30, bend: -8, ...G }, 'out'], [.86, { y: .01, twist: -28, yaw: -14, arp: 104, ars: 18, are: 34, bend: -14, pitch: -5, z: -.04, glow: 1.6 }, 'io'], [1, { y: -.09, twist: 18, yaw: 8, arp: 4, ars: -8, are: -62, bend: 20, pitch: 12, z: .10, hp: -14, glow: 1.4 }, 'in'], [1.3, { y: -.10, arp: 0, are: -64, bend: 22, glow: .4 }, 'out'], [2.2, {}, 'io']] },
      // The point: drawn back low, then straight out with a long step.
      blow_thrust: { dur: 1.9, at: 1, mood: 'keen', keys: [[.4, { y: -.07, yaw: -26, twist: -20, arp: -34, ars: 12, are: -40, alp: 44, ale: 20, ...G }, 'out'], [.86, { y: -.10, yaw: -34, twist: -28, arp: -52, are: -38, z: -.07, glow: 1.5 }, 'io'], [1, { y: -.08, yaw: 10, twist: 24, arp: 6, ars: -6, are: -84, alp: -20, bend: 12, z: .16, hrz: -.05, hlz: .10, glow: 1.2 }, 'in'], [1.25, { z: .15, arp: 6, are: -84, glow: .3 }, 'out'], [1.9, {}, 'io']] },
      // The great sweep: far round to its right, then through everything in front.
      blow_sweep: { dur: 2.4, at: 1, mood: 'keen', keys: [[.4, { y: -.06, yaw: -38, twist: -26, lean: -5, arp: 14, ars: 62, are: -24, alp: 30, als: 24, ...G }, 'out'], [.86, { yaw: -56, twist: -36, arp: 6, ars: 84, are: -26, glow: 1.6 }, 'io'], [1, { yaw: 34, twist: 34, lean: 6, arp: 34, ars: 22, are: -62, bend: 8, y: -.09, z: .07, glow: 1.4 }, 'in'], [1.2, { yaw: 60, twist: 44, arp: 22, ars: -8, are: -66, glow: .4 }, 'out'], [2.4, {}, 'io']] },
      block: { dur: .45, mood: 'keen', keys: [[.05, { z: -.05, y: -.04, bend: 5, arp: 24, glow: 1 }, 'snap'], [.45, {}, 'out']] },
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -7, bend: -7, hp: 12, twist: -12, arp: 14, ars: 10, glow: 1.2 }, 'snap'], [.42, {}, 'out']] },
      call: { dur: 1.5, at: .55, keys: [[.35, { y: -.03, bend: 6, arp: 16, are: 10, glow: .6 }, 'out'], [.55, { y: .015, bend: -10, np: -10, hp: -12, arp: -4, ap: -8, als: 34, ale: 30, glow: 2 }, 'snap'], [1, { bend: -11, als: 36, glow: 1.5 }, 'io'], [1.5, {}, 'io']] },
      // Felled: down on its knees, held up by the shaft for a moment, then the fire goes out.
      faint: { dur: 1.6, hold: true, blend: .08, mood: 'closed', keys: [[.14, { pitch: -10, bend: -12, as: 26, glow: 1.8 }, 'snap'], [.6, { y: -.24, pitch: 8, bend: 16, hp: 20, as: 4, glow: .6 }, 'in'], [.95, { y: -.25, bend: 20, hp: 26, glow: .2 }, 'io'], [1.6, { y: -.40, pitch: 60, bend: 26, arp: 40, sq: -.1, glow: -.5 }, 'in']] },
      sit: { dur: .6, hold: true, keys: [[.6, { y: -.20, bend: 14, hp: 18, glow: -.2 }, 'out']] },
    },
    idles: { shake: null, stretch: null, tap: null },
  },
};
