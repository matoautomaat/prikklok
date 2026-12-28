// WOLKENTUIN, the sky castle: the way to the DEMON CASTLE, west of the turtle. A lake of lava with black stone in it; from the gate you see every place and choose your
// road. Only the ground is here (where you stand, what moves, what the lava does); the picture is echo/demon/ and is fetched when you walk up to the gate.
//   demonCastle(K, { top, C })  -> C.demon, called by places/castle.js before the course is closed
//   who lives there: echo/rules/keep_places.js, the same numbers
//   way, side       every step for the walker of tests/sky/demon.test.mjs;  parts: what the picture has to draw
//   rings           a ring of embers throws you in a bow to `to`; open: the boss that has to be beaten first (0: always)
//   fall(p, emit)   called from C.fall after every step: you fall freely; the lava bounces you up where you fell (p.hops: how often since you stood). Only what is in p counts, so the service sees the same
//   vents           columns of hot air from a black rock in the lake, or the floor of the keep, up to what is above: the way back after a fall
// u: metres away from the island (west), v: to the south. In the keep an angle: 0 = south, 90 = east, 180 = north.
import { Math } from '../combat/rt_exact.js';
import { YARDS, COURTS } from '../echo/rules/keep_places.js';
const TAU = Math.PI * 2, { sin, cos, hypot, min, max, floor, abs, sqrt, PI } = Math, P_GLIDE = 2.6 /* sim.js P.GLIDE */, rad = a => a * PI / 180, smooth = k => k * k * (3 - 2 * k);
export const LAVA = -7, EDGE = -57, X0 = -58, Z0 = -8, at = (u, v) => ({ x: X0 - u, z: Z0 + v });
const [COURT, CINDER, GALLERY, THRONE] = COURTS, RIM = .4;
export const LAKE = { ...at(92, 2), hx: 90, hz: 72 }, KEEP = { x: THRONE.x, z: THRONE.z, r: 14, out: 15.2, floor: -1, roof: THRONE.y, sill: GALLERY.y };
// [x, z] of the low rocks; [x, z, how high] of the vents: to dc12 and the last road, and on both sides of the gallery
export const ROCKS = [[-72, 16], [-92, 22], [-114, 38], [-132, 30], [-78, 42], [-100, 48], [-122, 49], [-145, 47], [-88, 60], [-112, 61], [-134, 60], [-158, 60], [-205, 60], [-224, 50], [-222, 22], [-226, 2], [-222, -20], [-228, -40], [-212, -71], [-196, -75], [-140, -72], [-118, -58], [-98, -68], [-74, -64], [-76, -42], [-97, -50]], VENTS = [[-155.5, 23.5, 28], [-171, 43, 25], [-202.6, 40, 25]];
export const HOP = 20; // m/s: how hard the hot air over the lava bounces you. 7.4 m high: onto every yard down there
export const TEXTS = {
  'area.demon': ['The demon castle', '魔王城'], 'dc.gate': ['The iron gate', '铁门'], 'dc.lava': ['Hop to a rock. The hot air columns carry you up', '跳到石头上，热气柱会送你上去'],
  'dc.short': ['A ring of embers at the gate now brings you here', '门口亮起火环，可以直接回到这里'], 'dc.ring': ['Stand in the ring', '站进火环'],
};

export function demonCastle(K, { C, top }) {
  const parts = [], way = [], side = [], rings = [], D = C.demon = { parts, way, side, rings, LAKE, KEEP, COURTS, YARDS, LAVA };
  const none = { look: 'none', demon: 1 }, wave = (t, sec, ph = 0) => sin((t / sec + ph) * TAU);
  // what: how the picture draws it. firm: it stays where it is
  const firm = s => !s.move && !s.conv && !s.blink && !s.crumble && !s.swivel && !s.spin;
  const box = (what, u, v, y, hu, hv, o = {}) => { const q = at(u, v), s = K.box(q.x, y, q.z, hu, hv, { ...none, h: 1.6, ...o }); s.firm = firm(s); parts.push({ what, s }); return s; };
  const disc = (what, u, v, y, r, o = {}) => { const q = at(u, v), s = K.cyl(q.x, y, q.z, r, { ...none, h: 1.4, ...o }); s.firm = firm(s); parts.push({ what, s }); return s; };
  const B = (what, x, z, y, hx, hz, o) => box(what, X0 - x, z - Z0, y, hx, hz, o), O = (what, x, z, y, r, o) => disc(what, X0 - x, z - Z0, y, r, o); // the same, by the numbers of the map (docs/castle/COURSE.md)
  const crust = { crumble: { hold: 1.3, back: 2.6 } }, coal = (phase, on = 3.6, period = 4.8) => ({ blink: { period, on, phase } }); // a crust breaks a while after your foot; a coal cools down on a beat
  const spots = (...l) => l, turning = (rest, turn, part, ph = 0) => { const T = rest + turn; return { turns: true, swivel: t => { const u = (t + ph) / T, n = floor(u), k = (u - n) * T; return (n + smooth(min(1, max(0, (k - rest) / turn)))) * part; }, tell: t => { const u = (t + ph) / T, k = (u - floor(u)) * T; return k > rest ? .35 : max(0, 1 - (rest - k) / .9); } }; }; // it rests, its seams light up for the last .9 s, and then it turns
  const hammers = D.hammers = [], hammer = (x, y, z, sec, ph) => { const h = K.haz({ kind: 'swing', look: 'dk_hammer', own: true, x, y: y + 7.95, z, L: 7, r: .8, half: 0, force: 7, ang: t => .95 * sin((t / sec + ph) * TAU) }); hammers.push(h); return h; }; // it only pushes
  const go = (s, part, o = {}) => { way.push({ s, part, ...o }); return s; };
  const yard = (id, part, o) => { const q = YARDS.find(y => y.id === id); return go(box('yard', X0 - q.x, q.z - Z0, q.y, q.half, q.half, { h: 2 }), part, o); }, court = (q, part) => go(box('court', X0 - q.x, q.z - Z0, q.y, q.half + RIM, q.half + RIM, { h: 2.4 }), part);

  // The road climbs and comes down between the courts: over dc2, over dc8, over the grate before the keep; no step is higher than 1.3.
  // ---- 1  the gate and the causeway: broad slabs, one easy jump each
  const y0 = 2.7, pier = box('pier', -3.25, 0, y0, 11.75, 5, { h: 4 }); D.pier = pier; D.gate = { x: at(5.4, 0).x, y: y0, z: Z0 }; // from the hill, over the rim of the shell, between two plates
  for (const v of [-1, 1]) K.box(D.gate.x, y0 + 11, Z0 + v * 4, 1.5, 1.5, { ...none, h: 11, wall: true }); // the towers of the gate
  box('step', -15.5, 0, y0 - .36, .6, 3.4, { h: 2 }); D.foot = { x: at(-19, 0).x, z: Z0 };
  go(pier, '1 causeway', { stroll: true, aim: [at(0, 0).x, Z0] });
  go(box('slab', 13.2, 0, .8, 2.6, 3.4), '1 causeway'); yard('dc1', '1 causeway');
  go(O('stair', -80.4, -16.9, -.5, 2), '1 causeway'); go(O('dial', -82.5, -24.3, .3, 3, { spin: TAU / 24 }), '1 causeway'); go(O('stair', -84.8, -30.6, 1.2, 1.9), '1 causeway'); yard('dc2', '1 causeway'); // the first thing that turns: a broad round stone that carries you round
  const sink = (ph, k = .55) => ({ move: (t, o) => { o.y -= k * (1 - wave(t, 10, ph)); } });
  go(O('sink', -101.6, -33, 1.1, 1.9, sink(.1, .3)), '1 causeway'); go(O('sink', -107, -29.4, -.2, 1.9, sink(.5, .3)), '1 causeway'); go(O('stair', -111, -24.4, -1.7, 1.9), '1 causeway');
  // ---- 2  the lava court: the first of the four
  court(COURT, '2 court');
  // ---- 3  over the crossing: a beam to a yard, a beam under the first hammer, the first coal, crusts, stones that sink
  go(way.at(-1).s, '3 crossing', { stroll: true, aim: spots(-122.6, -2) }); go(B('walk', -126.7, -2, -3, 2.3, 1.2), '3 crossing', { stroll: true, aim: spots(-126.7, -2) }); yard('dc7', '3 crossing', { stroll: true, aim: spots(-131, -2) });
  go(B('walk', -134, -12, -3, 1.25, 5), '3 crossing', { stroll: true, aim: spots(-134, -8.2) }); hammer(-134, -3, -13, 4.4, 0); go(way.at(-1).s, '3 crossing', { stroll: true, timed: true, aim: spots(-134, -16) });
  go(B('slab', -134, -21, -2, 2, 2), '3 crossing'); go(B('coal', -138.7, -21, -1, 1.6, 1.6, { h: .7, ...coal(0) }), '3 crossing'); yard('dc3', '3 crossing');
  go(O('sink', -144.4, -28.8, .9, 1.75, sink(0, .4)), '3 crossing'); go(O('crust', -138.6, -32.4, 1.8, 1.7, { h: .6, ...crust }), '3 crossing'); yard('dc8', '3 crossing');
  go(O('crust', -130, -46.7, 1.9, 1.75, { h: .6, ...crust }), '3 crossing'); go(O('sink', -135.8, -50, .8, 1.75, sink(.6, .4)), '3 crossing'); yard('dc4', '3 crossing');
  // ---- 4  the turning bridge: a wheel of four arms on a pillar. It rests 3.2 s with an arm at every bank, its seams light up, and it goes a quarter further in 2.8 s, you too if you stand on it.
  //         To the west Ozmarel, to the north a yard, to the south a landing where a harder short way from dc3 arrives
  const W = D.wheel = { x: -162.85, y: 0, z: -48.85, r: 9, w: 1.7 }, land = (x, z, y, hx, hz, yaw) => { const s = B('landing', x, z, y, hx, hz, { h: 1.2 }); s.look2 = yaw; return s; }, turn4 = turning(3.2, 2.8, PI / 2);
  const east = land(W.x + 10.34, W.z, W.y - .2, 1.2, 2.2, -PI / 2), west = land(W.x - 10.35, W.z, W.y + .2, 1.2, 2.2, PI / 2); W.arms = [0, 1].map(i => B('arm', W.x, W.z, W.y, W.r, W.w, { h: .7, yaw: i * PI / 2, ...turn4 })); W.hub = O('hub', W.x, W.z, W.y + .1, 2.5, { h: .5 });
  go(east, '4 turning bridge', { stroll: true, aim: spots(W.x + 10.2, W.z) }); go(W.hub, '4 turning bridge', { stroll: true, timed: true, aim: spots(W.x, W.z) }); go(west, '4 turning bridge', { stroll: true, timed: true, aim: spots(W.x - 10.2, W.z) });
  const s0 = [{ s: W.arms, stroll: true, timed: true, aim: spots(W.x, W.z - 8) }], dc9 = yard('dc9', 'aside'); way.pop(); s0.push({ s: dc9, stroll: true, timed: true, aim: spots(W.x, W.z - 12) }); side.push({ name: 'the yard behind the turning bridge', from: [W.x, W.y + .3, W.z], way: s0 });
  const south = B('landing', W.x, -37.35, W.y, 2.6, 2.2, { h: 1.2 }); south.look2 = PI; side.push({ name: 'the short way over the coals', from: [-148.6, 0, -23.4], way: [{ s: B('coal', -153.4, -26.6, 0, 1.45, 1.45, { h: .7, ...coal(0, 2.8, 4.8) }) }, { s: B('coal', -157.6, -31.6, .1, 1.45, 1.45, { h: .7, ...coal(-1.2, 2.8, 4.8) }) }, { s: south }, { s: W.hub, stroll: true, timed: true, aim: spots(W.x, W.z) }] });
  court(CINDER, '4 cinder halls');
  // ---- 5  a stone that glides, a drum that rolls between its bearings, a yard, a belt that runs against you, a round grate, and the door of the keep
  const ku = X0 - KEEP.x, kv = KEEP.z - Z0; go(O('glide', -186.8, -32.7, -.9, 1.95, { move: (t, o) => { o.x += 2.2 * wave(t, 10); } }), '5 to the keep');
  go(B('slab', -187.6, -27.4, .2, 1.5, 1.6), '5 to the keep'); go(B('log', -193.4, -27.4, .2, 4.1, .8, { h: 1.6, conv: [0, .7] }), '5 to the keep', { stroll: true, aim: spots(-196.4, -27.4) }); yard('dc10', '5 to the keep', { stroll: true, aim: spots(-200, -27.4) });
  go(B('belt', -193.2, -20, 1, 4, 1.8, { h: .8, conv: [-1.8, 0] }), '5 to the keep'); go(O('grate', -185.8, -17.2, 1.6, 2, { h: .5 }), '5 to the keep');
  const sill = box('slab', ku, kv - 15.4, KEEP.floor, 2.6, 2, { h: 2 }), hall = disc('hall', ku, kv, KEEP.floor, KEEP.r + .4, { h: 3 }); go([sill, hall], '5 to the keep');
  // ---- 6  inside: ledges along the wall, a rope across or the long way round, warm air that lifts you, and out by a door high up
  const ring = (a, r) => ({ u: X0 - KEEP.x - r * sin(rad(a)), v: KEEP.z + r * cos(rad(a)) - Z0 }), ledge = (a, y, r = 1.75, R = 11.6, o = {}) => { const q = ring(a, R), s = disc('ledge', q.u, q.v, y, r, { h: .7, ...o }); s.turn = rad(a); return s; };
  const N = 24, step = TAU / N; D.walls = []; for (let i = 0; i < N; i++) { const a = i * step, R = KEEP.r + .6, x = KEEP.x + R * sin(a), z = KEEP.z + R * cos(a), wall = (yTop, h) => D.walls.push(K.box(x, yTop, z, 2.02, .6, { ...none, h, yaw: a, turns: true, wall: true }));
    if (i === 12) wall(28.7, 28.7 - 4.2); else if (i === 0) { wall(KEEP.sill, KEEP.sill + 3); wall(28.7, 2.6); } else wall(28.7, 32); }
  const named = (what, s) => { parts.at(-1).what = what; return s; }, cr = (a, y) => named('crust', ledge(a, y, 1.75, 11.6, crust)), co = (a, y, ph, on, period) => named('coalr', ledge(a, y, 1.75, 11.6, coal(ph, on, period)));
  go(ledge(150, .3), '6 keep, below', { off: true }); go(ledge(121, 1.6), '6 keep, below'); go(co(92, 2.9, 0), '6 keep, below'); go(ledge(63, 4.2), '6 keep, below'); go(cr(34, 5.5), '6 keep, below'); const A = go(ledge(0, 6.8, 2.6, 11.2), '6 keep, below');
  [-34, -63, -92, -121, -150].forEach((a, i) => go(ledge(a, 7.2 + .32 * i, 1.8, 11.4, { move: (t, o) => { o.y += .35 * wave(t, 8, i * .3); const k = .5 * wave(t, 12, i * .37); o.x += k * cos(rad(a)); o.z -= k * sin(rad(a)); } }), '6 keep, round')); const BB = go(ledge(180, 8.9, 2.6, 11.2), '6 keep, round');
  const V = K.vine(KEEP.x, 21, KEEP.z, 12.4, { amp: .5, w: TAU / 6, look: 'rope' }); V.grab = 1.9; V.wide = 1.9; V.face = { x: BB.x, z: BB.z }; D.rope = V; side.push({ name: 'over the rope', from: [A.x, A.y, A.z], way: [{ s: V, vine: true }, { s: BB }] });
  const l = ring(218, 8.2), L = at(l.u, l.v); D.lift = K.lift(L.x, L.z, 1.5, 4, 14.8, { v: 9, look: 'none', hover: true }); go(D.lift, '6 keep, up', { lift: true }); yard('dc11', '6 keep, up', { deep: 14 }); // a strong one on a slab half way up
  const bob = ph => ({ move: (t, o) => { o.y += .4 * wave(t, 8, ph); } }), up = '6 keep, top'; // and once round again, on the wall: firm, moving, firm, two coals, firm, two crusts, and so on
  go(ledge(316, 14, 1.5), up); go(ledge(344, 14.9, 1.8, 11.4, bob(0)), up); go(ledge(12, 15.8, 1.5), up); go(co(40, 16.5, 0, 3.1, 4.4), up); go(co(68, 17.2, -.6, 3.1, 4.4), up); go(ledge(96, 17.8, 1.5), up); go(cr(124, 18.3), up); go(cr(152, 18.8), up);
  go(ledge(180, 19.2, 1.5), up); go(ledge(210, 19.6, 1.8, 11.4, { move: (t, o) => { const a = rad(210), k = .8 * wave(t, 9); o.x += k * cos(a); o.z -= k * sin(a); } }), up); go(ledge(240, 20, 1.5), up); go(co(266, 20.6, 0, 3.1, 4.4), up); go(ledge(292, 21, 1.5), up); go(cr(320, 21.5), up); const out = ledge(0, KEEP.sill, 2.9, 11.4); go(out, '6 keep, up');
  // ---- 7  over a bridge to the gallery that hangs on chains: the third
  hammer(KEEP.x, KEEP.sill, KEEP.z + 16, 4.4, .2); hammer(KEEP.x, KEEP.sill, KEEP.z + 18.6, 4.4, .45); go(box('walk', ku, kv + 17.4, KEEP.sill, 1.5, 3.6, { h: .8 }), '7 gallery', { stroll: true, timed: true, aim: [KEEP.x, KEEP.z + 19.6] }); court(GALLERY, '7 gallery');
  // ---- 8  the last road, on the side of the gate: all of it together. A bar that never stops turning, coals, a yard high over the lava, a jet of hot air in bursts, and a bridge that swings to the roof
  const T8 = '8 last road'; go(O('stair', -170.9, 36.5, 22.6, 1.5, { h: 1.2 }), T8); go(B('bar', -163.4, 36.5, 23.2, 4.7, 1.25, { h: .7, turns: true, spin: TAU / 26 }), T8, { timed: true }); go(O('stair', -155.6, 36.5, 23.8, 1.6, { h: 1.2 }), T8);
  go(B('coal', -156.4, 31.4, 24.2, 1.7, 1.7, { h: .7, ...coal(0, 3.1, 4.4) }), T8); go(B('coal', -159.4, 27.4, 24.7, 1.7, 1.7, { h: .7, ...coal(-.6, 3.1, 4.4) }), T8); yard('dc12', T8);
  go(O('stair', -163, 10.4, 26.2, 1.5, { h: 1.2 }), T8); D.jet = K.lift(-163, 5, 1.5, 24.6, 30.6, { v: 9, period: 4.4, on: 2.6, look: 'none', hover: true }); go(D.jet, T8, { lift: true, timed: true }); go(O('stair', -159, -1.4, 28.6, 1.6, { h: 1.2 }), T8, { deep: 14 });
  D.last = B('swing', -167.1, -1.4, 29.3, 5.2, 1.3, { h: .7, ...turning(2.8, 2, PI / 2) }); go(D.last, T8, { timed: true });
  D.rim = Object.assign(K.cyl(KEEP.x, KEEP.roof - .05, KEEP.z, KEEP.out + 1.6, { ...none, h: 10 }), { gone: true, lens: true }); // only for the lens: the rim of the roof as it is drawn. With you on the gallery, close to the keep, the lens looked over the wall (28.7) right into this rim, and you saw neither yourself nor Vhorrak
  // The same for what is drawn round the four courts and stands higher than you: with your back to the edge the lens hung in a tower and half your picture was wall. [x, z, top, half x, half z, foot]: measured from the drawn stone (tests/sky/demon_lens.test.mjs)
  for (const [x, z, y, hx, hz, foot] of D.screens = [[-207.5, 17, 43.4, 3.5, 3, 20], [-203.8, 26.9, 30.2, 4.7, 4.2, 18], [-186.8, 62.4, 33.9, 3.5, 3.5, 18], [-208, -49, 9.6, 2.5, 4.5, -6]]) Object.assign(K.box(x, y, z, hx, hz, { ...none, h: y - foot }), { gone: true, lens: true });
  court(THRONE, T8); D.throne = { x: THRONE.x - 13.6, y: THRONE.y, z: THRONE.z }; box('throne', ku + 14, kv, THRONE.y, 1.8, 2.4, { h: 1.2 });
  // ---- aside, harder: small grates, and a floor of tiles that change place, to an island with a chest
  const s1 = [[54, 16.2, -2.9], [57.6, 20.3, -2.7], [62.4, 22.9, -2.6]].map(([u, v, y], i) => ({ s: disc('grate', u, v, y, 1.35, { h: .4, ...(i === 2 ? { move: (t, o) => { o.x += .9 * wave(t, 8); } } : {}) }) }));
  const quarter = t => { const n = floor(t / 4), k = t - n * 4; return (n + smooth(min(1, max(0, (k - 2.6) / 1.4)))) * PI / 2; }; // still for 2.6 s, then a quarter turn
  for (let i = 0; i < 3; i++) s1.push({ s: [0, 1].map(j => box('tile', 69.5 + 6.9 * i, 23.3, -2.6, 1.4, 1.4, { h: .7, move: (t, o) => { const a = quarter(t) + j * PI + (i % 2 ? PI : 0); o.x += 1.9 * cos(a); o.z += 1.9 * sin(a); } })) });
  for (let i = 0; i < 3; i++) { const u = 69.5 + 6.9 * i; box('rotor', u, 23.3, -3.35, 1.9, .3, { h: .3, turns: true, swivel: t => -quarter(t) }); disc('post', u, 23.3, -3.7, .55, { h: 4 }).firm = false; } // what turns them: a post with an arm under each pair
  const isle = yard('dc6', 'aside'); way.pop(); s1.push({ s: isle }); side.push({ name: 'the floor of tiles', from: [COURT.x, COURT.y, COURT.z + 10], way: s1 }); D.chest = { id: 'dc_f1', area: 'castle', kind: 'chest', x: isle.x - 3.8, y: isle.y, z: isle.z + 3.8, yaw: 2.4 }; C.finds.push(D.chest);

  // ---- the rings of embers, at the edge of each court, out of the way of a fight
  const throwRing = (x, y, z, to, open) => rings.push({ id: rings.length, x, y, z, to, open }), gate = { x: pier.x + 6, y: pier.y, z: pier.z };
  COURTS.forEach((q, i) => { if (i < 3) throwRing(pier.x + 9.8 - 2.7 * i, pier.y, pier.z + 3.7, { x: q.x + (i < 2 ? 9 : 0), y: q.y, z: q.z - (i < 2 ? 0 : 9) }, i + 1); throwRing(q.x + 10.8, q.y, q.z + 10.8, gate, i + 1); });
  throwRing(isle.x - 3.8, isle.y, isle.z - 3.8, { x: COURT.x, y: COURT.y, z: COURT.z + 9 }, 0);

  // ---- after a fall: black rocks low in the lake, so that one is never far, and vents that carry you up again. A vent is always on
  const rock = (x, z, r = 2.2) => O('rock', x, z, -5.9, r);
  for (const [x, z] of ROCKS) rock(x, z);
  const vent = (x, z, y0, y1) => { const l = K.lift(x, z, 1.5, y0, y1, { v: 11, look: 'none', hover: true }); (D.vents ||= []).push(l); return l; };
  for (const [x, z, y1] of VENTS) { rock(x, z, 2.4); vent(x, z, -5.9, y1); }
  { const q = ring(195, 7), c = at(q.u, q.v); vent(c.x, c.z, KEEP.floor, 21); } // in the keep: from the floor to two thirds of the wall

  // ---- the lava. It never ends anything and never carries you back: a burst of hot air bounces you up where you fell, and you steer
  const inset = (s, x, z) => { if (s.kind === 'cyl') { const dx = x - s.x, dz = z - s.z, l = hypot(dx, dz), k = l ? min(1, max(0, s.r - 1.3) / l) : 0; return { x: s.x + dx * k, y: s.y, z: s.z + dz * k }; } const hx = max(0, s.hx - 1.2), hz = max(0, s.hz - 1.2); return { x: max(s.x - hx, min(s.x + hx, x)), y: s.y, z: max(s.z - hz, min(s.z + hz, z)) }; };
  const inLake = p => abs(p.x - LAKE.x) < LAKE.hx && abs(p.z - LAKE.z) < LAKE.hz, solid = parts.map(q => q.s).filter(s => s.firm && !s.turns && s.y < 4 && hypot(s.x - KEEP.x, s.z - KEEP.z) > KEEP.r /* not through its wall */ && s.y > LAVA + 1 && (s.r || min(s.hx, s.hz)) > 1.2);
  const shore = (p, high, skip = 0) => { const l = []; for (const s of solid) if (s.y <= high) { const q = inset(s, p.x, p.z); l.push({ to: q, d: hypot(q.x - p.x, q.z - p.z) }); } l.sort((a, b) => a.d - b.d); return l[min(skip, l.length - 1)]; }; // the nearest place to stand, or the one after it
  const reach = .05, roofs = solid.concat(parts.map(q => q.s).filter(s => s.spin && s.r && s.y < 4)), over = p => roofs.find(s => s.y - s.h < LAVA + 8.8 /* a hop and your head */ && s.y - s.h > LAVA - 1 && (s.r ? hypot(p.x - s.x, p.z - s.z) < s.r + reach : abs(p.x - s.x) < s.hx + reach && abs(p.z - s.z) < s.hz + reach)) || null;
  const outOf = (s, p) => { // the shortest way out from under it that does not end under or against the next one
    const dx = p.x - s.x, dz = p.z - s.z, l = hypot(dx, dz) || 1, ways = s.r ? [[dx / l, dz / l, s.r - l], [dz / l, -dx / l, s.r], [-dz / l, dx / l, s.r]] : [[1, 0, s.hx - dx], [-1, 0, s.hx + dx], [0, 1, s.hz - dz], [0, -1, s.hz + dz]];
    ways.sort((a, b) => a[2] - b[2]); return ways.find(([a, b, d]) => !solid.some(o => o !== s && (o.r ? hypot(p.x + a * (d + 1) - o.x, p.z + b * (d + 1) - o.z) < o.r + .5 : abs(p.x + a * (d + 1) - o.x) < o.hx + .5 && abs(p.z + b * (d + 1) - o.z) < o.hz + .5))) || ways[0];
  };
  D.throwTo = (p, to, sec = 1.25, high = 5) => { p.breeze = { bow: true, x: to.x, z: to.z, y: to.y, x0: p.x, y0: p.y, z0: p.z, t: 0, T: sec, high }; p.vine = p.lift = null; };
  D.arc = (a, b, l) => { const k = (D.gate.x - a.x) / (b.x - a.x || 1), h = 7 + l / 12; return k > 0 && k < 1 ? min(36, max(h, (D.gate.y + 13 - a.y - (b.y - a.y) * k) / (4 * k * (1 - k)))) : h; }; // so high that you fly over the gate, not through it
  D.fall = (p, emit) => {
    const q = p.breeze; if (q?.bow) {
      q.t += 1 / 60; const k = min(1, q.t / q.T), was = p.y; p.x = q.x0 + (q.x - q.x0) * k; p.z = q.z0 + (q.z - q.z0) * k; p.y = q.y0 + (q.y + .25 - q.y0) * k + 4 * q.high * k * (1 - k); p.vx = p.vz = 0; p.vy = max(-9, min(9, (p.y - was) * 60)); p.ground = null; p.glide = false; p.dive = p.slide = p.stun = p.dead = 0; p.vine = null; p.jumps = 2;
      if (k >= 1) { p.breeze = null; p.vy = -2; } return true;
    }
    if (p.x > EDGE + 8) { if (p.ground) p.firm = null; return false; }
    if (p.ground?.demon) { p.breeze = null; /* the turtle's wind lets go of you here, or your next jump took you back to the grass */ if (!p.ground.blink && !p.ground.crumble) p.hops = p.lean = 0; /* a coal or a crust goes away under you: that is not standing */ if (p.ground.firm) p.firm = { ...inset(p.ground, p.x, p.z) }; return true; }
    if (q || !p.firm) return false; // you fell off the turtle: its warm wind takes you back to the grass (castle.js)
    if (p.y >= LAVA) {
      if (p.hops > 1 && p.lean !== p.hops && hypot(p.vx, p.vz) < 2) { const { to, d } = shore(p, 0, floor((p.hops - 2) / 2) % 4); if (p.y > to.y + .3 || p.vy < 0) { p.lean = p.hops; if (d > .1) { const v = min(9, 1 + sqrt(14 * d)); p.vx = (to.x - p.x) / d * v; p.vz = (to.z - p.z) / d * v; p.nudge = 1.4; } } } // nobody steers: once in every hop, as soon as you are above it, it leans to the nearest low rock
      return true;
    }
    if (!inLake(p)) { const to = shore(p, 1e9).to, l = hypot(to.x - p.x, to.z - p.z); D.throwTo(p, to, 1.1 + l / 40, 5 + l / 12); return true; } // off the world: onto the nearest rock
    if (p.hops >= 9 && hypot(p.vx, p.vz) < 2) { D.throwTo(p, shore(p, 1e9).to, 1.2, 8); p.hops = 0; return true; } // a phone that was put down, or pressed against a wall for a quarter of a minute: then it does help
    p.y = LAVA; p.vy = HOP; p.hops = (p.hops || 0) + 1; p.jumps = 1; p.air = 1; p.silk = P_GLIDE; p.glide = p.cut = p.dived = p.long = p.sinking = false; p.dive = p.slide = p.belly = p.stun = p.kick = 0; p.lift = null; p.wasWall = -1; emit('lava', p);
    const s = over(p); if (s) { const [nx, nz] = outOf(s, p); p.vx = nx * 7; p.vz = nz * 7; p.vy = 4; p.nudge = .3; } // under a slab: out from under it first
    return true;
  };
  return D;
}
