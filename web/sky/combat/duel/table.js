// SIVARRE: every distance, time and pose of the PICTURE of the duel in one table: the camera, the slowed moment, and how the body moves. What the rules need (when a blow
// lands, how far it reaches, what it costs) stands in ../rt_duel_table.js. Nothing here is ever read by the rules, so it can be tuned freely.
export * from '../rt_duel_table.js';

// ------------------------------------------------------------------ the camera
// dist: metres behind you; side: to the right of you, so that you never hide it; up: above your feet; pitch: radians it looks down; fov: how wide; turn: how far the boss stands out of the middle; look: how high it looks
export const CAM = {
  base: { dist: 2.6, side: .84, up: 1.12, pitch: .03, fov: 55, turn: .19, look: .21 }, tall: { dist: 3.2, side: .36, up: 1.28, pitch: .06, fov: 68, turn: .07, look: .30 }, // a phone that lies, a phone that stands
  near: { at: 1.8, from: 4.2, dist: .35, up: .06, look: .34 },   // close under it: back a little, and up along it
  far: { at: 14, from: 7, dist: -.25, fov: -6, turn: -.06 },     // far away: closer with the glass
  big: { dist: .95, up: .18, fov: 5, turn: 0, look: .10, from: .75, to: 1.05 }, // it winds up something that takes this many seconds or more: the picture opens
  see: { edge: .90, give: 7, back: .8, add: { dist: 2.1, fov: 7, look: .06 }, lost: .5 }, // while it winds up its blade never leaves the picture: from this share of the picture (1 the edge) it opens, so quickly, and closes again; lost: from so far aside it turns after the boss itself sooner
  leap: { from: .1, to: 1.5, rate: 16, look: .95, add: { dist: 1.3, fov: 4 } }, // it leaps: its head so many metres higher than when it stands, and the lens looks up after it
  run: { from: 3.4, to: 6, add: { dist: 1.0, up: .12 } },         // you run: metres a second
  narrow: .42, // on a phone that stands: so many metres of your body stay inside the edge
  toss: { dist: .1, up: -.30, side: .1, fov: 3, time: 1.2 },          // it threw you: low over the floor
  lean: { light: { dist: -.26, fov: -1.6, time: .26 }, heavy: { dist: -.52, fov: -3.4, time: .44 }, answer: { dist: -.7, fov: -5, time: .5 } }, // you strike: it leans in
  dodge: { swing: .30, dist: .22, time: .55 },                   // radians it swings round with you
  perfect: { dist: .15, side: .25, up: .25, pitch: .20, fov: -4, turn: .03, look: -.10, time: .95 }, // the mirror breaks
  orbit: { wide: .34, rate: .46 },                                // it is never still: radians it swings round the two of you, and how quickly
  kneel: { dist: -.35, side: .1, up: -.18, fov: -4, look: -.05 }, turnact: { dist: 1.1, up: .35, fov: 4, look: .1 },
  kick: { light: .035, heavy: .11, answer: .17, hurt: .14, step: .012, toss: .30 }, // metres the lens is pushed along with a blow
  pass: { from: .6, over: .5, turn: 1.8, add: { dist: 1.3, up: .3, pitch: .42 } }, // it went past you: from so many radians beside the line it turns quicker, and looks over you from a little higher
  speed: { place: 8.5, turn: 5.4, give: 7, fov: 6.5, most: 3.6 }, // how quickly each of them follows (1/s, never past its goal); most: radians a second it turns at the most
  hold: 1.15, back: 1.6,                                         // seconds after you turned it yourself, before it softly finds the boss again
  room: .95, least: 1.25, low: .42,                              // metres from the columns; the closest it comes to you; above the floor
  // The last scene, one long movement without a cut. at: from this second of the scene (END below), time: how long it takes to get there; on: 0 it looks from you, 1 from the other
  death: [
    { at: 0, time: .5, on: .5, dist: 4.1, side: .5, up: 1.55, pitch: .05, fov: 46, turn: .50, look: 0 },        // close on the blow
    { at: .85, time: .9, on: .92, dist: 4.0, side: .2, up: .75, pitch: .03, fov: 44, turn: .95, look: .06 },  // low: the sword leaves the hand and rings on the stone
    { at: 2.5, time: 1.3, on: 1, dist: 2.7, side: .25, up: 1.95, pitch: .05, fov: 40, turn: .80, look: 0 },     // the mask, on its knees
    { at: 5.5, time: 2.4, on: .55, dist: 6.2, side: 1.0, up: 1.2, pitch: .24, fov: 50, turn: .30, look: -.04 }, // slowly back and up, while it lies down and goes
  ],
};
// The entrance, seconds: look over its shoulder, turn round (and how long that takes), the blade before its face, its words, its name, the cut that ends the greeting, how long the lens glides, the end. near: metres the lens keeps from it
export const ENTER = { near: 3.1, long: { look: .35, turn: 1.0, round: 1.15, draw: 2.45, words: .5, name: 3.1, cut: 3.95, glide: 3, end: 4.7 }, quick: { look: 0, turn: 0, round: .5, draw: .3, words: .1, name: .45, cut: .95, glide: 1, end: 1.4 } };
export const ACT = [{ trail: 0x66e6d6, edge: 0xffffff }, { trail: 0x6fb4ff, edge: 0xf2fbff }, { trail: 0xffc27a, edge: 0xfff6e0 }]; // the light of its blade: sea, storm, the last sun
// The way of your own blade: one wide crescent, soft inside and sharp at its edge. out: how far past the point; life: seconds; plain: an ordinary blow, strong: the last of a row and the one after a perfect dodge
export const SLASH = { life: .25, from: 3.5, to: 10, inner: -.25, out: 2.05, body: .72, thin: .8 }, SLASHES = { plain: [0xff8c2e, 0xfff0c4], strong: [0x58b4ff, 0xf0fbff] };
export const GLASS = { hold: .34, ghosts: [.05, .11, .17, .24], fade: .36 }; // the mirror image: how long it stands whole with the blade in it; the breaths of glass along your slide (seconds after the dodge), and how soon they are gone
// THE LAST SCENE, in seconds of its own clock (the first bit runs slowly). crack: the line over the mask; light: the cracks over the whole body; fade: it goes into the floor, and its
// reflection a little later; over: then comes the reward. tap: so soon one tap may end it
export const END = { slow: .30, rate: .26, crack: [3.9, 4.8], light: [7.7, 9.0], fade: [8.7, 10.4], twin: [9.5, 11.0], over: 11.0, skip: 3, quiet: .8 };
export const ending = (t, dt) => t + dt * (t < END.slow ? END.rate : 1), DEATH = END.over + END.slow / END.rate - END.slow;
export const FLASH = { time: .2, light: .5, heavy: .8, answer: 1 }; // a hit: its whole body lights up, and the colour comes back in patches, in so many seconds
// The moment after a perfect dodge: so much slower, for so long, and then back. Only the picture: it, the water, the splinters and the sound. Never you, never the rules
export const SLOW = { rate: .2, hold: .44, back: .26 };
export const STILL = { light: .045, heavy: .085, answer: .12, hurt: .07 }; // seconds both stand still when a blade lands (it: body only)

// ------------------------------------------------------------------ the body. Names of the numbers: CH in rig.js. What is not named stays as it was
const GUARD = { hx: 0, hy: -.13, hz: -.04, hyaw: 46, hp: 2, hr: 0, tw: 8, bend: 3, lean: 0, ny: 0, np: 0, look: 1, ga: -12, ge: -34, gr: .74, ba: 7, be: 24, la: 150, le: -46, lr: .52, two: 0, lx: .22, lz: -.56, lw: 66, rx: -.14, rz: .50, rw: 8, heel: 0, drop: 0, air: 0, spin: 0, flip: 0 };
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
  // round itself: the chest winds up against the hips, the blade trails far behind, and then the whole figure goes round it
  crescent: [[
    [-.80, { hyaw: -6, tw: -30, ga: -74, ge: -24, gr: .74, ba: -140, be: 2, hy: -.22, hz: -.06, bend: 5, la: 24, le: -16, lr: .86, spin: 0, lx: .30, lz: .20, lw: 20, rx: -.34, rz: -.22, rw: -40, look: .8 }],
    [-.26, { hyaw: -24, tw: -48, ga: -116, ge: -26, gr: .78, ba: -186, be: -4, hy: -.36, bend: 9, la: 4, le: -10, lr: .94, spin: -16, look: .5 }],
    [-.13, { hyaw: -10, tw: -40, ga: -98, ge: -24, gr: .92, ba: -160, be: -6, hy: -.34, spin: 30, la: 40, look: 0 }],
    [0, { hyaw: 12, tw: -8, ga: -46, ge: -22, gr: 1.08, ba: -66, be: -8, hy: -.30, spin: 158, la: 96, le: -10, lr: .96, lean: -5 }],
    [.14, { hyaw: 26, tw: 14, ga: 4, ge: -18, gr: 1.06, ba: 22, be: -6, hy: -.28, spin: 290, la: 120, le: -14 }],
    [.32, { hyaw: 42, tw: 36, ga: 58, ge: -10, gr: .86, ba: 128, be: 8, hy: -.30, spin: 366, la: 130, le: -30, lr: .76, lean: 0, look: .8 }],
    [.55, { hyaw: 42, tw: 32, ga: 60, ge: -22, gr: .80, ba: 140, be: -6, hy: -.24, spin: 360, look: 1 }],
  ]],
  // through the water from below: the blade bites in at its right foot, runs along the floor and comes up over its left shoulder
  wave: [[
    [-1.06, { hy: -.16, hz: -.16, bend: 6, lx: .22, lz: .14, rx: -.24, rz: -.34, rw: -30, ga: -60, ge: -40, ba: -110, be: -16 }],
    [-.66, { hyaw: -26, tw: -40, lean: -4, ga: -104, ge: -40, gr: .88, ba: -172, be: -22, hy: -.30, hz: -.20, bend: 8, la: 30, le: -8, lr: .9 }],
    [-.50, { hyaw: -22, tw: -36, ga: -92, ge: -52, gr: .96, ba: -148, be: -32, hy: -.38, hz: -.06, bend: 14, lx: .24, lz: .78, lw: 8 }],
    [-.39, { hyaw: 10, tw: -6, ga: -28, ge: -58, gr: 1.04, ba: -34, be: -33, hz: .26, hy: -.44, bend: 20, la: 78, le: -24 }],
    [-.31, { hyaw: 28, tw: 20, ga: 24, ge: -26, gr: 1.02, ba: 30, be: 14, hz: .32, hy: -.34, bend: 8, la: 110, le: -34 }],
    [-.17, { hyaw: 38, tw: 32, ga: 48, ge: 24, gr: .88, ba: 76, be: 66, hz: .24, hy: -.16, bend: -4, la: 128, le: -44, lr: .72 }],
    [.10, { ga: 52, ge: 32, gr: .80, ba: 92, be: 74, hy: -.14, bend: -5 }],
    [.50, { ga: 40, ge: 2, gr: .76, ba: 92, be: 40, hyaw: 40, tw: 20, bend: 3 }],
  ]],
  // it sinks, and is gone from the ground; over you it turns the point down
  dive: [[
    [-1.14, { hy: -.14, hz: -.18, bend: 4, lx: .22, lz: .20, rx: -.24, rz: -.30, rw: -24, ga: -50, ge: -36, ba: -70, be: -20 }],
    [-.68, { hyaw: 4, tw: -14, hy: -.64, hz: -.06, hp: 10, bend: 26, ga: -74, ge: -46, gr: .86, ba: -146, be: -14, la: 52, le: -60, lr: .8, np: -14, air: 0 }],
    [-.50, { hy: -.02, hp: 2, bend: 2, ga: -44, ge: 20, gr: .76, ba: -84, be: 60, la: 20, le: 10, lr: .7, air: .16, np: 0, lx: .20, lz: .16, rx: -.22, rz: -.44 }],
    [-.24, { hyaw: 0, tw: 0, hy: -.06, hp: -4, bend: -16, two: 1, ga: -8, ge: 72, gr: .68, ba: -3, be: 146, air: 2.0, np: 22, lx: .18, lz: .34, lw: 6, rx: -.20, rz: -.52, rw: -10 }],
    [-.11, { bend: -8, ga: -5, ge: 66, gr: .74, ba: -2, be: 128, air: 1.45, np: 20 }],
    [0, { hy: -.62, hp: 12, bend: 28, hz: .20, ga: 0, ge: -34, gr: 1.0, ba: 0, be: -22, air: 0, np: 4, lx: .26, lz: .62, lw: 14, rx: -.30, rz: -.62, rw: -16 }],
    [.10, { hy: -.84, hp: 14, bend: 36, ge: -52, gr: .94, be: -26 }],
    [.42, { hy: -.80, bend: 34, ge: -51, be: -25 }],
    [.70, { hy: -.52, bend: 24, ge: -46, be: -20, two: .6 }],
  ]],
  // it gathers itself, runs, and goes head over heels with the blade behind it like a wheel; all of that comes down in one line
  breaker: [[
    [-1.60, { hyaw: 14, tw: 10, hy: -.12, hz: -.10, bend: 4, two: 0, ga: -62, ge: -34, gr: .84, ba: -120, be: -8, la: 50, le: -30, lr: .8, lx: .22, lz: -.40, lw: 50, rx: -.18, rz: .30, rw: 4, flip: 0 }],
    [-1.10, { hyaw: -10, tw: -24, hy: -.36, hz: -.16, hp: 6, bend: 18, lean: -4, ga: -104, ge: -40, gr: .90, ba: -172, be: -12, la: 22, le: -16, lr: .92, lx: .24, lz: .42, lw: 8, rx: -.26, rz: -.50, rw: -26, np: -8 }],
    [-.70, { hyaw: 0, tw: -12, hy: -.66, hz: .06, hp: 12, bend: 30, lean: 0, ga: -88, ge: -52, gr: .92, ba: -160, be: -22, la: 40, le: -56, lr: .84, np: -18, air: 0, flip: 0 }],
    [-.56, { hyaw: 0, tw: 0, hy: -.04, hp: 0, bend: -4, two: .5, ga: -30, ge: 20, gr: .74, ba: -50, be: 70, la: 20, le: 20, lr: .7, air: .5, flip: 16, np: 0, lx: .18, lz: .10, rx: -.20, rz: -.50, look: 0 }],
    [-.36, { hy: -.62, hp: 16, bend: 30, two: 1, ga: -8, ge: 40, gr: .66, ba: -3, be: 150, air: 2.3, flip: 132, lx: .18, lz: .26, lw: 4, rx: -.18, rz: .02, rw: -4 }], // small, like a ball, with the long blade after it
    [-.17, { hy: -.50, hp: 8, bend: 10, ga: -5, ge: 66, gr: .74, ba: -2, be: 142, air: 1.9, flip: 282, rz: -.30 }],
    [-.055, { hy: -.30, hp: 6, bend: 12, ga: -2, ge: 34, gr: .92, ba: 0, be: 74, air: .6, flip: 346, lz: .5, rz: -.5 }],
    [0, { hy: -.70, hp: 14, bend: 32, hz: .22, ga: 0, ge: -38, gr: 1.02, ba: 0, be: -20, air: 0, flip: 360, np: 4, lx: .30, lz: .66, lw: 16, rx: -.32, rz: -.60, rw: -18, look: .4 }],
    [.09, { hy: -.92, hp: 16, bend: 40, ge: -54, gr: .96, be: -25 }],
    [.50, { hy: -.90, bend: 38, ge: -53, be: -25 }],
    [.90, { hy: -.56, bend: 24, ge: -46, be: -20, two: .6, look: 1 }],
  ]],
  twin: [[
    [-.60, { hyaw: 58, tw: 2, ga: -36, ge: -8, gr: .54, ba: -6, be: 0, hy: -.18, hz: -.24, bend: 0, la: 34, le: -8, lr: .86, lx: .22, lz: -.56, lw: 70, rx: -.12, rz: .24, rw: 4 }],
    [-.26, { hyaw: 68, tw: 12, ga: -68, ge: -4, gr: .58, ba: -1, be: -3, hy: -.30, hz: -.38, la: 16, le: -4, lr: .96 }],
    [-.12, { ga: -72, ge: -5, ba: 0, be: -5, hz: -.38 }],
    [-.035, { hyaw: 54, tw: 14, ga: -30, ge: -15, gr: .88, be: -8, hz: .06, rx: -.10, rz: .94, rw: 0, la: 84, le: -18 }],
    [.03, { hyaw: 48, tw: 18, ga: -4, ge: -17, gr: 1.16, be: -10, hz: .34, hy: -.42, bend: 11, la: 148, le: -14, lr: .98 }],
    [.22, { ga: -6, ge: -17, gr: 1.10, be: -8, hz: .32, hy: -.40 }],
  ], [
    [-.46, { hyaw: 40, tw: -20, ga: -66, ge: 24, gr: .58, ba: -4, be: -14, hy: -.16, hz: -.18, bend: -4, la: 40, le: -20, lr: .8, lx: .24, lz: -.40, lw: 62, rx: -.14, rz: .40 }],
    [-.24, { hyaw: 56, tw: -8, ga: -78, ge: 30, gr: .58, ba: -1, be: -18, hz: -.34, hy: -.20, bend: -8 }],
    [-.12, { ga: -80, ge: 30, hz: -.34, be: -19 }],
    [-.035, { hyaw: 46, tw: 8, ga: -30, ge: 4, gr: .9, ba: 0, be: -20, hz: .08, rx: -.10, rz: 1.06, rw: 0, la: 90, le: -20 }],
    [.03, { hyaw: 42, tw: 20, ga: -3, ge: -14, gr: 1.18, be: -17, hz: .42, hy: -.48, bend: 15, la: 150, le: -14, lr: 1.0 }],
    [.24, { ge: -15, hz: .44, hy: -.50, bend: 16 }],
    [.50, { hyaw: 46, ga: -10, ge: -26, gr: .94, be: -4, hz: .24, hy: -.30, bend: 8, la: 150, le: -36, lr: .7, rz: .6 }],
  ]],
  // the great one. The blade stands up before its face and everything is quiet; then the point goes into the floor
  still: [[
    [-1.75, { hyaw: 6, tw: 0, hp: 0, hy: -.06, hz: 0, bend: -2, ga: -10, ge: -12, gr: .56, ba: -4, be: 84, two: 1, la: 10, le: -20, lr: .5, lx: .20, lz: .04, lw: 18, rx: -.22, rz: -.02, rw: -18, np: 16, look: 0 }],
    [-.95, { ge: 2, gr: .56, be: 89, ba: 0, np: 20, bend: -3, hy: -.04 }],
    [-.30, { ge: 44, gr: .64, be: 92, bend: -12, np: -8, hy: .0, look: .3 }],
    [-.16, { ge: 52, gr: .66, be: 78, bend: -12 }],
    [-.05, { ge: 16, gr: .82, be: -26, bend: 8, hy: -.16 }],
    [0, { ga: 0, ge: -24, gr: .74, ba: 0, be: -66, bend: 20, hp: 8, hy: -.42, np: 6 }],
    [.07, { ge: -40, gr: .74, be: -72, bend: 28, hp: 11, hy: -.62, np: 14, lx: .30, lz: .24, rx: -.32, rz: -.30 }],
    [.60, { ge: -39, bend: 27, hy: -.60, np: 18 }],
    [.90, { ge: -24, gr: .72, be: -64, bend: 16, hp: 5, hy: -.40, look: .6, np: 6 }],
  ]],
};
{ const [a, b, c] = BLOWS.tide; BLOWS.flood = [a, b, a, b, BLOWS.twin[1], [[-.80, { hyaw: 20, tw: 10, ga: -30, ge: 10, gr: .66, ba: -60, be: 40, hy: -.20, hz: .04, bend: 4, two: .3, la: 20, le: 0, lr: .6, lx: .22, lz: -.10, rx: -.24, rz: .40 }], [-.34, c[1][1]], ...c.slice(2)]]; } // six that flow: right, left, right, left, the point, and from above
export const CLIPS = {
  // its blade is in your mirror image: it bites for a moment, then goes on through the breaking glass, slowly, and it sees what happened
  caught: [[.10, { bend: 16 }], [.34, { bend: 18, np: 4 }], [.62, { lean: 4, np: 0 }]],
  caughtLast: [[.12, { bend: 20 }], [.42, { bend: 20, hy: -.46, np: 10 }], [.80, { bend: 12, hy: -.36, np: 0, tw: 14, two: 0, ga: -14, ge: -44, gr: .84, ba: -6, be: -20, la: 96, le: -40, lr: .7 }], [1.1, { bend: 7, hy: -.28 }]],
  rest: [[.34, { two: 0, hy: -.32 }], [.72, { ...GUARD, hy: -.20, bend: 10, ge: -48, be: -6, ba: -4, np: 6 }], [1.15, { ...GUARD, bend: 5 }]],
  // a strong blow: the whole figure gives way. The chest is thrown round, the arm with the blade flies out wide behind it, one foot has to catch it, and only then it finds its guard again
  stumble: [[.08, { bend: -24, hp: -9, hyaw: 4, tw: -44, lean: -7, hz: -.20, hy: -.16, ga: -108, ge: 6, gr: 1.02, ba: -128, be: 34, la: 70, le: 6, lr: .96, np: -20, ny: 14, look: 0, two: 0 }],
    [.24, { bend: -16, hp: -6, hyaw: -14, tw: -52, lean: -9, hz: -.26, hy: -.30, lx: .32, lz: .36, lw: 14, rx: -.34, rz: -.66, rw: -52, ga: -122, ge: -10, gr: 1.04, ba: -158, be: 6, la: 58, le: -14, np: -4 }],
    [.44, { bend: 16, hp: 6, hyaw: 0, tw: -30, lean: -2, hy: -.44, hz: -.06, ga: -98, ge: -40, gr: .96, ba: -124, be: -22, la: 40, le: -46, lr: .8, np: 16, ny: 0, look: .4 }], [.72, { ...GUARD, bend: 8, hy: -.30 }]],
  kneel: [[.10, { bend: -20, hp: -8, tw: -34, hz: -.18, hy: -.24, ga: -104, ge: 2, gr: 1.0, ba: -126, be: 28, la: 74, le: 6, lr: .96, np: -20, look: 0, two: 0 }], [.34, { bend: 22, hp: 8, hy: -.88, hz: -.04, hyaw: 6, tw: -4, lx: .20, lz: .44, lw: 14, rx: -.20, rz: -.58, rw: -6, ga: -44, ge: -34, gr: .84, ba: -54, be: -56, la: 50, le: -50, lr: .8, np: 28 }], [.58, { hy: -.95, hp: 8, bend: 30, ga: -26, ge: -38, gr: .80, ba: -30, be: -80, la: 26, le: -62, lr: .78, np: 30 }], [.92, { hy: -.90, bend: 24, np: 20 }], [1.5, { bend: 27, np: 24, hy: -.91 }], [2.1, { bend: 22, np: 14, look: .35 }], [2.9, { bend: 18, np: 6, look: .7, hy: -.88 }]],
  rise: [[.30, { hy: -.66, bend: 26, hp: 10, ga: -24, ge: -30, gr: .84, be: -70 }], [.60, { ...GUARD, hy: -.30, bend: 10 }], [.85, GUARD]],
  enter: [[.55, { ...GUARD, hyaw: 10, tw: 16, hy: -.04, hz: 0, bend: 0, ga: -44, ge: -72, gr: .98, ba: -30, be: -56, la: 44, le: -74, lr: 1.02, lx: .2, lz: .02, lw: 16, rx: -.2, rz: .06, rw: -14, ny: 46, look: 0 }], [1.05, { ny: 52 }], [2.1, { tw: 0, hyaw: 6, ny: 0, look: 1 }], [2.5, { ga: -40, ge: -62, be: -46 }], [3.0, { ga: -8, ge: -5, gr: .60, ba: -4, be: 87, bend: -5, la: 60, le: -62 }], [3.7, { ga: -8, ge: 1, gr: .58, be: 89, bend: -7, np: 6 }], [4.0, { ga: -74, ge: -32, gr: 1.06, ba: -72, be: -16, bend: 5, hy: -.16, la: 96, le: -30, np: 0 }], [4.7, GUARD]],
  enterQuick: [[.35, { ...GUARD, hy: -.05, ga: -10, ge: -6, gr: .62, ba: -4, be: 80, look: 1 }], [.7, { ga: -8, ge: 1, gr: .58, be: 89, bend: -6 }], [1.0, { ga: -74, ge: -32, gr: 1.06, ba: -72, be: -16, bend: 5, hy: -.16, la: 96, le: -30 }], [1.4, GUARD]],
  turn: [[.5, { ...GUARD, hyaw: 8, tw: 0, hy: -.06, hz: 0, bend: -2, ga: -40, ge: -70, gr: .96, ba: -40, be: -50, la: 44, le: -70, lr: 1, lx: .22, lz: 0, lw: 20, rx: -.22, rz: .04, rw: -16, np: 14, look: .2 }], [1.15, { ga: -8, ge: -6, gr: .60, ba: -4, be: 86, bend: -5, np: 0, look: 1, la: 60, le: -62 }], [1.7, { ga: -8, ge: 0, gr: .58, be: 88, bend: -7 }], [2.05, { ga: -78, ge: -30, gr: 1.06, ba: -74, be: -12, bend: 4, hy: -.16, la: 96, le: -30 }], [2.6, GUARD]],
  // the last blow. It reels, the sword slips out of its hand, it sinks on both knees. There it breathes; its head sinks, one hand goes out for the sword and does not reach it,
  // a crack runs over the mask; a small nod to you; and it lies down in its own water
  death: [
    [.12, { bend: -26, hp: -9, tw: -22, hz: -.24, hy: -.20, ga: -88, ge: -6, gr: .96, ba: -104, be: 34, la: 78, le: 14, lr: 1, np: -24, look: 0, two: 0 }],
    [.48, { bend: -8, hp: -2, tw: -8, hy: -.30, hz: -.12, lx: .28, lz: -.50, lw: 34, rx: -.26, rz: .04, rw: -18, ga: -72, ge: -46, gr: .96, be: -30, ba: -88, la: 40, le: -30, lr: .66, np: 4 }],
    [.95, { bend: 16, hp: 6, hy: -.34, hz: .02, la: 8, le: -28, lr: .44, ga: -56, ge: -70, gr: 1.06, ba: -60, be: -62, np: 20 }], // the left hand on the breast
    [1.25, { ga: -50, ge: -74, gr: 1.08, drop: 1, bend: 18, hy: -.40 }],
    [1.85, { hy: -.78, hp: 2, bend: 12, hz: -.10, rx: -.20, rz: -.56, rw: -8, lx: .20, lz: .20, np: 16, tw: 0, hyaw: 4 }],
    [2.25, { hy: -.95, hz: -.10, lx: .20, lz: -.56, lw: 8, bend: 16, np: 20, ga: -34, ge: -76, gr: 1.02 }],
    [2.75, { bend: 10, np: 14 }], [3.15, { bend: 17, np: 28 }], // two breaths, and the head goes down
    [3.55, { bend: 24, tw: -10, ga: -42, ge: -52, gr: 1.12, np: 30, ny: -16 }], [3.95, { bend: 27, tw: -13, ga: -40, ge: -48, gr: 1.22, np: 26, ny: -18 }], // the hand goes out for the sword
    [4.35, { bend: 18, tw: -5, ga: -36, ge: -72, gr: 1.05, np: 12, ny: -4 }], // and lets it lie
    [4.75, { bend: 6, tw: 0, np: -6, ny: 0, look: 1, la: 16, le: -34, lr: .5 }], [5.1, { bend: 5, np: -4 }], // it looks at you
    [5.35, { np: 14, bend: 9 }], [5.65, { np: 2, bend: 6 }], // a small nod
    [6.15, { bend: 12, np: 24, look: 0, hy: -1.0 }],
    [6.75, { hy: -1.14, hr: 26, lean: 20, bend: 16, hx: .16, hyaw: 24, la: 62, le: -48, lr: 1.0, np: 24, ga: -10, ge: -50, gr: .84 }],
    [7.22, { hy: -1.56, hr: 66, lean: 18, hx: .46, bend: 12, hyaw: 32, la: 92, le: -16, lr: .98, np: 12, ga: 30, ge: -44, gr: .78 }],
    [7.46, { hy: -1.62, hr: 73, lean: 14, hx: .52, bend: 10, np: 8, ga: 42, ge: -40, gr: .86 }], [8.3, { hr: 74, lean: 15, bend: 12, np: 12 }],
  ],
};
// Walking: a foot stands still on the ground until it is so far from where it should be; then it steps. lift: metres, time: seconds of a step when it walks slowly and when it runs or strikes
export const STEP = { far: .30, turn: 38, lift: .13, time: [.36, .17], lead: .55, bob: .035, sway: .03 };
export const BREATH = { time: 3.6, chest: 1.6, hand: 1.4 };
export const SWAY = { rate: 2.1, hips: .07, chest: 5, hand: 7, blade: 15 }; // while it circles you: metres and degrees
export const FLINCH = { push: .42, stiff: 210, damp: 17, light: .55, heavy: 1, answer: 1.3 }; // a small give in the way of the blow: radians of push, and the spring that brings it back
