// What makes a great giant a fight in three acts: floor that stays dangerous, an arena that changes, and one great blow of its own.
//   act 1  its own blows, one at a time: you learn them
//   act 2  what it does leaves something behind (a burning trail, stones that go on glowing, charged pools), and two heavy blows follow each other
//   act 3  the arena is another one (fire along the edge, a storm cloud that wanders) and every so often it gathers itself for its great blow:
//          'burst'  a long, bright sign, then everything at once, but for a few slices you can see from the first moment on: stand in one
//          'star'   arms of light that turn slowly: walk along with a gap. A great blow always leaves it open afterwards
// Never more than two dangers: what lies there counts as one, its blow as the other. New floor takes the place of the old, and all of it goes before a great blow
// that needs the room. Everything stands in F.warnings, so the smart dodge and the picture know it as any other sign.
// Part of what the service plays again: no clock, no chance of its own, no **.
//   events: lies { shape } something begins to lie there · act { phase, arena }
import { Math } from './rt_exact.js';
import { DT, cone, disc, dist, emit, lane, spot, turn, yawTo } from './rt_space.js';
import { hurt } from './rt_hits.js';
import { GAP } from './rt_autumn.js'; // AUTUMN
import { GAP as WAYS } from './rt_mountain.js'; // MOUNTAIN
import { GAP as WET } from './rt_waters.js'; // WATERS
import { GAP as BLOWS } from './rt_ashyoke.js';
import { GAP as LOOSE } from './rt_uninvited.js';

const TAU = Math.PI * 2;
export const BEAT = 1.05; // seconds between two times that the same floor hurts you
export const CHANGE = 1.15; // seconds it stands there when a new act begins
export const ACTS = {
  nian: {
    life: 2.25, open: 2.8, yard: 5, keeps: 17.2,
    trail: { of: ['horns'], phase: 2, width: 2.1, sign: .4, life: 4.6, power: 5, element: 'fire' },
    pools: { of: ['flames', 'leap'], phase: 2, range: 1.9, sign: .3, life: 4.6, power: 5, element: 'fire' },
    arena: { kind: 'rim', inner: 9.6, sign: 2.4, power: 3, element: 'fire' },
    great: { id: 'embers', phase: 3, first: 5, again: 15 },
  },
  donderwiek: {
    life: 2.3, open: 2.8, yard: 6,
    pools: { of: ['plunge', 'storm'], phase: 2, range: 2, sign: .35, life: 4.6, power: 8, element: 'lightning' },
    arena: { kind: 'cloud', range: 2.7, round: 6.2, speed: .42, sign: 2, power: 6, element: 'lightning' },
    great: { id: 'wheel', phase: 3, first: 5, again: 12 },
  },
  empress: { // THE EMPRESS (rt_empress.js): venom that stays where two of her lines ended, venom along the edge, a hundred legs at once
    life: 2.65, open: 2.8,
    pools: { of: ['venom'], phase: 2, range: 1.9, sign: .85, life: 2.4, power: 14, element: 'poison' },
    arena: { kind: 'rim', inner: 10.5, sign: 2.4, power: 15, element: 'poison' },
    great: { id: 'hundred', phase: 3, first: 6, again: 21 },
  },
  ashyoke: { // rt_ashyoke.js: lava where he ran and where the cracks crossed; a part of the yard glows, and then another; three hammer blows
    life: 2.5, open: 2.8,
    trail: { of: ['brunt', 'veer'], phase: 2, width: 2.1, sign: .9, life: 4.4, power: 8, element: 'fire' },
    pools: { of: ['cracks'], phase: 2, range: 2, sign: .9, life: 4, power: 8, element: 'fire' },
    arena: { kind: 'slab', range: 15, angle: 1.25, sign: 2.8, life: 3, power: 8, element: 'fire' },
    great: { id: 'anvil', phase: 3, first: 5, again: 9 },
  },
  uninvited: { // rt_uninvited.js: the last clock that went off stays for a while; beds of thorns round the empty chair; everything comes loose
    life: 2.4, open: 2.8,
    pools: { of: ['dial'], phase: 2, range: 2.4, sign: .9, life: 4, power: 9, element: 'shadow' },
    arena: { kind: 'bubbles', id: 'briar', n: 3, range: 2.2, round: 7, step: .8, sign: 2, life: 4, power: 10, element: 'physical' },
    great: { id: 'unravel', phase: 3, first: 5, again: 11 },
  },
  // AUTUMN (rt_autumn.js)
  bellhart: { // the line it ran goes on humming; the great bell that swings over the shelf; everything rings, twice
    life: 2.2, open: 2.8,
    trail: { of: ['gore'], phase: 2, width: 2, sign: .4, life: 6, power: 30, element: 'lightning' },
    arena: { kind: 'swing', range: 2.5, reach: 8.4, every: 7, sign: 2.2, power: 37, element: 'lightning' },
    great: { id: 'knell', phase: 3, first: 6, again: 13 },
  },
  plough: { // the furrow it ran stays open; two of them lie across the grove; roots all round
    life: 2.5, open: 2.8,
    trail: { of: ['furrow'], phase: 2, width: 2.1, sign: .4, life: 4.4, power: 26, element: 'physical' },
    arena: { kind: 'field', range: 21, width: 1.7, apart: 3.7, sign: 1.7, life: 6.5, power: 30, element: 'physical' },
    great: { id: 'harvest', phase: 3, first: 4, again: 13 },
  },
  // WATERS (rt_waters.js)
  skerrok: { // the way it slid stays full of water; the sea takes one half of the sand and then the other; the spring tide
    life: 2.2, open: 2.8,
    trail: { of: ['slide'], phase: 2, width: 2.2, sign: .5, life: 5, power: 10, element: 'water' },
    arena: { kind: 'surf', range: 40, width: 11, off: 7.5, sign: 2.7, life: 3.4, power: 10, element: 'water', dry: .62 },
    great: { id: 'springtide', phase: 3, first: 5, again: 13 },
  },
  croaker: { // where it came down water stays; three bubbles swell up round its pool; the chorus
    life: 2.35, open: 2.8,
    pools: { of: ['pondfall'], phase: 2, range: 2.2, sign: .8, life: 5, power: 10, element: 'water' },
    arena: { kind: 'bubbles', n: 3, range: 2.4, round: 5.6, step: .7, sign: 2, life: 2.4, power: 10, element: 'water' },
    great: { id: 'chorus', phase: 3, first: 5, again: 10 },
  },
  // MOUNTAIN (rt_mountain.js)
  krakel: { // shards stay where its hail fell; the roof over you is loose; the roof comes down, and then the beams
    life: 2.35, open: 2.8,
    pools: { of: ['hail'], phase: 2, range: 1.7, sign: .4, life: 5, power: 14, element: 'physical' },
    arena: { kind: 'loose', range: 1.8, sign: 1.5, life: 1.1, power: 13, element: 'physical' },
    great: { id: 'cavein', phase: 3, first: 5, again: 13 },
  },
  diepbek: { // cold water stays where it shot past; the lake breathes over the edge of its island; the lake turns round
    life: 2.3, open: 2.8, yard: 8,
    trail: { of: ['rush'], phase: 2, width: 2.2, sign: .4, life: 5, power: 18, element: 'water' },
    arena: { kind: 'lake', inner: 7.4, less: 1.4, sign: 1.8, life: 3.6, power: 19, element: 'water' },
    great: { id: 'maelstrom', phase: 3, first: 5, again: 14 },
  },
  holle: { // moonlight stays where its stars fell; one line of light across the hall; the eclipse
    life: 2.05, open: 2.8, yard: 6,
    pools: { of: ['orbit'], phase: 2, range: 1.8, sign: .4, life: 4.6, power: 18, element: 'shadow' },
    arena: { kind: 'seam', range: 30, width: 1.8, sign: 1.8, life: 4, power: 20, element: 'shadow' },
    great: { id: 'eclipse', phase: 3, first: 5, again: 14 },
  },
};
// The slices of a great blow that stay free. n: how many, angle: how wide each, turn: radians a second while it lasts, last: seconds it lasts
export const GREAT = {
  embers: { n: 3, angle: .86 },
  wheel: { n: 3, angle: 1.24, turn: .5, last: 5.6 },
  hundred: { n: 3, angle: .84 }, // THE EMPRESS
  knell: { n: 3, angle: GAP.knell }, harvest: { n: 4, angle: GAP.harvest }, // AUTUMN
  cavein: { n: 3, angle: WAYS.cavein }, maelstrom: { n: 3, angle: WAYS.maelstrom }, eclipse: { n: 3, angle: WAYS.eclipse }, // MOUNTAIN
  anvil: { n: 3, angle: BLOWS.anvil }, unravel: { n: 3, angle: LOOSE.unravel },
  springtide: { n: 3, angle: WET.springtide }, chorus: { n: 4, angle: WET.chorus }, // WATERS
};
export const actsOf = e => ACTS[e?.boss];
export const great = id => GREAT[id];
export const yardOf = e => e.yard || { x: e.home.x, z: e.home.z };
// Where the middle of its place is: so many metres from where it lives, towards where you come in (profile_open.js).
export function yardAt(id, home, stand) { const k = ACTS[id]?.yard; if (!k) return undefined; const q = spot(home, yawTo(home, stand), k); return { x: q.x, z: q.z }; }

// How far a run may go: never out of its own place through the way in (keeps: metres from the middle).
export function within(e, yaw, range) {
  const r = actsOf(e)?.keeps, y = e.yard; if (!r || !y) return range; const x = e.x - y.x, z = e.z - y.z, b = x * Math.sin(yaw) + z * Math.cos(yaw), k = b * b - x * x - z * z + r * r;
  return k <= 0 ? range : Math.max(1.5, Math.min(range, Math.sqrt(k) - b));
}

const out = (F, s) => { const i = F.warnings.indexOf(s); if (i >= 0) F.warnings.splice(i, 1); s.done = true; };
export function sweep(F, e, all = true) { if (!e.lies) return; for (const s of e.lies) if (all || !s.arena) out(F, s); e.lies = all ? [] : e.lies.filter(s => !s.done); }
function lay(F, e, shape, o, group) {
  const s = { ...shape, source: e, lies: true, id: o.id || 'floor', group, element: o.element, move: 'pool', low: true, damage: Math.round(o.power * (1 + .014 * Math.min(60, e.level - 1))), t: 0, at: o.sign, life: o.life ?? Infinity, progress: 0, locked: true, started: false, done: false, tagged: undefined };
  (e.lies ||= []).push(s); F.warnings.push(s); emit(F, 'lies', e, { from: e, shape: s, element: o.element }); return s;
}
// New floor: what lay there before it goes, the arena stays. Not while the arena itself is the danger.
function fresh(F, e, group) { for (const s of e.lies || []) if (!s.arena && s.group !== group) out(F, s); if (e.lies) e.lies = e.lies.filter(s => !s.done); }

// A blow came down there. s: its place.
export function fell(F, e, q, s) {
  const o = actsOf(e)?.pools; if (!o || q.light || e.phase !== o.phase || !o.of.includes(q.id) || s.leave === false) return;
  fresh(F, e, q); lay(F, e, disc(s.kind === 'lane' ? spot(s, s.yaw, s.range * .55) : s, o.range), o, q);
}
// It ran from there to here.
export function ran(F, e, q) {
  const o = actsOf(e)?.trail; if (!o || e.phase !== o.phase || !o.of.includes(q.id) || !q.from) return;
  const l = dist(q.from, e); if (l < 2) return; fresh(F, e, q); lay(F, e, lane(q.from, yawTo(q.from, e), l, o.width), o, q);
}
// A new act. -> seconds it takes
export function act(F, e) {
  const A = actsOf(e); if (!A) return 0; sweep(F, e); e.great = A.great.first; const o = A.arena;
  if (e.phase === 3) arena(F, e);
  emit(F, 'act', e, { from: e, phase: e.phase, element: o.element, arena: e.phase === 3 ? o.kind : '' }); return CHANGE;
}
function arena(F, e) {
  const o = actsOf(e).arena, y = yardOf(e), at = { x: y.x, y: e.home.y, z: y.z };
  if (o.kind === 'rim') Object.assign(lay(F, e, { ...disc(at, 26), kind: 'ring', inner: o.inner }, { ...o, id: 'rim' }, 'arena'), { arena: true });
  else if (o.kind === 'swing') { const s = lay(F, e, disc(spot(at, Math.PI / 2, -o.reach), o.range), { ...o, id: 'swing' }, 'arena'); Object.assign(s, { arena: true, mid: at, way: Math.PI / 2, reach: o.reach, every: o.every }); } // AUTUMN
  else if (o.kind === 'field') { e.plot = (e.plot || 0) + 1; const yaw = (e.plot % 2) * Math.PI / 2; for (const k of [-1, 1]) Object.assign(lay(F, e, lane(spot(spot(at, yaw, -o.range / 2), yaw + Math.PI / 2, k * o.apart), yaw, o.range, o.width), { ...o, id: 'field' }, 'arena'), { arena: true }); } // AUTUMN
  else if (o.kind === 'lake') { e.plot = (e.plot || 0) + 1; Object.assign(lay(F, e, { ...disc(at, 26), kind: 'ring', inner: o.inner - (e.plot % 2 ? 0 : o.less) }, { ...o, id: 'lake' }, 'arena'), { arena: true }); } // MOUNTAIN
  else if (o.kind === 'seam') { e.plot = (e.plot || 0) + 1; const yaw = e.plot * TAU / 7; Object.assign(lay(F, e, lane(spot(at, yaw + TAU / 2, o.range / 2), yaw, o.range, o.width), { ...o, id: 'seam' }, 'arena'), { arena: true }); } // MOUNTAIN
  else if (o.kind === 'loose') { const p = F.player, g = F.floor(p.x, p.z, p.y); Object.assign(lay(F, e, disc({ x: p.x, y: Number.isFinite(g) ? g : p.y, z: p.z }, o.range), { ...o, id: 'loose' }, 'arena'), { arena: true }); } // MOUNTAIN
  else if (o.kind === 'surf') { e.plot = (e.plot || 0) + 1; const k = e.plot % 2 ? 1 : -1; Object.assign(lay(F, e, lane({ x: at.x - o.range / 2, y: at.y, z: at.z + k * o.off }, Math.PI / 2, o.range, o.width), { ...o, id: 'surf' }, 'arena'), { arena: true, dry: at.y + o.dry }); } // WATERS: half the shore, then the other half
  else if (o.kind === 'bubbles') { e.plot = (e.plot || 0) + 1; for (let i = 0; i < o.n; i++) { const q = spot(at, turn(e.plot * o.step + i * TAU / o.n), o.round), g = F.floor(q.x, q.z, at.y); Object.assign(lay(F, e, disc({ ...q, y: Number.isFinite(g) ? g : at.y }, o.range), { ...o, id: o.id || 'bubbles' }, 'arena'), { arena: true }); } } // WATERS
  else if (o.kind === 'slab') { e.plot = (e.plot || 0) + 1; Object.assign(lay(F, e, cone(at, turn(yawTo(at, F.player) + (e.plot % 3 - 1) * .9), o.range, o.angle), { ...o, id: 'slab' }, 'arena'), { arena: true }); } // the part where you are, or beside it
  else { const a = yawTo(at, F.player) + Math.PI, s = lay(F, e, disc(spot(at, a, o.round), o.range), { ...o, id: 'cloud' }, 'arena'); Object.assign(s, { arena: true, mid: at, way: a }); }
}
// Where the bell is that swings to and fro: it hangs still at one end until its sign is over.
export const swung = s => spot(s.mid, s.way, -s.reach * Math.cos(TAU / s.every * Math.max(0, s.t - s.at)));
// Is it time for the great blow? Then that one, and nothing else.
export function greatNow(F, e) { const g = actsOf(e)?.great; return g && e.phase === g.phase && e.great <= 0 ? { from: 0, to: 30, tag: 'H', open: Math.round(actsOf(e).open * 60), great: true, steps: [{ id: g.id, heavy: true, ticks: 0, gap: 0 }] } : null; }
// The great blow begins: the wandering cloud makes room for it. Where are its gaps? Never right where you stand, never further than half a slice away.
export function openings(F, e, q) {
  const g = GREAT[q.id]; if (!g) return null; e.great = actsOf(e)?.great.again ?? 20; sweep(F, e, actsOf(e)?.arena.kind !== 'rim');
  const step = TAU / g.n, off = step * (.3 + .4 * F.rand()); q.side = F.rand() < .5 ? -1 : 1; q.last = g.last || 0;
  return { yaw: turn(yawTo(e, F.player) + off), angle: g.angle, n: g.n };
}
// The star turns. active: seconds since it lit up.
export function wheel(q, s, active) { const g = GREAT[q.id]; if (s.turned === undefined) s.turned = s.gap.yaw; s.gap = { ...s.gap, yaw: turn(s.turned + q.side * g.turn * active) }; return active < g.last; }
// Once a step, after everything else of it.
export function perils(F, e) {
  const A = actsOf(e); if (!A) return;
  if (!e.hp || F.result) { sweep(F, e); return; }
  if (e.phase === A.great.phase && e.great > 0) e.great -= DT;
  if (e.phase === 3 && A.arena.kind !== 'rim' && !e.lies?.length && !(e.string?.great) && !e.tide /* WATERS */ && !(e.mute?.r > 0) && !(A.arena.kind === 'slab' && e.cue)) arena(F, e); // it comes back after the great blow. AUTUMN: not while that bell lies on the floor
  if (!e.lies?.length) return;
  const h = F.hero;
  for (const s of e.lies) {
    s.t += DT; s.progress = Math.min(1, s.t / s.at);
    if (s.reach) { const q = swung(s); s.x = q.x; s.z = q.z; } // AUTUMN
    else if (s.mid) { const o = A.arena, q = spot(s.mid, s.way + o.speed * s.t, o.round); s.x = q.x; s.z = q.z; }
    if (s.t + 1e-8 < s.at) continue;
    s.started = true;
    if (s.t >= s.at + s.life) { out(F, s); continue; }
    if (!(s.dry !== undefined && F.player.y > s.dry) /* WATERS: on a hump of rock */ && !h.protection && !(h.dodge > 0) && !(s.tagged !== undefined && s.t < s.tagged + BEAT) && hurt(F, s)) s.tagged = s.t; // who rolls, rolls through it; it is no attack, so it gives no answer
  }
  e.lies = e.lies.filter(s => !s.done);
}
