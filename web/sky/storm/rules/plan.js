// Stormbreak Isle · every measure and number of the plan in one place, for the rules, the land, the picture and the server.
// Pure data: no imports, no functions. x is east, z is south, metres and seconds. Why it is so: the team's PLAN.md.
export const MAP = {
  // One island, 104 by 76. Its outline (blobs of kit.js land()) and gentle hills [x, z, r, h]: nowhere too steep to walk.
  blobs: [[0, 0, 36], [-26, -6, 26], [26, -4, 26], [-6, -16, 24], [16, -13, 23], [-20, -12, 22], [2, 14, 22], [24, 6, 22], [-24, 7, 20]],
  hills: [[-16, -2, 9, 1.3], [25, -4, 8, 1.2], [-2, 23, 10, 1.6], [-39, -18, 8, 1], [18, 15, 8, .9]],
  // The way in: you land on the quay, walk the bridge, and the run begins where it touches the island.
  quay: { x: -80, z: 10, r: 6 }, bridge: { from: [-75, 10], to: [-47, 10], half: 1.7 }, gate: { x: -44, z: 10, r: 4 }, start: { x: -46, z: 10, yaw: Math.PI / 2 },
  // The five beacons, west to east along the north, as on the owner's page: B0 is the first you see from the bridge.
  beacons: [{ x: -31, z: 9 }, { x: -27, z: -12 }, { x: 0, z: -24 }, { x: 28, z: -17 }, { x: 33, z: 8 }],
  // Stone arches at the rim where the packs come from. at: just inside the arch; two for each beacon, never on the side of the middle.
  arches: [{ x: -27, z: 22 }, { x: -46, z: -7 }, { x: -25, z: -30 }, { x: 11, z: -32 }, { x: 45, z: -13 }, { x: 37, z: 20 }, { x: 8, z: 31 }],
  of: [[0, 1], [1, 2], [3, 2], [3, 4], [5, 4]], // beacon -> its arches
  // The worn paths from an arch to a beacon, `arch>beacon`: the points in between. They stop 4 m before the beacon.
  paths: { '0>0': [[-32, 16]], '1>0': [[-37, -1]], '1>1': [[-37, -8]], '2>1': [[-29, -22]], '3>2': [[7, -28]], '2>2': [[-19, -22], [-9, -26]], '3>3': [[19, -29.5]], '4>3': [[37, -17]], '5>4': [[37, 14]], '4>4': [[39, -5]] },
  lanes: [90, 90, 0, 315, 270], // the open side of each beacon in degrees (0 = south, 90 = east): 16 m of ground 5 m wide with nothing on it
  shrine: { x: 2, z: 1, r: 9 }, // the open middle: here the boss comes down
  rocks: [[-16, -28.5, 3], [-9, -32, 2], [-40.5, 2.5, 1.7], [43.5, -2.5, 2], [15.5, 15.5, 2.4], [22.6, 14, 1.8]], // [x, z, r], 3 m high
  trees: [[-19, -3.5], [-15, -5], [-14.5, -.5], [-19, 1], [22.5, -6.5], [26.8, -6], [23.5, -2], [27.6, -1.6], [13, -27.5], [17.5, -26.5], [15.5, -22.8],
    [-38, -20], [-41.5, -15.5], [-35.5, -24], [-5, 18.5], [0, 20.5], [-7, 23.5], [3.5, 25], [-1.5, 27.5]], // trunks of .45
  // The ten lines, without their two ends. None straight, no piece over 12 m, 2 m free on both sides.
  ways: {
    '0-1': [[-34, 1], [-28, -4]], '0-2': [[-25, 3], [-23, -7], [-13, -10], [-9, -19]], '0-3': [[-22, 11], [-12, 5], [-4, -3], [5, -5], [13, -12], [21, -11]],
    '0-4': [[-22, 14], [-13, 10], [-5, 13], [5, 9], [14, 10], [23, 6]], '1-2': [[-18, -15], [-11, -23], [-5, -20]],
    '1-3': [[-19, -10], [-10, -13], [-1, -10], [8, -15], [18, -12]], '1-4': [[-23.5, -7.5], [-11.5, -8.5], [-3, 0], [7, -1], [15, 5], [24, 3]],
    '2-3': [[5, -18], [13, -17], [21, -20]], '2-4': [[3, -14], [13, -10], [17, -1], [25, 3]], '3-4': [[33, -9], [30, 0]],
  },
};

// Strength follows the traveller's own level L, so a run takes everybody about as long: life x (1 + (L - 1) * life), level of every animal = L.
export const GROW = { life: .025 };
// For one run your own life is longer: many small knocks instead of one short duel. The server puts it in the stats of the run.
export const HERO = { life: 1.6 };
// How busy it is around you, stage by stage (first, second, third beacon, boss): blows at once and seconds between two.
export const PRESS = { most: [1, 2, 2, 2], gap: [1, .85, .7, .7] };

// Three roles. Each asks something else of your feet. dance: rows of `patterns` in rt_threats.js, the first is the one you learn it by.
export const ROLES = {
  runner:  { life: 120, pace: 4.4, hold: 0, points: 1, dance: 'tackle rush', species: ['vonkel', 'bambas', 'vliero', 'snippo'] },
  thrower: { life: 100, pace: 3.4, hold: 7, points: 1, dance: 'dart comet', species: ['theepo', 'tingel', 'lumi', 'kwaki'] },
  bearer:  { life: 240, pace: 3, hold: 0, points: 2, dance: 'sweep quake', shell: .5, r: .6, species: ['dakko', 'mosso', 'geodor', 'zegella'] }, // a guard: half of every blow, until a line or a full daze bar breaks it
};
export const GUARD = { small: 2.5 }; // seconds a bearer lies open after a line (elite and boss: LINE.open)
// Pack kinds: [runners, throwers, bearers]. Each beacon draws two that it repeats in turn; never the same pair twice in a run, the first beacon only from the first two.
export const PACKS = { chase: [4, 0, 0], mixed: [3, 1, 0], wall: [2, 0, 1], rain: [2, 2, 0], heavy: [1, 1, 1] };

export const BEACON = {
  near: 16, // metres: a kill counts for the nearest dark beacon within this
  wake: 26, // from here its first pack comes down the path
  points: [16, 24, 28], // to fill the meter: first, second, third beacon of the run
  lit: .45, // part of your life you get back when it lights
  rest: { r: 4, per: .08, most: .8, calm: 2.5 }, // beside a lit beacon, nobody after you for `calm` s: so much life a second, up to `most`
};
export const SPAWN = {
  glow: 2.2, // the arch and its path glow this long before anybody comes out
  small: 8, // so many small ones at once at most (engine: 12 bodies)
  next: 3, // a new pack is called when no more than so many are left near the beacon
  pause: 1.5, // at least this long after the last of a pack was called
  apart: .35, // seconds between two of a pack coming out
  escort: 3, // small ones that may still be there when the elite comes; the rest runs off
};
// The elite: a grown one with one trait. The beacon draws the animal, the run draws five traits without putting back.
export const ELITE = { life: [1100, 1500, 1900], pace: 4, r: .95, species: { vonkel: 'rush flare burst', vliero: 'swoop rush gale', tingel: 'flash pulse hail', dakko: 'tackle quake sweep', geodor: 'ram tremor quake' } };
export const TRAITS = {
  guard: { shell: .6 }, // never at the first beacon: there is no line yet
  swift: { pace: 5.6, rest: .65 }, // recovers in .65 of the time
  leader: { at: .55, calls: [3, 0, 0] }, // at 55% life one more pack, once
  rain: { every: 1.6, r: 1.7, stay: 4, most: 4 }, // leaves puddles: everybody in them is wet, so your lightning loves it
  ember: { every: .5, r: .9, stay: 2.4, damage: 6 }, // its trail glows and hurts: come from the side
};

// Lines. recharge = base + per metre: a short line along the rim is ready sooner than a long one through the middle.
export const LINE = { width: .75, base: 8, per: .1, open: 4.5, small: 26, again: 3.5, first: 1 }; // first: a new line is loaded at once
export const SHOW = { pack: [3, 0, 0], far: 9 }; // right after the first line: three runners from its other side, so you see what it does

export const BOSS = {
  species: 'donderwiek', scale: .55, life: 4500, shell: .55, pace: 4.6, r: 1.5, down: 10, wake: 3.2, // scale of the picture; down: metres from you where it lands; wake: seconds it takes
  pack: { every: 32, first: 14, small: 4, kinds: ['chase', 'chase', 'mixed'] }, // while it lives, so the lines have something to eat too
};

// Six upgrades. need: 'pet' | 'lightning or line' | 'line'. pair: goes well with. sign: the picture on the card.
export const UPGRADES = {
  rain:  { need: null, pair: ['spark', 'herd'], r: 1.6, stay: 4, most: 4, wet: 3, slow: .3 },
  spark: { need: 'lightning or line', pair: ['rain', 'feed'], reach: 5, to: 3, part: .4, again: .8 },
  wave:  { need: null, pair: ['feed', 'run'], reach: 4.5, angle: 1.9, push: 2.6, elite: 1, bump: 30, other: 15 },
  run:   { need: null, pair: ['wave', 'feed'], metres: 6, power: 70, long: 6, wide: 2.4, back: .5 },
  feed:  { need: 'line', pair: ['wave', 'herd', 'spark'], seconds: 3, most: .5 },
  herd:  { need: 'pet', pair: ['feed', 'rain'], every: 14, time: 5, who: 4 },
};
export const LIGHTNING = [1, 2, 3, 5, 27, 31, 32, 36]; // powers that count as lightning; also the staff and the weapons `thunder` and `storm`

// Loot, only things that exist. loose: yours when a beacon lights, when you step back on the bridge, or when you win. Lost on defeat.
export const LOOT = {
  every: 7, // points of small ones for one stone (loose)
  beacon: { stones: 2, shards: 2 }, // from the elite; banked in the same step, because the beacon lights
  win: { stones: 5, star: 1, shards: 4 },
  most: { stones: 20, star: 1, shards: 10 }, // the server's ceiling for one run
  kinds: { quartz: 4, reed: 3, jade: 2, amber: 2 }, // weights of the ordinary stones
  xp: { beacon: 2, win: 4 }, // times (35 + 2 x level): one of these is what a hunt gives
  cost: 3, // of the store of 12 hunts (pace.d)
};
