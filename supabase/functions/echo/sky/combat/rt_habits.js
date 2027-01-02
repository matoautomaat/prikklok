// The one habit of every kind: what it does between its strings, and what you can learn from it. A habit never hurts by itself;
// what comes after it is an ordinary string with its ordinary signs. No clock, no picture; chance only from F.rand.
//
// It also notices what you do, from what everybody can see (your blows, your running, your rolls), never sooner than a quarter of a second:
//   you strike without stopping   it springs back, shuts its shell or braces itself and strikes through (HAMMER)
//   you only run away             a quick one runs in front of you and stops (cut)
//   you have just rolled          a new string waits until you can roll again (patient)
//
// State for the picture: e.habit = { id, k, n, t, time, side }.  Events: habit { to, from, id, k, n, time, side }; the last one is 'end' or 'broken'.
import { Math } from './rt_exact.js';
import { DT, clamp, dist, emit, spot, turn, yawTo } from './rt_space.js';
import { KITS, parse } from './rt_kits.js';
import { go, rate } from './rt_walk.js';

const LAIR = 11; // metres a giant walks away from where it lives (LEASH in rt_brain.js)
export const REACT = .25; // seconds before anybody answers what it saw
const HOT = 2.5, ANGRY = 8, CHASE = 7; // so much striking; seconds between two answers to it; seconds between two times that it cuts you off
const WAIT = 1.2; // so long it holds on to the string that belongs to its habit, when it is not its turn yet
const BROKEN = 56; // ticks it stands open when you break its habit

// A string: from m, to m, tag, line, opening ticks, and what you then see it do (after).
const S = (from, to, tag, line, open, after, more) => ({ from, to, tag, line, open, after, steps: parse(line, more) });
const G = (from, to, tag, line, open, after) => S(from, to, tag, line, open, after, 0); // of a giant
// A part: name, ticks, how it moves, options. Options: v m/s · r metres from you · n so many times in a row · open: it stands open in it ·
// guard: { let, front } what a cut still does to its shell · breaks: 'strong' | 'side' | 'two' what breaks the habit · bait: it waits for your blow · slow: how fast it turns
const P = (k, ticks, move = 'still', o = {}) => ({ k, ticks, move, ...o });
// from, to: metres · every: after so many strings · trick: it only seems to strike · when: 'press' also at once when you hammer · 'third' only after your third cut · ways: one of these, by chance
const H = (id, o, ...ways) => ({ id, from: 0, to: 9, every: 2, ...o, ways: ways.map(([parts, then, ...more]) => ({ parts: parts.flatMap(p => Array.from({ length: p.n || 1 }, (_, i) => ({ ...p, n: i + 1 }))), then: then || null, else: more[0] || null })) });

export const HABITS = {
  // It dips to one side, runs round you and comes from there. Turn with it: when it plants its feet it stands still for a moment.
  vonkel: H('round', { to: 6 }, [[P('dip', 9), P('run', 40, 'arc', { v: 6.6, r: 2.5 }), P('plant', 16)], S(0, 4.5, '', 'nip24 14 claw18', 44)]),
  // The lid whistles: three stones come. After that the kettle is empty.
  theepo: H('boil', { every: 3, to: 11 }, [[P('whistle', 38)], S(0, 12, 'S', 'lob27 16 lob20 16 lob20', 96, 'empty')]),
  // Two clicks and the shell is shut. A third cut opens it, or walking away.
  porsela: H('shut', { when: 'press', to: 4 }, [[P('click', 12), P('shut', 46, 'still', { guard: { let: .4 }, breaks: 'strong' })], S(0, 4, '', 'shove24 18 back20', 40)]),
  // Come close and it floats over your head. It shoots from the other side.
  zijdra: H('over', { to: 3.4 }, [[P('rise', 10), P('over', 34, 'past', { v: 11, r: 5, lift: 1.7, free: true })], S(0, 9, 'S', 'spit26 16 spit20', 40)]),
  // Hop, hop, and the third one is the jump.
  bambas: H('hops', { from: 1.6, to: 8 }, [[P('hop', 17, 'hop', { n: 2, v: 2.6 })], S(0, 9, 'C', 'pounce24 14 claw18', 42)]),
  // It falls asleep. Two cuts are free, the third one wakes it.
  mosso: H('doze', { to: 7 }, [[P('yawn', 24), P('sleep', 104, 'still', { open: true })], S(0, 6, '', 'thump26 22 shove24', 46)]),
  // It strikes and is gone: out of reach, half round, and down again. Wait for it.
  vliero: H('off', { every: 1, to: 6 }, [[P('off', 28, 'back', { v: 8.5, lift: .7 }), P('wheel', 34, 'arc', { v: 6.4, r: 6.2, lift: .7 })], S(3, 10, 'C', 'pounce26 16 nip18', 42)]),
  // As many bells, so many beams.
  tingel: H('count', { to: 11 }, ...[1, 2, 3].map(n => [[P('ring', 15, 'still', { n })], S(0, 12, 'S', ['line27', 'line22', 'line22'].slice(0, n).join(' 18 '), 28 + 12 * n)])),
  // It rolls up. Leave the ball alone and the belly comes free; hammer on it and it unrolls into you.
  dakko: H('roll', { when: 'press', to: 4 }, [[P('curl', 12), P('ball', 52, 'still', { guard: { let: .25 }, count: 3 }), P('belly', 58, 'still', { open: true })], S(0, 5, '', 'shove25 20 claw22', 44)]),
  // It walks backwards for its run and scrapes twice. Stand aside, twice: then it is out of breath.
  geodor: H('runup', { every: 3, to: 5 }, [[P('back', 40, 'back', { v: 4.6 }), P('scrape', 15, 'still', { n: 2 })], S(0, 9, 'C', 'dash32 30 thump26', 116, 'tired')]),
  // The lamp goes out and it jumps away, it hops left, right, left. Light again: now it comes.
  lumi: H('zigzag', { to: 9 }, [[P('dark', 24, 'back', { v: 7.5, lift: .45 }), P('hop', 14, 'zig', { n: 3, v: 6 }), P('light', 12)], S(0, 6, '', 'puff24 14 puff20', 42)]),
  // A stroke with a dry brush: no drop, no light, nothing comes. The second one is real.
  inkra: H('sham', { trick: true, to: 5 }, [[P('sham', 26, 'still'), P('still', 16)], S(0, 6, '', 'back24 16 nip18', 46)]),
  // It hops away to drink from its own bowl and gets a little back. Two cuts spill it.
  kwaki: H('sip', { to: 6 }, [[P('off', 22, 'back', { v: 6.5, lift: .5 }), P('sip', 62, 'still', { breaks: 'two', sip: .05 }), P('full', 14)], null]),
  // Its house towards you, and it turns slowly. Walk round it.
  zegella: H('house', { when: 'press', to: 4 }, [[P('shut', 12), P('house', 84, 'still', { guard: { let: .35, front: true }, breaks: 'side', slow: .022 })], S(0, 4.5, '', 'shove27 20 nip20', 42)]),
  // It counts: a leaf goes up for every cut, and after the third it strikes. Two cuts, one step back.
  lotil: H('third', { when: 'third' }, [[P('leaf', 10)], S(0, 5, 'R', 'back24 18 claw20', 60)]),
  // It jumps back, storms at you and stops short, shaking its head. Only after that it bites.
  snippo: H('mock', { trick: true, to: 9 }, [[P('off', 24, 'back', { v: 7, lift: .3 }), P('rush', 30, 'to', { v: 8, r: 1.9 }), P('stop', 18)], S(0, 4, '', 'nip24 14 nip16 14 nip16', 66)]),
  // Three taps give the beat; four blows fall on it. Then its arms are tired.
  trommo: H('roll4', { every: 3, to: 5 }, [[P('tap', 14, 'still', { n: 3 })], S(0, 5.5, '', 'thump26 18 thump26 18 thump26 18 thump26', 108, 'tired')]),
  // It fans its feathers and stares. Strike and it answers; wait and it blinks.
  oeli: H('stare', { to: 7 }, [[P('fan', 12), P('stare', 74, 'still', { bait: 3.8 }), P('blink', 62, 'still', { open: true })], S(0, 9, 'R', 'puff24 18 claw20', 40)]),
  // Its light goes round you, closer every time. When the tail turns, it strikes.
  // It lifts one leg and stands like a reed. Strike and its bill answers; wait and it nods off for a moment.
  sleet: H('heron', { to: 8 }, [[P('lift', 14), P('poise', 70, 'still', { bait: 3.8 }), P('blink', 60, 'still', { open: true })], S(0, 9, 'R', 'nip26 18 back20', 42)]),
  // Twice it shakes the bell on its neck: then the push comes, and the heavy one behind it. That one costs it its breath. Or it walks backwards for its run.
  mooguard: H('toll', { every: 2, to: 8 }, [[P('toll', 22, 'still', { n: 2 })], S(0, 6, 'H', 'shove28 26 cleave!', 100, 'tired')], [[P('toll', 22), P('back', 44, 'back', { v: 4.4 })], S(0, 12, 'C', 'stampede!', 70)]),
  // ONLY TO FIGHT. The hound goes round you low, its nose on you; when it stops, it comes.
  brinehound: H('prowl', { every: 2, to: 9 }, [[P('stalk', 50, 'arc', { v: 5, r: 4.4 }), P('bristle', 16)], S(0, 9, 'C', 'pounce24 16 nip20', 54)]),
  // It pulls everything in and is a wreck. Strike it and it answers; wait, and it opens to look where you are.
  wreckclaw: H('wreck', { every: 2, to: 7 }, [[P('curl', 14), P('wreck', 74, 'still', { bait: 3.8 }), P('peer', 62, 'still', { open: true })], S(0, 9, 'R', 'claw26 20 back22', 48)]),
  // Three long steps to your side; there it stands like a reed. Then it pecks twice.
  reedwraith: H('wade', { every: 2, to: 8 }, [[P('wade', 42, 'arc', { v: 4.6, r: 3.4 }), P('reed', 20)], S(0, 9, '', 'nip24 16 nip18', 52)]),
  // It rocks like a branch, three times. At the third it is there, and both sickles after it.
  leafreaper: H('branch', { every: 2, to: 8 }, [[P('rock', 18, 'still', { n: 3 })], S(0, 9, 'C', 'dash26 18 claw20 16 claw18', 62)]),
  // It scrapes the ground, and runs; what it runs past it turns and hooks.
  thornboar: H('scrape', { every: 2, to: 9 }, [[P('paw', 20, 'still', { n: 2 }), P('hoofset', 16)], S(0, 9, 'C', 'dash28 18 claw22', 56)]),
  // It is a statue again. Strike it and it answers; wait, and it looks with one eye whether you are still there.
  eavesfang: H('statue', { every: 2, to: 7 }, [[P('gargoyle', 66, 'still', { bait: 3.8 }), P('oneeye', 54, 'still', { open: true })], S(0, 9, 'R', 'claw26 20 claw22', 50)]),
  // It flutters round you as round a lamp, hangs there, and is at your face.
  shroudwing: H('lantern', { every: 2, to: 8 }, [[P('flit', 46, 'arc', { v: 5, r: 3.6 }), P('hang', 18)], S(0, 9, 'C', 'claw22 14 claw18', 54)]),
  // It winds round you in the grass, rises, and bites twice.
  weirfang: H('coil', { every: 2, to: 8 }, [[P('encircle', 48, 'arc', { v: 4.8, r: 3.6 }), P('rear', 18)], S(0, 9, 'C', 'nip24 16 nip20', 54)]),
  // It goes round you, low; whets its blades, snip; and comes in with both.
  shearlynx: H('whet', { every: 2, to: 9 }, [[P('slink', 44, 'arc', { v: 5.6, r: 4.2 }), P('snip', 18, 'still', { n: 2 })], S(0, 9, 'C', 'pounce24 14 claw18 14 claw16', 58)]),
  // Up and down on its place to music that is not there; then its teeth and its shoulder.
  hollowmount: H('bob', { every: 2, to: 8 }, [[P('bob', 20, 'still', { n: 3 })], S(0, 9, 'C', 'dash26 20 nip22', 58)]),
  hornlance: H('rap', { every: 2, to: 9 }, [[P('rap', 20, 'still', { n: 2 })], S(0, 7.5, 'H', 'shove26 24 pike!', 84, 'tired')]),
  ironyoke: H('pound', { every: 3, to: 7 }, [[P('pound', 26, 'still', { n: 3 })], S(0, 4.5, 'L', 'shove32 30 maul!', 120, 'tired')]),
  horncaptain: H('hoist', { every: 2, to: 8 }, [[P('hoist', 20, 'still', { n: 2 })], S(0, 5.5, 'H', 'back28 24 moonfall!', 96, 'tired')], [[P('hoist', 22), P('back', 40, 'back', { v: 4.4 })], S(0, 12, 'C', 'stampede!', 70)]),
  lampio: H('spiral', { to: 8 }, [[P('light', 12), P('spiral', 62, 'spiral', { v: 6.4, r: 2.2 }), P('tail', 12)], S(0, 5, '', 'back24 16 claw20', 44)]),
};
// The giants: one for each part of the fight, so that each part is another fight.
export const PHASES = {
  nian: [ // stalks you · burns at a distance · rages and is worn out
    H('stalk', { to: 14 }, [[P('stalk', 64, 'arc', { v: 4.2, r: 5.8 })], G(0, 14, 'C', 'dash32 26 horns!', 112)]),
    H('burn', { to: 14 }, [[P('burn', 40)], G(0, 14, 'H', 'puff30 24 furnace!', 140)]),
    H('rage', { to: 14 }, [[P('rage', 30)], G(0, 14, '', 'dash30 22 back28 24 claw28 30 quake!', 132, 'tired')])],
  krakel: [ // winds itself round you · lies still and lets it rain · hunts
    H('coil', { to: 12 }, [[P('coil', 62, 'spiral', { v: 5.6, r: 3.4 })], G(0, 14, 'H', 'nip30 24 sweep!', 114)]),
    H('root', { to: 14 }, [[P('root', 44)], G(0, 14, 'S', 'lob30 24 lob28 24 lob28 28 hail!', 118)]),
    H('hunt', { from: 3, to: 14 }, [[P('hunt', 44, 'to', { v: 6.4, r: 3.4 })], G(0, 14, 'H', 'back28 24 scythe!', 118)])],
  diepbek: [ // waits with its lamp · pulls back behind its water · comes from below
    H('lure', { to: 14 }, [[P('lure', 84, 'still', { bait: 5 }), P('blink', 60, 'still', { open: true })], G(0, 14, 'H', 'nip30 24 lashes!', 112)]),
    H('flood', { to: 14 }, [[P('flood', 40, 'back', { v: 4.6 })], G(0, 14, 'L', 'spit30 26 flood!', 114)]),
    H('under', { to: 14 }, [[P('under', 34)], G(0, 14, 'C', 'pounce32 28 pounce30 30 plunge!', 122)])],
  donderwiek: [ // draws wide circles · sits and calls the storm · falls out of the sky until it is worn out
    H('wheel', { to: 14 }, [[P('wheel', 60, 'arc', { v: 8, r: 7.5, lift: 1.1 })], G(0, 14, 'C', 'pounce32 24 swoop!', 112)]),
    H('perch', { to: 14 }, [[P('perch', 38, 'back', { v: 9, lift: 1.4 }), P('perch', 34)], G(0, 14, 'S', 'line30 22 line28 22 line28 28 flash!', 122)]),
    H('fall', { to: 14 }, [[P('fall', 30)], G(0, 14, 'C', 'pounce30 26 pounce30 26 pounce30 32 plunge!', 134, 'tired')])],
  holle: [ // walks straight at you · passes to your other side · answers your blows
    H('stride', { from: 3.4, to: 14 }, [[P('stride', 70, 'to', { v: 3.4, r: 3.4 })], G(0, 14, 'H', 'claw30 24 scythe!', 114)]),
    H('shift', { to: 14 }, [[P('shift', 40, 'past', { v: 13, r: 5.5, free: true })], G(0, 14, 'H', 'line30 26 crush!', 118)]),
    H('reply', { when: 'third' }, [[P('reply', 14)], G(0, 14, 'R', 'shove30 26 void!', 122)])],
};
export const habitOf = e => e.helper || e.dummy || e.drill ? null : e.boss ? PHASES[e.boss]?.[e.phase - 1] : HABITS[e.species];
// How each kind answers somebody who strikes without stopping. Who is not here has its own habit for it.
export const HAMMER = { zijdra: 'back', theepo: 'back', bambas: 'back', vliero: 'back', tingel: 'back', lumi: 'back', oeli: 'back', lampio: 'back', sleet: 'back', brinehound: 'back', reedwraith: 'back', shroudwing: 'back', weirfang: 'back', shearlynx: 'back',
  vonkel: 'through', mosso: 'through', geodor: 'through', inkra: 'through', kwaki: 'through', snippo: 'through', trommo: 'through', mooguard: 'through', wreckclaw: 'through', leafreaper: 'through', thornboar: 'through', eavesfang: 'through', hollowmount: 'through', hornlance: 'through', ironyoke: 'through', horncaptain: 'through' };
const CUT = H('cut', {}, [[P('sink', 14), P('dash', 58, 'ahead', { v: 19, free: true }), P('block', 18)], null]);
const THROUGH = H('through', {}, [[P('brace', 12)], null]);
export const FAST = 2.7; // who walks slower than this never cuts you off

// What you have been doing: rolls, blows, spells, standing far off, running away. Once a step (rt_brain.js read()).
export function notice(F, r) {
  const p = F.player;
  if (r.x !== undefined) { r.vx += ((p.x - r.x) / DT - r.vx) * .2; r.vz += ((p.z - r.z) / DT - r.vz) * .2; } else { r.vx = r.vz = r.fled = r.hot = 0; r.swung = -9; }
  r.x = p.x; r.z = p.z;
  r.hot = r.press > HOT ? r.hot + DT : 0; // so long it can see that you do not stop
  let e = null, d = 99; for (const q of F.enemies) if (q.hp > 0 && dist(p, q) < d) { e = q; d = dist(p, q); }
  const away = e && d > .1 ? (r.vx * (p.x - e.x) + r.vz * (p.z - e.z)) / d : 0;
  r.fled = away > 3 && d > 2.6 && !F.hero.dodge ? Math.min(3, r.fled + DT) : Math.max(0, r.fled - 2 * DT);
}
// You have just rolled. Nobody begins something that falls before you can roll again; it looks at you and waits.
export const patient = (F, at) => F.hero.dodgeCd > at - .06;

function say(F, e) { const q = e.habit; emit(F, 'habit', e, { from: e, id: q.id, k: q.k, n: q.n, time: q.time, side: q.side }); }
function part(F, e, i) {
  const q = e.habit, p = q.way.parts[i];
  q.i = i; q.k = p.k; q.n = p.n; q.t = 0; q.time = p.ticks * DT; q.part = p; q.free = !!p.free; q.hits = 0; q.face = q.away = undefined; e.pace = 0; q.base = e.lift;
  if (p.open) { e.open = q.time; e.soft = true; e.shaken = false; e.held = 0; e.rest = Math.max(e.rest, q.time); }
  say(F, e);
}
export function begin(F, e, h) {
  if (h !== CUT) e.whole = false; // one habit, then a string again
  const way = h.ways.length > 1 ? h.ways[Math.floor(F.rand() * h.ways.length)] : h.ways[0];
  e.habit = { id: h.id, k: '', n: 1, t: 0, time: 0, side: F.rand() < .5 ? -1 : 1, i: 0, part: null, way, free: false, hits: 0, face: undefined, base: 0, dist: dist(e, F.player), sway: yawTo(F.player, e) };
  part(F, e, 0);
}
export function stop(F, e, how) {
  const q = e.habit; if (!q) return;
  e.habit = null; e.lift = 0; e.pace = 0; // the ground under it is where its feet already are
  emit(F, 'habit', e, { from: e, id: q.id, k: how, n: q.n, time: 0, side: q.side });
}
function done(F, e) { // on to the string that belongs to it
  const s = e.habit.id === 'through' ? { open: 0 } : e.habit.way.then; /* PLAIN: of an ordinary monster its normal attack comes now, with the opening of this string */ stop(F, e, 'end');
  if (s) { e.next = s; e.nextTill = F.t + WAIT; }
  e.rest = Math.min(e.rest, 0);
}
function crack(F, e) { // you found the way in
  stop(F, e, 'broken'); e.next = null; e.open = Math.max(e.open, BROKEN * DT); e.soft = true; e.shaken = false; e.held = 0; e.rest = Math.max(e.rest, e.open);
}
// Away from you; a giant to the side of its lair.
function retreat(e, from) {
  if (!e.boss) return from;
  let best = from, least = Infinity;
  for (const k of [0, .6, -.6, 1.2, -1.2]) { const d = dist(spot(e, from + k, 5), e.home); if (d < least - .01) { least = d; best = from + k; } }
  return best;
}
// One tick of what it is doing. -> true as long as it is busy with it
export function act(F, e, d) {
  const q = e.habit, p = F.player, m = q.part, dt = rate(e);
  if (e.boss && q.id !== PHASES[e.boss][e.phase - 1].id) { stop(F, e, 'end'); return false; }
  q.t += dt;
  const u = clamp(q.t / q.time, 0, 1), from = yawTo(p, e);
  if (m.lift) e.lift = m.lift * Math.sin(Math.min(1, q.k === 'wheel' && !e.boss ? .5 + u / 2 : q.k === 'off' && q.id === 'off' ? u / 2 : u) * Math.PI);
  let went = 1; const v = m.v || 0, was = { x: e.x, y: e.y, z: e.z };
  switch (m.move) {
    case 'arc': case 'spiral': { // round you, to the side it dipped to
      const r = m.move === 'arc' ? m.r : q.dist + (m.r - q.dist) * u, pull = clamp((d - r) * .9, -1, 1);
      const yaw = yawTo(e, p) + q.side * (Math.PI / 2 - pull * .9); went = go(F, e, yaw, v * Math.min(1, u * 6 + .2)); q.face = yaw;
      if (went < v * dt * .2) q.side *= -1;
      break;
    }
    case 'back': went = go(F, e, q.away ??= retreat(e, from), v * (1 - .5 * u)); break;
    case 'past': { // to the other side of you
      const goal = spot(p, q.sway + Math.PI, m.r), left = dist(e, goal); if (left > .15) went = go(F, e, yawTo(e, goal), Math.min(v, left / dt)); q.face = u < .8 ? yawTo(e, goal) : undefined;
      break;
    }
    case 'hop': go(F, e, yawTo(e, p) + (q.n % 2 ? 1 : -1) * q.side * 1.57, v); e.lift = .34 * Math.sin(u * Math.PI); break;
    case 'zig': if (d > 2) go(F, e, yawTo(e, p) + (q.n % 2 ? 1 : -1) * q.side * .95, v); e.lift = .3 * Math.sin(u * Math.PI); break;
    case 'to': if (d > m.r) went = go(F, e, yawTo(e, p), Math.min(v * Math.min(1, u * 5 + .25), (d - m.r) / dt)); else q.t = q.time; break;
    case 'ahead': { // in front of where you run, past you on one side
      const s = Math.hypot(F.read.vx, F.read.vz), yaw = s > 1.5 ? Math.atan2(F.read.vx, F.read.vz) : from + Math.PI, along = (e.x - p.x) * Math.sin(yaw) + (e.z - p.z) * Math.cos(yaw);
      const at = spot(p, yaw, along < 1.2 ? along + 3 : 4.2), goal = along < 1.2 ? spot(at, yaw + q.side * 1.57, 1.7) : at, left = dist(e, goal);
      went = go(F, e, yawTo(e, goal), Math.min(v, left / dt)); q.face = yawTo(e, goal);
      if (along > 3.2 && d > 2.2) q.t = q.time;
      break;
    }
  }
  if (e.boss && dist(e, e.home) > LAIR && dist(e, e.home) > dist(was, e.home)) { Object.assign(e, was); went = 0; } // it keeps to its lair
  if (m.move === 'to' || m.move === 'ahead' || m.move === 'back') if (went < v * dt * .1) q.t = Math.max(q.t, q.time * .999); // a wall: that was it
  if (m.bait && q.t > REACT && F.read.swung > F.t - 1 && F.t - F.read.swung >= REACT && F.read.swung > F.t - q.t && d < m.bait) { done(F, e); return true; }
  if (q.t + 1e-6 < q.time) return true;
  if (!q.way.parts[q.i + 1]?.lift) e.lift = 0;
  if (m.sip && !e.sips) e.sips = 0;
  if (m.sip && e.sips < 3) { e.sips++; e.hp = Math.min(e.max, e.hp + Math.round(e.max * m.sip)); }
  if (m.count && q.hits >= m.count) { done(F, e); return true; } // you hammered on it: no opening
  if (q.i + 1 < q.way.parts.length) { part(F, e, q.i + 1); return true; }
  done(F, e); return true;
}
// While it stands open: the habit lasts as long as the opening.
export function open(F, e) {
  const q = e.habit; if (!q) return;
  if (!q.part.open) { stop(F, e, 'end'); return; }
  q.t = Math.min(q.time, q.t + rate(e)); if (!(e.open > 0)) stop(F, e, 'end');
}
// After a string that has worn it out: only for the picture, as long as the opening lasts.
export function spent(F, e, s) {
  if (!s?.after || !(e.open > 0)) return;
  e.habit = { id: s.after, k: s.after, n: 1, t: 0, time: e.open, side: 1, i: 0, part: { k: s.after, open: true }, way: { parts: [], then: null }, free: false, hits: 0, face: undefined, base: 0, dist: 0, sway: 0 };
  say(F, e);
}

// Slowed or held by a spell, or long without a blow: then it strikes first. Otherwise magic and a habit together would keep it quiet too long.
const fresh = (F, e) => e.whole && !(e.slow > 0) && !((e.rate ?? 1) < 1) && F.t - (e.done ?? -9) < (e.boss ? 8 : 2.4); // RHYTHM: a giant rests longer
// Between two strings, when it may begin: is it time for its habit?
export function due(F, e, d) {
  const h = habitOf(e); if (e.boss && dist(e, e.home) > LAIR) return null; // home first
  if (!h || h.when === 'third' || e.next || d < h.from || d > h.to) return null;
  if (!e.boss && e.firm > 0 && (d > 2.7 || e.rest < -.15)) return null; // PLAIN: held by a spell and thrown back a moment ago: first it comes and strikes
  if (!fresh(F, e) || !(e.count > 0) || e.count - (e.hab || 0) < (e.hab ? h.every : 1)) return null;
  if (h.trick && !e.known) { // JOIN: a blow that never comes only after you have seen its own real one: that one first
    return null; // PLAIN: it has its turn like any other
  }
  e.hab = e.count; // its turn: it takes it, or lets it go by this once
  return !e.shown || F.rand() < .8 ? (e.shown = true, h) : null;
}
// What you do is noticed. -> true when it answers now
export function answer(F, e, d, gait) {
  const r = F.read, h = habitOf(e); if (!h || e.stationary) return false;
  if (r.hot >= REACT && fresh(F, e) && d < 3.6 && !(e.angry > F.t) && !e.boss && !(e.firm > 0 && F.t - (e.done || 0) > 1.7) /* PLAIN: held a moment ago: it strikes, it does not hide */) {
    const how = h.when === 'press' ? 'guard' : HAMMER[e.species]; if (!how) return false;
    e.angry = F.t + ANGRY;
    if (how === 'guard') { e.hab = e.count || 0; e.shown = true; begin(F, e, h); }
    else if (how === 'back') { e.leap = .35; e.sprang = true; e.rest = Math.max(e.rest, .35); emit(F, 'spring', e, { from: e }); }
    else begin(F, e, THROUGH);
    return true;
  }
  if (r.fled >= .6 && gait >= FAST && !e.boss && d > 2.6 && d < 8 && !(e.chase > F.t) && !F.enemies.some(q => q !== e && q.hp > 0 && (q.habit?.id === 'cut' || q.cue))) {
    e.chase = F.t + CHASE; e.leap = 0; begin(F, e, CUT); e.habit.side = r.vx * (e.z - F.player.z) - r.vz * (e.x - F.player.x) > 0 ? -1 : 1; return true;
  }
  return false;
}
// Its shell. How much of this cut comes through: 1 = everything. Magic always comes through.
export function shell(F, e, from, combo) {
  const g = e.habit?.part.guard; if (!g || !combo || e.stun > 0) return 1;
  if (g.front && Math.abs(turn(yawTo(e, from) - e.yaw)) > 1.2) return 1;
  emit(F, 'guard', e, { from, combo, amount: e.habit.hits + 1 }); return g.let;
}
// Called for every blow that reached it. hit: the event of that blow.
export function struck(F, e, hit) {
  if (!hit || hit.tier === 'tick' || !(e.hp > 0)) return;
  const q = e.habit, h = habitOf(e), cut = hit.combo > 0 && hit.from === F.player;
  if (q) {
    const m = q.part; q.hits++;
    if (m.breaks === 'strong' && (hit.tier === 'third' || hit.tier === 'heavy') || m.breaks === 'two' && q.hits >= 2 || m.breaks === 'side' && cut && Math.abs(turn(yawTo(e, hit.from) - e.yaw)) > 1.2) crack(F, e);
    else if (q.k === 'sleep' && q.hits >= 3) { const s = q.way.then; e.open = 0; stop(F, e, 'end'); emit(F, 'habit', e, { from: e, id: 'doze', k: 'wake', n: 1, time: .2, side: 1 }); e.next = s; e.nextTill = F.t + WAIT; e.rest = .2; }
    return;
  }
  if (h?.when !== 'third' || !cut) return;
  if (!(e.countTill > F.t)) e.leaves = 0;
  e.countTill = F.t + 1.6; e.leaves++;
  if (e.leaves < 3) emit(F, 'habit', e, { from: e, id: h.id, k: e.boss ? 'reply' : 'leaf', n: e.leaves, time: .3, side: 1 });
  else if (!e.cue && !e.string && !(e.open > 0) && !(e.angry > F.t) && !(e.leap > 0) && !(!e.boss && e.firm > 0)) { e.leaves = 0; e.angry = F.t + (e.boss ? 7 : 3.2); begin(F, e, h); e.habit.n = 3; }
}
// Every string that belongs to a habit, for the tests: [who, string, part of a giant's fight]
export const STRINGS = [...Object.entries(HABITS).flatMap(([id, h]) => h.ways.filter(w => w.then).map(w => [id, w.then, 0])),
  ...Object.entries(PHASES).flatMap(([id, l]) => l.flatMap((h, i) => h.ways.filter(w => w.then).map(w => [id, w.then, i + 1])))];
