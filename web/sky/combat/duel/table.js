// SIVARRE: every distance, time and pose of the PICTURE of the duel in one table: the camera, the slowed moment, and how the body moves. What the rules need (when a blow
// lands, how far it reaches, what it costs) stands in ../rt_duel_table.js. Nothing here is ever read by the rules, so it can be tuned freely.
export * from '../rt_duel_table.js';

// ------------------------------------------------------------------ the camera
// dist: metres behind you; side: to the right of you, so that you never hide it; up: above your feet; pitch: radians it looks down; fov: how wide; turn: how far the boss stands out of the middle; look: how high it looks
export const CAM = {
  base: { dist: 3.5, side: .92, up: 1.38, pitch: .05, fov: 55, turn: .17, look: .16 }, tall: { dist: 4.5, side: .42, up: 1.55, pitch: .10, fov: 66, turn: .07, look: .22 }, // a phone that lies, a phone that stands
  near: { at: 2.0, from: 4.6, dist: .75, up: .22, look: .42 },   // close under it: back a little, and up along it
  far: { at: 14, from: 7, dist: -.25, fov: -6, turn: -.06 },     // far away: closer with the glass
  big: { dist: .95, up: .18, fov: 5, turn: 0, look: .10, from: .75, to: 1.05 }, // it winds up something that takes this many seconds or more: the picture opens
  lean: { light: { dist: -.26, fov: -1.6, time: .26 }, heavy: { dist: -.52, fov: -3.4, time: .44 }, answer: { dist: -.7, fov: -5, time: .5 } }, // you strike: it leans in
  dodge: { swing: .30, dist: .22, time: .55 },                   // radians it swings round with you
  perfect: { dist: -.55, side: .30, up: -.22, fov: -7, turn: .05, look: .12, time: 1.0 }, // the mirror breaks
  kneel: { dist: -.35, side: .1, up: -.18, fov: -4, look: -.05 }, turnact: { dist: 1.1, up: .35, fov: 4, look: .1 },
  kick: { light: .035, heavy: .11, answer: .17, hurt: .14, step: .012 }, // metres the lens is pushed along with a blow
  speed: { place: 8.5, turn: 5.4, give: 7, fov: 6.5, most: 3.6 }, // how quickly each of them follows (1/s, never past its goal); most: radians a second it turns at the most
  hold: 1.15, back: 1.6,                                         // seconds after you turned it yourself, before it softly finds the boss again
  room: .95, least: 1.25, low: .42,                              // metres from the columns; the closest it comes to you; above the floor
  death: { dist: 4.4, side: 1.5, up: 1.15, pitch: .05, fov: 48, turn: .20, look: -.02, time: 1.6, round: .05 }, // round: radians a second it goes round while it falls
};
// The moment after a perfect dodge: so much slower, for so long, and then back. Only the picture: it, the water, the splinters and the sound. Never you, never the rules
export const SLOW = { rate: .22, hold: .42, back: .30 };
export const STILL = { light: .045, heavy: .085, answer: .12, hurt: .07 }; // seconds both stand still when a blade lands (it: body only)

// ------------------------------------------------------------------ the body. Names of the numbers: CH in rig.js. What is not named stays as it was
const GUARD = { hx: 0, hy: -.13, hz: -.04, hyaw: 46, hp: 2, hr: 0, tw: 8, bend: 3, lean: 0, ny: 0, np: 0, look: 1, ga: -12, ge: -34, gr: .74, ba: 7, be: 24, la: 150, le: -46, lr: .52, two: 0, lx: .22, lz: -.56, lw: 66, rx: -.14, rz: .50, rw: 8, heel: 0, drop: 0 };
const G = o => ({ ...GUARD, ...o });
export const POSE = {
  guard: G({}), high: G({ ga: -20, ge: 10, gr: .62, ba: 14, be: 4, hy: -.10 }), low: G({ ga: -52, ge: -58, gr: .74, ba: -152, be: -18, hyaw: 30, tw: -14, hy: -.20 }), // one guard for each act
  calm: G({ hy: -.03, hyaw: 10, tw: 0, bend: 0, hp: 0, hz: 0, ga: -38, ge: -74, gr: .98, ba: -16, be: -58, la: 40, le: -76, lr: 1.02, lx: .2, lz: -.06, lw: 18, rx: -.2, rz: .1, rw: -14, look: .5 }),
};
// A clip: [seconds, { numbers }]. Each row starts from wherever the body is at that moment. For a blow second 0 is when the blade is there; before it the time runs up, after it the blade comes to rest.
// Anticipation, the blow, follow-through: the hips go first, then the chest, then the hand, then the blade.
export const BLOWS = {
  tide: [
    [ // from its right, flat and wide
      [-.56, { hyaw: -8, tw: -22, ga: -62, ge: -14, gr: .70, ba: -92, be: 30, hy: -.12, hz: -.12, rx: -.32, rz: -.46, rw: -52, la: 34, le: -24, lr: .78, lx: .22, lz: .40, lw: 14 }],
      [-.26, { hyaw: -30, tw: -40, lean: -5, ga: -104, ge: -4, gr: .74, ba: -176, be: 20, hy: -.20, hz: -.26, bend: -4, la: 22, le: -12, lr: .92 }],
      [-.14, { hyaw: -14, tw: -38, ga: -98, ge: -8, gr: .82, ba: -170, be: 8, hz: -.08, hy: -.18, lx: .20, lz: .98, lw: 6 }],
      [-.055, { hyaw: 14, tw: -12, ga: -56, ge: -24, gr: .98, ba: -92, be: -4, hz: .14, bend: 8, la: 60, le: -30 }],
      [0, { hyaw: 26, tw: 6, ga: -16, ge: -30, gr: 1.06, ba: -8, be: -13, hz: .30, hy: -.30, bend: 12, la: 90, le: -38, lr: .8 }],
      [.07, { hyaw: 36, tw: 26, ga: 30, ge: -26, gr: 1.0, ba: 84, be: -10, hz: .36, hy: -.32, lean: 5, la: 112, le: -40 }],
      [.20, { hyaw: 42, tw: 42, ga: 66, ge: -12, gr: .80, ba: 148, be: 8, hz: .30, hy: -.24, bend: 8, la: 128, le: -36, lr: .7 }],
    ],
    [ // back again, rising: the blade turns over in the follow-through and comes
      [-.30, { hyaw: 46, tw: 48, ga: 84, ge: -8, gr: .66, ba: 176, be: 4, hz: .12, hy: -.18, bend: 5, lean: 6, rx: -.20, rz: -.20, rw: -20, la: 140, le: -30, lr: .62 }],
      [-.13, { hyaw: 36, tw: 40, ga: 76, ge: -22, gr: .76, ba: 164, be: -12, hz: .10, rx: -.20, rz: 1.02, rw: -4, lx: .26, lz: -.10, lw: 40 }],
      [-.05, { hyaw: 14, tw: 18, ga: 42, ge: -32, gr: .96, ba: 86, be: -18, hz: .26, bend: 10, la: 116, le: -26 }],
      [0, { hyaw: 0, tw: 0, ga: 6, ge: -28, gr: 1.06, ba: 4, be: -12, hz: .38, hy: -.32, bend: 9, la: 92, le: -18, lr: .8 }],
      [.065, { hyaw: -14, tw: -20, ga: -38, ge: -14, gr: 1.02, ba: -84, be: 4, hz: .34, lean: -5 }],
      [.20, { hyaw: -20, tw: -32, ga: -78, ge: 8, gr: .84, ba: -140, be: 34, hz: .28, hy: -.18, bend: 2, la: 74, le: 0, lr: .8 }],
    ],
    [ // down from above with both hands, into the water
      [-.52, { hyaw: -10, tw: -14, ga: -44, ge: 44, gr: .66, ba: -130, be: 74, hy: -.08, hz: .10, bend: -6, lean: 0, la: 10, le: 40, lr: .5, two: .6, lx: .22, lz: .20, lw: 20, rx: -.24, rz: .30, rw: -20 }],
      [-.24, { hyaw: 0, tw: -4, ga: -14, ge: 74, gr: .66, ba: -4, be: 148, hy: -.02, hz: -.08, bend: -15, hp: -4, two: 1, np: 8 }],
      [-.14, { ga: -10, ge: 76, gr: .70, ba: -2, be: 156, hz: .08, hy: -.06, bend: -12, lx: .20, lz: 1.10, lw: 4, rx: -.26, rz: -.30, rw: -34 }],
      [-.055, { hyaw: 6, tw: 0, ga: -4, ge: 36, gr: .92, ba: 0, be: 92, hz: .28, hy: -.18, bend: 8, hp: 6 }],
      [0, { ga: 0, ge: -22, gr: 1.04, ba: 0, be: 6, hz: .42, hy: -.38, bend: 24, hp: 12, np: 0 }],
      [.06, { ga: 0, ge: -48, gr: .98, ba: 0, be: -24, hz: .46, hy: -.48, bend: 32, hp: 14 }],
      [.22, { ga: 0, ge: -50, gr: .96, ba: 0, be: -25, hz: .44, hy: -.47, bend: 30 }],
      [.50, { ga: -4, ge: -48, gr: .92, ba: -2, be: -22, hz: .36, hy: -.38, bend: 24, hp: 10 }],
    ],
  ],
  needle: [[ // the long thrust: everything folds back over the rear leg, the point never leaves you, and then it goes
    [-.66, { hyaw: 62, tw: 6, ga: -34, ge: -4, gr: .52, ba: -4, be: 2, hy: -.16, hz: -.26, bend: -2, la: 30, le: -6, lr: .86, lx: .22, lz: -.62, lw: 74, rx: -.12, rz: .22, rw: 4 }],
    [-.30, { hyaw: 70, tw: 14, ga: -70, ge: -2, gr: .56, ba: -1, be: -3, hy: -.32, hz: -.42, bend: -5, la: 14, le: -4, lr: .98 }],
    [-.13, { ga: -74, ge: -4, gr: .56, ba: 0, be: -5, hz: -.44, hy: -.33 }],
    [-.04, { hyaw: 56, tw: 14, ga: -32, ge: -14, gr: .86, be: -7, hz: .06, hy: -.34, rx: -.10, rz: 1.12, rw: 0, la: 80, le: -18 }],
    [.03, { hyaw: 50, tw: 20, ga: -4, ge: -16, gr: 1.18, be: -9, hz: .42, hy: -.50, bend: 12, la: 152, le: -14, lr: 1.0 }],
    [.24, { ga: -4, ge: -17, gr: 1.18, be: -9, hz: .46, hy: -.52, bend: 13 }],
    [.55, { hyaw: 48, ga: -10, ge: -24, gr: .96, be: -2, hz: .26, hy: -.30, bend: 8, la: 150, le: -34, lr: .7, rz: .62 }],
  ]],
};
export const CLIPS = {
  // its blade is in your mirror image: it bites for a moment, then goes on through the breaking glass, slowly, and it sees what happened
  caught: [[.10, { bend: 16 }], [.34, { bend: 18, np: 4 }], [.62, { lean: 4, np: 0 }]],
  caughtLast: [[.12, { bend: 20 }], [.42, { bend: 20, hy: -.46, np: 10 }], [.80, { bend: 12, hy: -.36, np: 0, tw: 14, two: 0, ga: -14, ge: -44, gr: .84, ba: -6, be: -20, la: 96, le: -40, lr: .7 }], [1.1, { bend: 7, hy: -.28 }]],
  rest: [[.34, { two: 0, hy: -.32 }], [.72, { ...GUARD, hy: -.20, bend: 10, ge: -48, be: -6, ba: -4, np: 6 }], [1.15, { ...GUARD, bend: 5 }]],
  stumble: [[.09, { bend: -20, hp: -7, tw: -16, hz: -.18, hy: -.22, ga: -74, ge: -22, gr: .86, ba: -96, be: 20, la: 66, le: -2, lr: .92, np: -14, look: .2, two: 0 }], [.30, { bend: -10, hp: -3, hz: -.14, hy: -.36, lx: .30, lz: -.52, lw: 40, rx: -.30, rz: .10, rw: -20, ga: -66, ge: -44, be: -24, ba: -84, la: 74, le: -24 }], [.50, { bend: 14, hp: 6, hy: -.42, hz: 0, np: 10, look: .5, tw: -6 }], [.72, { ...GUARD, bend: 8, hy: -.30 }]],
  kneel: [[.16, { bend: -16, hp: -6, hz: -.16, hy: -.26, ga: -84, ge: -12, gr: .92, ba: -110, be: 24, la: 74, le: 6, lr: .96, np: -18, look: 0, two: 0 }], [.46, { bend: 20, hp: 6, hy: -.72, hz: -.02, hyaw: 6, tw: 0, lx: .20, lz: .44, lw: 14, rx: -.20, rz: -.58, rw: -6, ga: -40, ge: -34, gr: .84, ba: -50, be: -58, la: 50, le: -46, lr: .8, np: 26 }], [.72, { hy: -.94, hp: 8, bend: 30, ga: -26, ge: -38, gr: .80, ba: -30, be: -80, la: 26, le: -62, lr: .78, np: 30 }], [.92, { hy: -.90, bend: 24, np: 20 }], [1.5, { bend: 27, np: 24, hy: -.91 }], [2.1, { bend: 22, np: 14, look: .35 }], [2.9, { bend: 18, np: 6, look: .7, hy: -.88 }]],
  rise: [[.30, { hy: -.66, bend: 26, hp: 10, ga: -24, ge: -30, gr: .84, be: -70 }], [.60, { ...GUARD, hy: -.30, bend: 10 }], [.85, GUARD]],
  turn: [[.5, { ...GUARD, hyaw: 8, tw: 0, hy: -.06, hz: 0, bend: -2, ga: -40, ge: -70, gr: .96, ba: -40, be: -50, la: 44, le: -70, lr: 1, lx: .22, lz: 0, lw: 20, rx: -.22, rz: .04, rw: -16, np: 14, look: .2 }], [1.15, { ga: -8, ge: -6, gr: .60, ba: -4, be: 86, bend: -5, np: 0, look: 1, la: 60, le: -62 }], [1.7, { ga: -8, ge: 0, gr: .58, be: 88, bend: -7 }], [2.05, { ga: -78, ge: -30, gr: 1.06, ba: -74, be: -12, bend: 4, hy: -.16, la: 96, le: -30 }], [2.6, GUARD]],
  // the last blow. It reels, the sword slips out of its hand, it sinks on both knees, looks at you once more, bows its head, and lies down in its own water
  death: [
    [.12, { bend: -26, hp: -9, tw: -22, hz: -.24, hy: -.20, ga: -88, ge: -6, gr: .96, ba: -104, be: 34, la: 78, le: 14, lr: 1, np: -24, look: 0, two: 0 }],
    [.48, { bend: -8, hp: -2, tw: -8, hy: -.30, hz: -.12, lx: .28, lz: -.50, lw: 34, rx: -.26, rz: .04, rw: -18, ga: -72, ge: -46, gr: .96, be: -30, ba: -88, la: 40, le: -30, lr: .66, np: 4 }],
    [.95, { bend: 16, hp: 6, hy: -.34, hz: .02, la: 8, le: -28, lr: .44, ga: -56, ge: -70, gr: 1.06, ba: -60, be: -62, np: 20 }], // the left hand on the breast
    [1.25, { ga: -50, ge: -74, gr: 1.08, drop: 1, bend: 18, hy: -.40 }],
    [1.85, { hy: -.78, hp: 2, bend: 12, hz: -.10, rx: -.20, rz: -.56, rw: -8, lx: .20, lz: .20, np: 16, tw: 0, hyaw: 4 }],
    [2.25, { hy: -.95, hz: -.10, lx: .20, lz: -.56, lw: 8, bend: 16, np: 24, ga: -34, ge: -76, gr: 1.02 }],
    [3.1, { hy: -.97, bend: 8, np: 4, look: .6 }], [3.9, { bend: 2, np: -6, look: 1, la: 16, le: -34, lr: .5 }], // one last look at you
    [4.7, { bend: 10, np: 26, look: 0, hy: -1.0 }],
    [5.35, { hy: -1.14, hr: 26, lean: 20, bend: 16, hx: .16, hyaw: 24, la: 62, le: -48, lr: 1.0, np: 24, ga: -10, ge: -50, gr: .84 }],
    [5.85, { hy: -1.56, hr: 66, lean: 18, hx: .46, bend: 12, hyaw: 32, la: 92, le: -16, lr: .98, np: 12, ga: 30, ge: -44, gr: .78 }],
    [6.1, { hy: -1.62, hr: 73, lean: 14, hx: .52, bend: 10, np: 8, ga: 42, ge: -40, gr: .86 }], [7.0, { hr: 74, lean: 15, bend: 12, np: 12 }],
  ],
};
// Walking: a foot stands still on the ground until it is so far from where it should be; then it steps. lift: metres, time: seconds of a step when it walks slowly and when it runs or strikes
export const STEP = { far: .30, turn: 38, lift: .13, time: [.36, .17], lead: .55, bob: .035, sway: .03 };
export const BREATH = { time: 3.6, chest: 1.6, hand: 1.4 };
export const FLINCH = { push: .42, stiff: 210, damp: 17, light: .55, heavy: 1, answer: 1.3 }; // a small give in the way of the blow: radians of push, and the spring that brings it back
