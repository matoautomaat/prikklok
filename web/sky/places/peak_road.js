// WOLKENTUIN, the dark mountain: THE LONG ROAD to Warlord Ashyoke. Behind the Horned Gate (peak_gate.js) lies the old Slag Yard; from there a road of cinder goes
// west, out over a gulf of lava: a walk, a crossing, a gate you open alone, the forge, a gate you open with two, a bridge, and then his yard.
// Ground and measures only. The rocks and the gates: echo/peak_road_rules.js; the picture: echo/peak_road.js. docs/peak/ROAD.md has the map.
//   cowRoad(C, K)      -> C.cow = { lens, parts, rocks, gates, way, lift, back }        called last in peak.js, before the course is closed
//   C.cow.sealed()     after K.seal: a rock is found everywhere along its groove
//   In the world it lies beyond the Daughter's Back and runs EAST: peak_turn.js turns it there. parts, rocks, gates, lift, court and hall are read as at home.
//   overGulf(x, z)     a place in the world: out here there are no caves under you: only the lava, LAVA high. gulf(p): fallen in; the rule of sim.js puts you back where you last stood
//   parts: what the picture draws, [{ what, s }];  way: every step for the walker of tests/sky/cow_road.test.mjs
import { Math } from '../combat/rt_exact.js'; // the same last digit on every phone and on the server
const { sin, cos, hypot, min, abs, PI } = Math, TAU = PI * 2;
import { atHome, out, view, TURN } from './peak_turn.js'; // where all of this lies in the world: the numbers here are those of home
export const FORE = { x: -68, z: -14, r: 15 };      // the old Slag Yard, now the beginning of the road. Who saved here or stands here stands on the road
export const MOVED = [-180, -16];                    // so far went the yard, the cage above it and everything that hangs there
export const LAVA = -4.2, WEST = -84;                // from WEST on there is only the gulf below
export const BACK = { x: -222, y: 0, z: -30, yaw: -PI / 2 }; // behind the last gate: here you stand again when he was too strong
export const LIFT = { low: { x: -60.4, y: 0, z: -23.4, yaw: 0 }, high: { x: -224.4, y: 0, z: -24.9, yaw: -PI / 2 } }; // the chain lift
export const FOLD = .55; // the hot air above the lava folds the umbrella: so long it still helps a jump. With all of it (2.6 s, 25 m) you flew past the second gate
export const overGulf = (x, z) => x > TURN.x - WEST; // a place in the world
export const LINE = [[-83, -14], [-90, -16.4], [-97, -18], [-104.5, -17], [-112, -14], [-119, -9], [-126, -3.5], [-132, 2.6], [-138, 8]]; // the middle of the cinder road
const SIDE = [[-113.4, -21.6], [-112.6, -28.6], [-108.6, -34.4]]; // a side path, to the chest
const DUNES = [[-88, -22.5, 5.5, 1.5], [-95, -11, 5.5, 1.7], [-101.6, -24.4, 5, 1.6], [-107.4, -9.6, 5.6, 1.9], [-121, -16.6, 5.2, 1.5], [-117.4, -1.6, 5, 1.4], [-133.6, -5, 5.6, 1.9], [-127, 6, 5, 1.5]]; // x, z, r, h
export const CART = { x: -99.6, z: -13.4, yaw: .5 }, CHEST = { x: -107.4, z: -36.2, yaw: .6 };
export const COURT = { x: -188, z: 35, hx: 11, hz: 9 }, HALL = { x: -207, z: -30, hx: 12, hz: 11 };
export const GATES = [{ id: 'g2', x: -199, z: 35, yaw: -PI / 2, wide: 2.7 }, { id: 'g3', x: -219, z: -30, yaw: -PI / 2, wide: 2.7 }]; // yaw: the way you go through
// From stone to stone, for who shows the way: first to the second gate, then through the forge to the third. x, z, y
const OVER = [[-141, 9, 0], [-148.8, 10.6, .3], [-154, 13, .8], [-159.2, 10.8, 1.3], [-165.6, 13.2, 1.2], [-172.2, 13.8, 1], [-178.6, 13.8, 1], [-185, 14.4, 1], [-190.4, 16.6, .8], [-192.4, 21.4, .5], [-189.6, 29, 0], [-196, 35, 0]];
const FORGE = [[-207, 35, 0], [-207, 24.4, .5], [-207, 12.4, .5], [-207, 2.4, .8], [-207, -3.9, .8], [-207, -9.2, .55], [-207, -14.5, .3], [-207, -21.8, 0], [-212, -25.6, 0], [-216, -29, 0]];
const along = (l, me) => { let i = 0, d = 1e9; l.forEach((q, k) => { const e = hypot(q[0] - me.x, q[1] - me.z); if (e < d) { d = e; i = k; } }); const n = l[i + 1]; return n && (d < 2.4 || hypot(n[0] - me.x, n[1] - me.z) < hypot(n[0] - l[i][0], n[1] - l[i][1])) ? i + 1 : i; };
// And back: from behind the last gate the only way out is the chain lift, for there is lava under the road. to: where you want to be; null: go straight there
export const backOnRoad = (me, to, lift = false) => (lift && me.x < GATES[1].x - .5 && me.x > FORE.x + MOVED[0] - 20 && to.x > WEST ? { x: LIFT.high.x, z: LIFT.high.z, at: 'lift' } : null);
// For markers and quest lines: the place to walk to now if you want to be in his yard. null: go straight there. lift: the chain lift already runs for you
export function nextOnRoad(me, lift = false) {
  if (me.x < GATES[1].x - .5 && me.x > FORE.x + MOVED[0] - 20) return null;
  if (me.x > WEST) return lift ? { x: LIFT.low.x, z: LIFT.low.z, at: 'lift' } : hypot(me.x - FORE.x, me.z - FORE.z) < FORE.r + 1.5 /* the road begins a step outside the circle */ ? { x: LINE[2][0], z: LINE[2][1], at: 'road' } : { x: FORE.x, z: FORE.z, at: 'fore' };
  if (me.x > -134) { const n = LINE.find(q => q[0] < me.x - 5) || LINE.at(-1); return { x: n[0], z: n[1], at: 'road' }; }
  const [l, g, at] = me.x > GATES[0].x - .5 ? [OVER, GATES[0], 'stone'] : [FORGE, GATES[1], 'forge'], i = along(l, me), [x, z, y] = l[i];
  return i === l.length - 1 ? { x: g.x, y: 0, z: g.z, at: g.id } : { x, y, z, at };
}
const R = 1.15; // half a rock
// rocks: from, along which axis, how far to the mouth. duo: the two that go together
export const ROCKS = [
  { id: 'c', gate: 0, x: -183, z: 36, ax: 'z', to: 6.6 }, { id: 'b', gate: 0, x: -193, z: 36, ax: 'x', to: 14.6 }, { id: 'a', gate: 0, x: -193, z: 30.4, ax: 'z', to: 12.2 },
  { id: 's', gate: 1, x: -202, z: -24.6, ax: 'x', to: -8, duo: 'n' }, { id: 'n', gate: 1, x: -202, z: -35.4, ax: 'x', to: -8, duo: 's' },
];

export function cowRoad(world, kit) {
  const { C, K } = atHome(world, kit);
  const parts = [], way = [], none = { look: 'none' }, wave = (t, sec, ph = 0) => sin((t / sec + ph) * TAU);
  const put = (what, s) => { parts.push({ what, s }); return s; }, go = (s, part, o = {}) => { way.push({ s, part, ...o }); return s; };
  const box = (what, x, z, y, hx, hz, o = {}) => put(what, K.box(x, y, z, hx, hz, { ...none, h: 1.6, ...o })), disc = (what, x, z, y, r, o = {}) => put(what, K.cyl(x, y, z, r, { ...none, h: 1.6, ...o }));
  const wall = (x, z, hx, hz, top = 9) => box('wall', x, z, top, hx, hz, { h: top + 2, wall: true });

  // ---- 1  the cinder road: a land of its own with low dunes; along its edge heaps of slag, so nobody runs off
  const mid = LINE[4], at = ([x, z]) => [x - mid[0], z - mid[1]], blobs = [...LINE.map(p => [...at(p), 7.2]), ...SIDE.map(p => [...at(p), 4.6])];
  const road = put('road', K.land({ x: mid[0], y: 0, z: mid[1], blobs, hills: DUNES.map(([x, z, r, h]) => [...at([x, z]), r, h]), h: 2.4, k: 3, ragged: 0, ...none })); road.bare = true;
  const heaps = []; { // round the outline: a point every few metres where the ground ends, not where you come in and go out
    const out = (x, z) => hypot(x - FORE.x, z - FORE.z) < FORE.r + 1.5 || hypot(x + 145, z - 9.6) < 4.4, all = [...LINE, ...SIDE], n = 26;
    for (const [cx, cz] of all) for (let i = 0; i < n; i++) { const a = i * TAU / n, dx = sin(a), dz = cos(a); let d = 0; while (d < 12 && road.sd(cx + dx * d, cz + dz * d) < -.8) d += .2; const x = cx + dx * d, z = cz + dz * d; if (d > 11.9 /* along the road: no edge there */ || out(x, z) || heaps.some(q => hypot(q[0] - x, q[1] - z) < 1.9)) continue; heaps.push([x, z]); }
    for (const [i, [x, z]] of heaps.entries()) { const h = road.top(x, z) + 1.5 + .4 * sin(i * 2.3); disc('heap', x, z, h, 1.25, { h: h + 1.6 }); }
  }
  for (const [x, z] of [[-82.2, -22.4], [-82.2, -6.2], [-83.8, -23.2], [-84.4, -5.4]]) disc('heap', x, z, 1.8, 1.25, { h: 3.4 }); // where the old yard and the road meet
  disc('cart', CART.x, CART.z, road.top(CART.x, CART.z) + 1.3, 1.5, { h: 2 });
  for (const [x, z] of [[-90, -16.4], [-104.5, -17], [-119, -9], [-132, 2.6], [-141, 9]]) go(road, '1 road', { stroll: true, aim: [x, z] });

  // ---- 2  the first crossing: pillars of basalt, two boats of slag, then a chain, or the flat stones beside it
  const P1 = '2 pillars'; go(disc('pillar', -148.8, 10.6, .3, 2), P1); go(disc('pillar', -154, 13, .8, 1.8), P1); go(disc('pillar', -159.2, 10.8, 1.3, 1.7), P1); go(disc('rest', -165.6, 13.2, 1.2, 3), P1);
  const boat = (x, s) => box('boat', x, 13.8, 1, 1.9, 1.7, { h: 2, move: (t, o) => { o.x += 1.3 * s * wave(t, 9); } }); go(boat(-172.2, 1), P1); go(boat(-178.6, -1), P1); go(disc('rest', -185, 14.4, 1, 2.8), P1);
  const v = K.vine(-185, 12.6, 21.8, 9.4, { amp: .46, w: TAU / 5.6, look: 'none' }); v.grab = 1.9; v.wide = 1.9; v.face = { x: -185, z: 30 };
  const beside = [[-190.4, 16.6], [-192.4, 21.4]].map(([x, z], i) => disc('sink', x, z, .8 - .3 * i, 1.7, { move: (t, o) => { o.y -= .4 * (1 - wave(t, 8, i * .4)); } })); for (const s of beside) go(s, P1);

  // ---- 3  the court of the furnaces: three rocks, three mouths, one wheel, the second gate
  const c = COURT, court = box('court', c.x, c.z, 0, c.hx, c.hz, { h: 2.4 }); go(court, '3 rocks', { aim: [-189.6, 29] }); go(court, '3 rocks', { stroll: true, aim: [-196.6, 33.4] });
  wall(c.x - 9.75, c.z - c.hz, 2.6, .6); wall(-181 + .5, c.z - c.hz, 3.5, .6); wall(c.x, c.z + c.hz, c.hx, .6); wall(c.x + c.hx, c.z, .6, c.hz); // the way in lies between -195 and -184
  wall(c.x - c.hx, 41.2, .7, 2.8); wall(c.x - c.hx, 28.9, .7, 3.4);
  for (const [x, z] of [[-199.4, 23], [-198.7, 17], [-199.6, 11], [-199, 5]]) box('ridge', x, z, 11, 1.6, 3.1, { h: 17, wall: true }); // a ridge of basalt between the crossing and the forge: nobody jumps across
  // ---- 4  the forge: hammers that swing across the way, then three presses
  const P4 = '4 forge', X = -207; go(disc('rest', X, 35, 0, 4.4), P4, { stroll: true }); box('rest', -201, 35, 0, 3, 2.4);
  const beam = (z, hz) => go(box('beam', X, z, .5, 1.8, hz, { h: 1.2 }), P4, { wait: true }), ram = (z, ph, w = 1.35) => { K.swing('ram', .5, z, X, { ph, w }); C.hazards.at(-1).cow = 1; };
  beam(24.4, 4.4); ram(24.4, 0); beam(12.4, 5.4); ram(15, 1.2, 1.5); ram(9.8, 3.4, 1.5); go(disc('rest', X, 2.4, .8, 2.7), P4, { wait: true });
  for (let i = 0; i < 3; i++) { const z = -3.9 - 5.3 * i; go(box('plate', X, z, .8 - .25 * i, 2, 1.75, { h: 1.2 }), P4, { wait: true }); const y = .8 - .25 * i, s = disc('press', X, z, y + 5.2, 1.55, { h: 5.2 }); /* tall: nobody rides on top of it */ /* round: the rules know only a round one that comes down on you */ K.dropper(s, { P: 4.6, ph: i * 1.55, floor: y, high: 4.6 }); }

  // ---- 5  the hall of the two rocks: each goes no further than the other lets it
  const h = HALL; go(box('hall', h.x, h.z, 0, h.hx, h.hz, { h: 2.4 }), '5 two rocks', { aim: [-207, -21.8], wait: true }); go(parts.at(-1).s, '5 two rocks', { stroll: true, aim: [-215.6, -28.6] });
  wall(h.x - 7.4, h.z + h.hz, 4.6, .6); wall(h.x + 7.4, h.z + h.hz, 4.6, .6); wall(h.x, h.z - h.hz, h.hx, .6); wall(h.x + h.hx, h.z, .6, h.hz); wall(h.x - h.hx, -23, .7, 4); wall(h.x - h.hx, -37, .7, 4);
  box('middle', -205.4, h.z, 2.6, 5.8, .5, { h: 3, wall: true });
  // ---- 6  the last bridge, and beside it the place where the lift comes up
  go(box('bridge', -226.2, -30, 0, 7.6, 2.1, { h: 1 }), '6 bridge', { stroll: true, aim: [-232, -30] }); disc('rest', LIFT.high.x, LIFT.high.z, 0, 3.1);

  // ---- the gates and the rocks. Without their picture a gate stands open: nothing is ever locked by a file that did not come
  const gates = GATES.map(g => ({ ...g, s: put('gate', K.box(g.x, 9, g.z, .35, g.wide, { ...none, h: 9.2, gone: true, wall: true, name: 'cowgate' })) }));
  const rocks = ROCKS.map(r => { const o = { ...r, at: 0 }; o.s = put('rock', K.box(r.x, 2.1, r.z, R, R, { ...none, h: 2.1, name: 'rock', move: (t, q) => { q[r.ax] += o.at; } })); return o; });
  const sealed = () => { for (const r of rocks) for (let d = 0; ; d += 2) { const own = r.s.raw; const k = min(d, abs(r.to)) * (r.to < 0 ? -1 : 1), x = r.x + (r.ax === 'x' ? k : 0), z = r.z + (r.ax === 'z' ? k : 0); for (const [a, b] of [[0, 0], [2, 2], [2, -2], [-2, 2], [-2, -2]]) { const l = C.near(x + a, z + b); if (l.length && !l.includes(own)) l.push(own); } if (d >= abs(r.to)) break; } };
  const find = (id, kind, x, z, y = road.top(x, z)) => C.finds.push({ id: 'pk_f_road_' + id, area: 'peak', kind, x, y: y + .05, z }); find('chest', 'chest', CHEST.x, CHEST.z); find('cart', 'crystal', CART.x + 2.6, CART.z - .4); find('hall', 'crystal', -198, -38, 0);
  const rests = [...parts.filter(q => q.what === 'rest').map(q => q.s), court]; // for who opens the game above the lava: the nearest firm place
  const gulf = p => overGulf(p.x, p.z) && p.y < LAVA, fall = real => { const p = view(real); // fallen: p.last is where you stood; sim.js puts you there
    if (p.last && !(p.calm > 0)) return; let b = null, bd = 1e9; for (const s of rests) { const d = hypot(s.x - p.x, s.z - p.z); if (d < bd) { bd = d; b = s; } } p.last = { x: b.x, y: b.y, z: b.z }; p.calm = 0;
  };
  const lens = parts.filter(q => ['wall', 'ridge', 'gate', 'press'].includes(q.what)).map(q => q.s.raw); // in the world. Not the rocks and not the low wall in the hall of two: with one behind you the lens stood on your head; they open (peak_road_look.js: clear, opens)
  return world.cow = { lens, parts, way, court: COURT, hall: HALL, rocks, gates, road, heaps, chain: v, lift: LIFT, back: BACK, sealed, gulf, fall, calm: p => overGulf(p.x, p.z), beyond: p => out(p.x, p.z)[0] < GATES[1].x, air: p => { if (p.glide && out(p.x, p.z)[0] < -140) p.silk = min(p.silk, FOLD); } };
}
