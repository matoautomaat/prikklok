// What an animal does between its strings, in its body: the habit of its kind (rt_habits.js) and the turn in the fight at half its life (rt_beat.js).
// The rules say what it is doing and where it runs; here is only the pose that goes with it. Nothing here ever looks like the sign of a blow:
// a blow stands still and shines, a habit moves and stays dark.
//   createHabits() -> { add(B, e, M, dt, age), hook(B, e), step(dt), clear() }
// A pose is a set of channels (echo/beasts/_move.js), laid over whatever the body does and eased in and out, so nothing jumps.
import { CH } from '../echo/beasts/_move.js';
const { sin, cos, min, max, abs, PI, exp } = Math, C = Object.fromEntries(CH.map((c, i) => [c, i])), TAU = PI * 2;
// one word for both sides (fy: both forelegs up). -> { channel: value }, one entry a channel
const BOTH = { fx: ['flx', 'frx', -1], fy: ['fly', 'fry', 1], fz: ['flz', 'frz', 1], fp: ['flp', 'frp', 1], hx: ['hlx', 'hrx', -1], hfy: ['hly', 'hry', 1], hz: ['hlz', 'hrz', 1], hfp: ['hlp', 'hrp', 1], ap: ['alp', 'arp', 1], as: ['als', 'ars', 1], ae: ['ale', 'are', 1] };
export const single = p => { const o = {}; for (const k in p) if (BOTH[k]) { const [l, r, s] = BOTH[k]; o[l] ??= p[k]; o[r] ??= p[k] * s; } for (const k in p) if (!BOTH[k]) o[k] = p[k]; return o; };
const ZERO = new Set(['tip', 'spin']); // never here: those turn the whole animal round
// u: 0..1 in this part, s: the side, n: the how-many-th, t: seconds of the fight
const up = u => sin(PI * min(1, u)), beat = (u, n = 1) => .5 - .5 * cos(TAU * u * n);
const hopping = u => ({ y: -.12 * (1 - up(u)), sq: -.14 + .3 * up(u), hfy: .12 * up(u), fy: .08 * up(u), w: 46 * up(u), ear: 30 * up(u), ap: 40 * up(u), as: 30 * up(u) });
const wheeze = t => ({ open: .55 + .35 * sin(t * 6.4), sq: .045 * sin(t * 6.4) });
const POSES = {
  // --- the nineteen
  dip: (u, s) => ({ y: -.13, lean: -20 * s, np: 16, hy: -18 * s, tail: 46, taily: 26 * s, sq: -.08, ap: -20 }),
  run: (u, s) => ({ y: -.05, lean: 13 * s, pitch: 14, np: -8, tail: 58, taily: -20 * s, ear: -40, ap: -34 }),
  plant: () => ({ y: -.17, z: -.1, sq: -.1, pitch: -9, np: 14, tail: 74, ear: 34, fx: .07, ap: 30, as: 40 }),
  whistle: (u, s, n, t) => ({ sq: .1 + .2 * u + .02 * sin(t * 44), hr: 4.5 * sin(t * 47) * u, np: -22 * u, w: 54 * u, wf: -.6 * u, up: .012 * abs(sin(t * 31)) * u, glow: u }),
  empty: (u, s, n, t) => ({ y: -.1, sq: -.13 + .03 * sin(t * 5), np: 24, hp: 16, hr: 10, w: -12, wf: -.3, lean: 6, open: .6 + .3 * sin(t * 5) }),
  click: u => ({ y: -.08, ap: 70, as: 30, ae: 20 + 70 * (1 - up(u)), wide: .4 }),
  'shut.shut': (u, s, n, t) => ({ y: -.2, sq: -.16, ap: 84, as: -14, ae: 104, np: 20, hp: 10, lid: .75, hr: 1.4 * sin(t * 21) }),
  rise: () => ({ up: .12, pitch: -34, w: 62, tail: 34, np: -14 }),
  over: u => ({ pitch: 14 - 22 * u, w: 64 * cos(u * 9), wf: .2, np: 16, tail: -34, roll: 9 * sin(u * 8) }),
  hop: hopping,
  yawn: u => ({ np: -30 * up(u), hp: -18 * up(u), open: 1.4 * up(u), sq: .14 * up(u), fz: .2 * up(u), y: -.05, lid: .7, ear: -30 }),
  sleep: (u, s, n, t) => ({ y: -.23 - .012 * sin(t * 2.1), np: 34, hp: 20, hr: 12, lid: 1, sq: .05 * sin(t * 2.1), ear: -34, tail: -20, fz: .1 }),
  'off.off': () => ({ pitch: -30, w: 58, np: -8, hp: 14, tail: 26 }),
  wheel: (u, s) => ({ roll: -24 * s, w: 22, wt: 8, pitch: 6, hy: 16 * s, tail: -10 }),
  ring: (u, s, n) => ({ np: 6 + 40 * up(u), hp: 20 * up(u), hr: (n % 2 ? 42 : -42) * up(u), yaw: (n % 2 ? 14 : -14) * up(u), [n % 2 ? 'fry' : 'fly']: .34 * up(u), pitch: -8 * up(u), tail: 40, y: .03 }),
  curl: () => ({ y: -.14, bend: 22, np: 40, hp: 34, tail: 40, sq: -.06 }),
  ball: (u, s, n, t) => ({ y: -.25, bend: 32, np: 52, hp: 46, pitch: 10, tail: 78, sq: -.05, lid: 1, lean: 5 * sin(t * 8.5), ear: -50 }),
  belly: (u, s, n, t) => ({ y: .05, pitch: -64, bend: -12, np: 26, hp: 24, fy: .42 + .04 * sin(t * 9), fz: .1, fx: .06, fp: 30, tail: -30, lean: 9 * sin(t * 4.2), ...wheeze(t) }),
  'runup.back': u => ({ np: 22, hp: 12, pitch: 7, tail: 30, ear: -20, y: -.04 }),
  'runup.scrape': (u, s, n) => ({ y: -.1, np: 38, hp: 20, pitch: 13, tail: 56, ear: -34, [n % 2 ? 'frz' : 'flz']: .16 * cos(u * TAU), [n % 2 ? 'fry' : 'fly']: .16 * max(0, sin(u * TAU)), lean: (n % 2 ? 4 : -4) }),
  dark: () => ({ y: -.12, sq: -.16, ear: -50, lid: .7, glow: -.8, np: 18, tail: -20, ap: 20, ae: 60 }),
  'zigzag.hop': (u, s, n) => ({ ...hopping(u), lean: (n % 2 ? -18 : 18) * s, glow: -.6 }),
  light: u => ({ sq: .2 * up(u + .2), ear: 56, glow: 1.6 * min(1, u * 2), np: -24, wide: .8, tail: 30, ap: 60, as: 50 }),
  sham: (u, s) => { const k = u < .55 ? 1 : -min(1, (u - .55) / .16); return { yaw: -46 * k, roll: -18 * k, taily: 64 * k, np: -8, tail: 20, w: 20, wide: -.2 }; }, // the same way round as the real one, but slack and without light
  still: () => ({ np: -14, hr: 22, tail: -14, lid: .35, sq: -.04 }),
  'sip.off': hopping,
  sip: (u, s, n, t) => ({ y: -.17, pitch: 28, np: 34, hp: 24 + 5 * sin(t * 13), ap: 60, ae: 60, tail: 20, lid: .5, sq: .1 * u, hfy: .05 }),
  full: () => ({ sq: .3, np: -20, pitch: -12, y: .03, as: 50, lid: .3 }),
  'house.shut': () => ({ sq: -.2, ear: -70, np: 24, y: -.04 }),
  house: (u, s, n, t) => ({ sq: -.3 + .012 * sin(t * 17), np: 44, hp: 20, ear: -96, y: -.05, lid: 1 }),
  leaf: u => ({ np: -18, hp: -10, hr: 12, tail: 62, sq: .1 * up(u), bend: -6, wide: .5 }),
  'mock.off': () => ({ pitch: -12, np: -12, tail: 40, w: 20, ear: 30 }),
  rush: () => ({ pitch: 9, np: -14, open: 1, tail: 56, ear: -30, y: -.04 }),
  'mock.stop': (u, s, n, t) => ({ y: -.14, z: -.16, pitch: -16, fz: .18, np: -10, hy: 30 * sin(t * 24), hr: 12 * sin(t * 24 + 1), tail: 50, open: .4 }),
  tap: (u, s, n) => ({ [n % 2 ? 'arp' : 'alp']: 60 + 96 * up(u), [n % 2 ? 'ars' : 'als']: 26, y: .06 * up(u) - .05, sq: .08 * up(u), hr: (n % 2 ? 14 : -14) * up(u), np: 8, tail: 20 }),
  tired: (u, s, n, t) => ({ y: -.13, pitch: 24, np: 30, hp: 12, ap: 12, as: -6, ear: -34, tail: -26, lean: 6, w: -24, wf: -.5, ...wheeze(t) }),
  fan: u => ({ wf: -u, w: 56 * u, sq: .16 * u, np: -10, tail: 40 }),
  stare: (u, s, n, t) => ({ wf: -1, w: 58, sq: .17, np: 6, wide: 1, tail: 46, hr: 3 * sin(t * 1.6) }),
  'stare.blink': (u, s, n, t) => ({ wf: -.1, w: -8, sq: -.1, y: -.08, np: 24, hp: 14, hr: 14, lid: .5 + .5 * sin(t * 7) }),
  lift: u => ({ hly: .13 * u, hlz: -.02 * u, hlp: 40 * u, np: -10 * u, x: -.02 * u }),
  poise: (u, s, n, t) => ({ hly: .13, hlz: -.02, hlp: 40, x: -.02, np: -16, hp: 14, sq: .05, wide: .8, hy: 4 * sin(t * 1.3) }),
  'heron.blink': (u, s, n, t) => ({ hly: .1, hlp: 34, x: -.02, y: -.05, np: 24, hp: 26, lean: 3 * sin(t * 2.2), lid: .55 + .45 * sin(t * 5) }),
  'spiral.light': () => ({ sq: .14, glow: 1, np: -14, taily: 0, w: 30 }),
  spiral: (u, s, n, t) => ({ roll: -20 * s, taily: 38 * sin(t * 7), np: 6, w: 24 * sin(t * 7), glow: .5 }),
  'spiral.tail': (u, s) => ({ yaw: 40 * s, taily: 60 * s, roll: -14 * s, tail: 16 }),
  // the Mooguard: it shakes the bell on its neck at you; walking backwards for its run it holds the horns low; out of breath it hangs on its pole and keeps looking
  toll: (u, s, n) => ({ y: -.05, np: 8, bend: 6, hr: (n % 2 ? 22 : -22) * sin(u * TAU), arp: 10 }),
  'toll.back': (u, s, n, t) => ({ y: -.07, pitch: 14, np: 12, hp: -14, hr: 4 * sin(t * 7), clx: 24 }),
  // ONLY TO FIGHT
  bristle: (u, s, n, t) => ({ y: -.16, z: -.06, np: 20, hp: -18, pitch: 6, open: .6 * u, glow: u, hr: 3 * sin(t * 38), tail: -10 }),
  wreck: (u, s, n, t) => ({ y: -.16, pitch: 8, alp: -30, als: -12, ale: 26, arp: -20, ars: -8, are: 20, lean: 2 * sin(t * .9), glow: -.7 }),
  peer: (u, s, n, t) => ({ y: .05, pitch: -11, ap: 22, as: 42, ae: 20, lean: 7 * sin(t * 2.2), glow: .9 }),
  wade: (u, s, n, t) => ({ y: .01, np: -14, hp: 12, w: 16, hr: 8 * sin(t * 5), lean: 6 * s }),
  reed: (u, s, n, t) => ({ y: .03, np: -20, hp: -52, pitch: -12, w: -10, lean: 3 * sin(t * 2), glow: -1 }),
  rock: (u, s, n, t) => ({ lean: (n % 2 ? 9 : -9) * up(u), x: (n % 2 ? .04 : -.04) * up(u), hr: (n % 2 ? -9 : 9) * up(u), ap: 40, ae: -16, w: 10 + 14 * n * up(u) }),
  paw: (u, s, n, t) => ({ y: -.05, pitch: 7, np: 20, hp: 10, fry: .10 * up(u), frz: .14 * sin(u * PI * 2), lean: -4, tail: 20, glow: .8 }),
  hoofset: (u, s, n, t) => ({ y: -.10, z: -.08, pitch: 10, np: 26, hp: 12, lean: 2 * sin(t * 34), tail: 28, glow: 1.2 }),
  gargoyle: (u, s, n, t) => ({ y: -.03, pitch: -4, np: 12, hp: -10, w: -12, glow: -1.6 }),
  oneeye: (u, s, n, t) => ({ y: -.01, np: -8, hy: 26 * sin(t * 2), hr: 12 * s, w: 10, glow: 1 }),
  flit: (u, s, n, t) => ({ up: .12 + .06 * sin(t * 9), w: 30 * sin(t * 17), roll: 9 * s, pitch: 6, glow: .6 }),
  hang: (u, s, n, t) => ({ up: .16, z: -.06, pitch: -20, w: 52 + 6 * sin(t * 30), wt: -20, np: -8, glow: 1.3 }),
  encircle: (u, s, n, t) => ({ np: 18, hp: -12, w: 14 + 10 * sin(t * 6), roll: 6 * s, glow: .8 }),
  rear: (u, s, n, t) => ({ np: -22, hp: 16, fwd: -.10, w: 48, open: .8, glow: 1.4 }),
  slink: (u, s, n, t) => ({ y: -.12, pitch: 5, np: 12, hp: -12, lean: 6 * s, ear: -20, glow: .8 }),
  snip: (u, s, n, t) => ({ y: -.03, pitch: -16, np: 12, fy: .16, fz: .10, fx: .10 - .12 * up(u), fp: -30, glow: 1.2 }),
  bob: (u, s, n, t) => ({ y: .08 * sin(u * PI * 2), pitch: -8 * sin(u * PI * 2), np: 4, glow: 1 }),
  'hoist.back': (u, s, n, t) => ({ y: -.07, pitch: 14, np: 12, hp: -14, hr: 4 * sin(t * 7), clx: 24 }),
  'toll.tired': (u, s, n, t) => ({ y: -.1, pitch: 12, bend: 12 + 4 * sin(t * 6), np: -14, hp: -4, arp: 24, are: 30, clx: -8, open: .35 + .25 * sin(t * 6) }),
  'hoist.tired': (u, s, n, t) => ({ y: -.1, pitch: 12, bend: 12 + 4 * sin(t * 6), np: -14, hp: -4, arp: 24, are: 30, clx: -8, open: .35 + .25 * sin(t * 6) }),
  'pound.tired': (u, s, n, t) => ({ y: -.1, pitch: 12, bend: 12 + 4 * sin(t * 6), np: -14, hp: -4, arp: 24, are: 30, clx: -8, open: .35 + .25 * sin(t * 6) }),
  'rap.tired': (u, s, n, t) => ({ y: -.1, pitch: 12, bend: 12 + 4 * sin(t * 6), np: -14, hp: -4, arp: 24, are: 30, clx: -8, open: .35 + .25 * sin(t * 6) }),
  // the other ranks of the herd: the Hornlance raps its spear on the rim of its shield; the Ironyoke pounds the ground with the foot of its hammer; the Horncaptain hoists its blade and calls
  rap: (u, s, n) => ({ y: -.06, bend: 6, arp: 46 - 20 * sin(u * TAU), are: 40, ars: -20, clz: 26 + 16 * sin(u * TAU), alp: 40, ale: 50, als: 4, np: 6, hr: 6 * s }),
  pound: (u, s, n) => ({ y: -.04 - .05 * sin(u * PI), arp: 34 * sin(u * PI), are: 20, bend: 4, np: 10, hr: (n % 2 ? 5 : -5) }),
  hoist: (u, s, n, t) => ({ y: .01, bend: -8, arp: 96, ars: 16, are: 6, clx: 6 + 4 * sin(t * 6), np: -14, open: .8 * sin(u * PI), alp: 10, als: 30 }),
  // --- for everybody: you only run, or you strike without stopping
  sink: () => ({ y: -.2, sq: -.12, pitch: 9, np: 18, ear: -44, tail: 34, w: 30, ap: -30 }),
  dash: () => ({ y: -.07, pitch: 11, np: -6, ear: -50, tail: 40, open: .5, ap: -44 }),
  block: () => ({ y: -.15, z: -.12, sq: -.04, pitch: -14, np: 14, ear: 40, tail: 30, fx: .1, fz: .12, w: 40, as: 60, ap: 40 }),
  brace: () => ({ y: -.14, z: -.1, sq: -.1, pitch: 12, np: 22, hp: 10, ear: -44, tail: 20, w: 40, wf: -.4, as: 30, ap: 40, ae: 60, lid: .3 }),
  // --- the giants, one for each part of the fight
  stalk: (u, s, n, t) => ({ y: -.13, np: 26, hp: -14, lean: 5 * s, hy: -10 * s, tail: 30, taily: 26 * sin(t * 2.6) }),
  burn: (u, s, n, t) => ({ y: -.06, wf: u, sq: .06 + .08 * u, np: -14, hp: -10, open: .5 * u, glow: 1.6 * u, hr: 1.5 * sin(t * 30) * u }),
  rage: (u, s, n, t) => ({ pitch: -24, np: -22, hp: -16, y: .06, open: 1.6 * up(u), hr: 5 * sin(t * 31), fy: .12, tail: -14, glow: 1.4, sq: .06 }),
  coil: (u, s, n, t) => ({ bend: 18, lean: 14 * s, np: -10, hy: 22 * s, earo: -26 + 14 * sin(t * 9), taily: 20 * s }),
  root: (u, s, n, t) => ({ y: -.12, bend: 24 * u, np: 18, hp: 28, alp: 50 * u, arp: -50 * u, earo: 14 * sin(t * 13), glow: .6 }),
  hunt: (u, s, n, t) => ({ bend: 30, np: -26, hp: -26, open: 1, earo: -44, taily: 18 * sin(t * 12) }),
  lure: (u, s, n, t) => ({ y: -.07, open: -.7, hp: 8, pitch: 4, hr: 5 * sin(t * 1.7), as: 10 * sin(t * 1.3), glow: .6 }),
  'lure.blink': (u, s, n, t) => ({ y: -.14, open: .3 + .2 * sin(t * 5), pitch: 12, hp: 14, as: -24, lean: 7, lid: .6, glow: -.4 }),
  flood: u => ({ pitch: -16, open: .9 * u, as: 56 * up(u), sq: .12 * u, tail: 24 }),
  under: u => ({ y: -.34 * u, pitch: 30 * u, as: -40 * u, open: -1, tail: 40 * u }),
  'wheel.wheel': (u, s) => ({ roll: -22 * s, w: 24, wf: -1.1, hy: 14 * s, pitch: 4 }),
  perch: (u, s, n, t) => ({ np: -20, hp: -10, wf: -1.1, w: 30 + 14 * sin(t * 6), glow: .8, open: .4 }),
  fall: () => ({ y: -.12, sq: -.06, pitch: 15, np: -10, w: 56, wf: -1.1, tail: -16 }),
  stride: (u, s, n, t) => ({ pitch: 18, hp: -16, alp: 30 + 24 * sin(t * 4), arp: 30 - 24 * sin(t * 4), as: 16, lean: 5 * sin(t * 4) }),
  shift: u => ({ sq: -.12, wf: .9, as: 70 * up(u), twist: 50 * up(u), pitch: 10 }),
  reply: () => ({ pitch: -14, ap: 84, ae: 96, np: 8, hp: 10, sq: .06 }),
};
// Half way: one loud moment, and after that a little of it stays.
const TURN = {
  wild: [(u, t) => ({ pitch: -20 * up(u), np: -28 * up(u), hp: -12 * up(u), open: 1.4 * up(u), sq: .2 * up(u), ear: 44 * up(u), tail: 60 * up(u), w: 62 * up(u), wf: -.8 * up(u), as: 70 * up(u), ap: 40 * up(u), hr: 6 * sin(t * 34) * up(u), glow: up(u) }), { np: -5, pitch: 3, ear: 10, tail: 12 }],
  tired: [(u, t) => ({ y: -.18 * up(u), np: 34 * up(u), hp: 14 * up(u), pitch: 10 * up(u), ear: -40 * up(u), tail: -20 * up(u), w: -24 * up(u), ap: 10 * up(u), lean: 8 * up(u), ...wheeze(t) }), { np: 9, y: -.045, ear: -16, tail: -10 }],
  sly: [(u, t) => ({ y: -.15 * up(u), np: 22 * up(u), hp: -20 * up(u), hr: 24 * up(u), lean: -12 * up(u), lid: .55 * up(u), ear: -30 * up(u), tail: 34 * up(u), taily: 34 * sin(t * 5) * up(u), w: 30 * up(u), as: 24 * up(u) }), { hr: 6, y: -.03, ear: -8 }],
};
export const poseFor = q => POSES[q.id + '.' + q.k] || (['end', 'broken'].includes(q.k) ? null : POSES[q.k]) || null;

export function createHabits() {
  const all = new Map(); let age = 0;
  function meet(B, e) { let s = all.get(B); if (!s || s.e !== e) { if (s) s.off = true; all.set(B, s = { B, e, at: new Float64Array(CH.length), q: null, part: '', t: 0, mood: e.mood || null, call: 9, tick: -9, leaves: 0, leaf: 9, f: null }); } return s; }
  // Between two steps of the rules the picture goes on by itself, so a hop is smooth on every screen.
  function add(B, e, M, dt) {
    const s = meet(B, e), A = M.act, q = e.habit, alive = e.hp > 0 && !(e.stun > 0) && !(e.broken > 0) && !e.peaceful, want = s.want ||= new Float64Array(CH.length); s.tick = age; want.fill(0);
    if (e.mood && e.mood !== s.mood) { s.mood = e.mood; s.call = 0; } s.call += dt;
    if ((e.leaves || 0) !== s.leaves) { if (e.leaves > s.leaves) s.leaf = 0; s.leaves = e.leaves || 0; } s.leaf += dt; // it counts your cuts
    const lay = (raw, k = 1) => { const p = single(raw); for (const n in p) if (!ZERO.has(n) && C[n] !== undefined) want[C[n]] += p[n] * k; };
    if (alive && !e.cue) {
      const make = q && poseFor(q);
      if (make) { const part = q.k + q.n; if (s.q !== q || s.part !== part) { s.q = q; s.part = part; s.t = q.t; } else s.t = min(q.time, max(q.t, min(q.t + .04, s.t + dt))); lay(make(q.time > 0 ? min(1, s.t / q.time) : 1, q.side || 1, q.n || 1, age)); }
      else if (s.leaf < .3) lay(e.boss ? POSES.reply() : POSES.leaf(s.leaf / .3), .6);
      if (s.mood && TURN[s.mood]) { if (s.call < .75) lay(TURN[s.mood][0](s.call / .75, age)); else if (!make) lay(TURN[s.mood][1]); }
    }
    if (!q) s.q = null;
    const k = 1 - exp(-dt * (e.cue ? 20 : 15));
    for (let i = 0; i < want.length; i++) { s.at[i] += (want[i] - s.at[i]) * k; if (abs(s.at[i]) > 1e-4) A[i] += s.at[i]; }
    A[C.lid] = min(1, max(0, A[C.lid]));
    return !!(q || s.call < .75);
  }
  // For a body that has no other layer (the giants). It keeps to whoever was there first, and lets go again.
  function hook(B, e) { const s = meet(B, e); if (s.f && !s.off && age - s.tick < .6) return; const was = B.touch?.habits ? B.touch.was : B.touch, f = (M, dt, mood) => { mood = was ? was(M, dt, mood) || mood : mood; const now = all.get(B); if (now && now.f === f) add(B, now.e, M, dt); return mood; }; f.habits = true; f.was = was; s.f = f; s.tick = age; B.touch = f; }
  return { add, hook, step(dt) { age += dt; }, clear() { for (const s of all.values()) if (s.f && s.B.touch === s.f) s.B.touch = s.f.was || null; all.clear(); } };
}
