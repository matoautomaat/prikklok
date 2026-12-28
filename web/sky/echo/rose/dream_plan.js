// THE DREAM CLIMB, a step in the story of Elowen: pieces of the garden and of the house hang on golden thread in the night, high above the wood
// of the haunted house. They begin at PLACES.foot and end at the edge of PLACES.arena (places.js). Here is only what is where and how it moves: no graphics, so a test can climb it too (tests/sky/dream_climb.test.mjs). Every piece hangs a
// gap further and a rise higher than the one before it, so a jump that is too far cannot be made by accident. What moves is a function of the
// time of the isles (W.t), so it stands in the same place on every phone (echo/same_clock.js).
import { Math } from '../../combat/rt_exact.js';

const { sin, cos, PI } = Math, TAU = PI * 2;
export const FROM = { x: -34.8906, y: 42.2, z: -90.2618, h: .400778 }; // the edge of the garden where it begins; h: which way it goes (0 = +z). Chosen so that the last garden hangs at the edge of the arena and its door looks to the middle
export const FLOOR = { x: 0, y: 74, z: -112, r: 17 }; // the round floor at the top: PLACES.arena
// what: [kind, gap to the piece before it, rise, turn, more]. Gardens are where you rest. Sizes: r round, hx/hz to the side and ahead.
const LINE = [
  ['garden', 0, 0, 0, { r: 3.4, bush: 2 }],
  ['flight', .1, 2.6, 0, { len: 4.6 }], ['garden', .1, 0, 0, { r: 2.7, bush: 1 }],
  ['step', 1.2, .8, -.14], ['step', 1.3, .9, -.2], ['step', 1.4, .9, -.2], ['step', 1.5, 1, -.2], ['flight', 1.3, 2.2, -.16, { len: 4 }], ['garden', .1, 0, -.1, { r: 2.6, bush: 2 }],
  ['clock', 1.7, .5, -.2, { r: 2.3, turn: 24 }], ['clock', 1.9, .7, -.24, { r: 2.1, turn: -18 }], ['clock', 1.6, .6, -.24, { r: 2.1, turn: 24, sway: 1.5, period: 9 }], ['clock', 1.6, .6, -.24, { r: 2.3, turn: -20 }], ['garden', 1.6, .6, -.2, { r: 2.6, bush: 3 }],
  ['bed', 1.4, .2, -.14], ['step', 1.5, 2.6, -.16, { big: 1 }], ['bed', 1.3, .3, -.2], ['step', 1.5, 2.6, -.2, { big: 1 }], ['bed', 1.3, .3, -.2], ['garden', 1.6, 2.6, -.2, { r: 2.7, bush: 1 }],
  ['lamp', .9, .3, -.1, { r: 2, swing: 3.2, period: 8 }], ['garden', .9, .3, 0, { r: 3.4, door: 1, bush: 2 }],
  ['step', 1.2, .5, -.12, { late: 1 }], ['step', 1.3, .7, -.2, { late: 1 }], ['step', 1.4, .8, -.2, { late: 1 }], ['flight', 1.2, 2.2, -.2, { len: 4, late: 1 }], ['garden', .1, 0, -.1, { r: 2.5, bush: 3 }],
  ['clock', 1.7, .6, -.2, { r: 2.2, turn: 20 }], ['lamp', .9, .3, -.1, { r: 2, swing: 2.4, period: 7.2 }], ['clock', 1.1, .4, -.14, { r: 2.2, turn: -20, thirteen: 1 }], ['step', 1.5, .8, -.2], ['clock', 1.5, .7, -.2, { r: 2.1, turn: 24, sway: 1.4, period: 8 }], ['garden', 1.6, .6, -.16, { r: 2.6, bush: 1 }],
  ['bed', 1.5, .3, -.2, { guest: 1 }], ['step', 1.5, 2.6, -.2, { big: 1 }], ['lamp', .9, .3, -.1, { r: 2, swing: 2.8, period: 7.2 }], ['garden', .9, .4, 0, { r: 5.4, last: 1, bush: 2 }],
];
const BEND = 1.6, HALF = { step: [1.15, .85], bed: [1.25, 1.75] }, BIG = [1.5, 1.2];
export const BOUNCE = 14.6, WALL = 1.95; // how hard a bed throws you up (3.9 m); how far ahead of the middle of a garden its door stands

export function layout(y0 = FROM.y) {
  const P = []; let x = FROM.x, z = FROM.z, y = y0, h = FROM.h;
  for (const [kind, gap, rise, turn, o = {}] of LINE) {
    h -= turn * BEND; const [hx, hz] = kind === 'flight' ? [1.2, o.len / 2] : o.big ? BIG : HALF[kind] || [o.r, o.r], reach = hz + (kind === 'lamp' ? o.swing : 0), dx = sin(h), dz = cos(h);
    x += dx * (gap + reach); z += dz * (gap + reach); const low = y; y += rise;
    P.push({ i: P.length, kind, x, y, z, h, hx, hz, gap, low: kind === 'flight' ? low : y, safe: kind !== 'bed' && kind !== 'lamp' && !o.sway, ...o }); x += dx * reach; z += dz * reach;
  }
  return P;
}
// where a piece that moves is at time t: o has its place at rest and gets the real one
export function moveOf(q) {
  const dx = sin(q.h), dz = cos(q.h), w = TAU / (q.period || 1);
  if (q.kind === 'lamp') return (t, o) => { const a = q.swing * sin(w * t); o.x += dx * a; o.z += dz * a; o.y += a * a / 30; };
  if (q.sway) return (t, o) => { const a = q.sway * sin(w * t); o.x += dz * a; o.z -= dx * a; };
  return null;
}
export const spinOf = q => (q.kind === 'clock' ? TAU / q.turn : 0);
// the door in the wall halfway and the last one: in the measures of their garden, x to the right of who comes, z ahead
export const doorOf = q => { const d = q.last ? 2.6 : WALL; return { x: q.x + sin(q.h) * d, y: q.y, z: q.z + cos(q.h) * d, h: q.h }; };

// The solids of one piece, for C.more() of the world. C.more looks how much room a thing takes: what moves gets the room of its whole way
export function solidsOf(q) {
  const yaw = q.h + PI, none = { look: 'none', name: 'dream', dream: q.i }, L = [];
  if (q.kind === 'flight') L.push({ ...none, kind: 'ramp', x: q.x, y: q.y, z: q.z, hx: q.hx, hz: q.hz, lhx: q.hx, lhz: q.hz, y0: q.low, y1: q.y, ux: 0, uz: -1, h: .7, yaw, turns: true, walkway: true });
  else if (q.kind === 'step' || q.kind === 'bed') L.push({ ...none, kind: 'box', x: q.x, y: q.y, z: q.z, hx: q.hx, hz: q.hz, h: q.kind === 'bed' ? .6 : .35, yaw, turns: true, ...(q.kind === 'bed' ? { bounce: BOUNCE } : {}) });
  else L.push({ ...none, kind: 'cyl', x: q.x, y: q.y, z: q.z, r: q.r, h: q.kind === 'garden' ? .8 : .3, move: moveOf(q) || undefined, spin: spinOf(q) || undefined, room: (q.swing || 0) + (q.sway || 0) });
  if (q.door) { const D = doorOf(q), side = Math.sqrt(q.r * q.r - WALL * WALL), a = .72, half = (side - a) / 2; for (const s of [-1, 1]) L.push({ ...none, kind: 'box', x: D.x + cos(q.h) * s * (a + half), y: q.y + 2.5, z: D.z - sin(q.h) * s * (a + half), hx: half, hz: .2, h: 2.5, yaw, turns: true, wall: true, part: 'wall' }); L.push({ ...none, kind: 'box', x: D.x, y: q.y + 2.5, z: D.z, hx: a, hz: .12, h: 2.5, yaw, turns: true, wall: true, part: 'leaf' }); }
  if (q.last) { const D = doorOf(q); L.push({ ...none, kind: 'box', x: D.x, y: q.y + 4, z: D.z, hx: 1.7, hz: .3, h: 4, yaw, turns: true, wall: true, part: 'last' }); }
  return L;
}
// hangs them in the world; gives { of: [solids of every piece], away() }
export function hang(C, P, only = () => true) {
  const all = []; const of = P.map(q => (only(q) ? solidsOf(q).map(o => { const { room = 0, ...a } = o; if (room) a.r += room; const s = C.more(a); if (room) s.r = o.r; if (s.move || s.spin) C.movers.push(s); all.push(s); return s; }) : []));
  return { of, away() { for (const s of all) { s.away(); const i = C.movers.indexOf(s); if (i >= 0) C.movers.splice(i, 1); } all.length = 0; } };
}
// Her lullaby, a note for every piece, in steps of the five notes of the music (echo/music.js): so it always fits what the band plays
export const SONG = [0, 0, 2, 3, 2, 0, 1, 2, 0, 2, 3, 5, 3, 2, 3, 1, 2, 3, 5, 6, 5, 3, 5, 3, 2, 1, 2, 0, 2, 3, 5, 6, 5, 3, 2, 1, 0];

// [English, Chinese]
export const TEXTS = {
  'dream.go': ['Follow the golden thread', '跟着金线往上走'], 'dream.up': ['Back up to where you were', '回到刚才的地方'], 'dream.name': ['Her dream', '她的梦'], 'dream.wake': ['Wake up', '醒来'],
  'dream.half': ['The door opens by itself. The thread goes on.', '门自己开了，金线还在往前。'], 'dream.bed': ['The beds are soft. Jump on!', '床很软，跳上去吧！'], 'dream.lamp': ['Wait for the chandelier, then step on', '等吊灯荡过来，再踏上去'], 'dream.last': ['The last door', '最后一扇门'],
};
