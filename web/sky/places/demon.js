// WOLKENTUIN, the sky castle: the way to the DEMON CASTLE, west of the turtle. A lake of lava with black stone in it; from the gate you see every place and choose your
// road. Only the ground is here (where you stand, what moves, what the lava does); the picture is echo/demon/ and is fetched when you walk up to the gate.
//   demonCastle(K, { top, C })  -> C.demon, called by places/castle.js before the course is closed
//   who lives there: echo/rules/keep_places.js, the same numbers
//   way, side       every step for the walker of tests/sky/demon.test.mjs;  parts: what the picture has to draw
//   rings           a ring of embers throws you in a bow to `to`; open: the boss that has to be beaten first (0: always)
//   fall(p, emit)   called from C.fall after every step: the lava throws you back to the last firm slab. Only what is in p counts, so the service sees the same
// u: metres away from the island (west), v: to the south. In the keep an angle: 0 = south, 90 = east, 180 = north.
import { Math } from '../combat/rt_exact.js';
import { YARDS, COURTS } from '../echo/rules/keep_places.js';
const TAU = Math.PI * 2, { sin, cos, hypot, min, max, floor, PI } = Math, rad = a => a * PI / 180, smooth = k => k * k * (3 - 2 * k);
export const LAVA = -7, EDGE = -57, X0 = -58, Z0 = -8, at = (u, v) => ({ x: X0 - u, z: Z0 + v });
const [COURT, CINDER, GALLERY, THRONE] = COURTS, RIM = .4;
export const LAKE = { ...at(92, 2), hx: 90, hz: 72 }, KEEP = { x: THRONE.x, z: THRONE.z, r: 14, out: 15.2, floor: -1, roof: THRONE.y, sill: GALLERY.y };
export const TEXTS = {
  'area.demon': ['The demon castle', '魔王城'], 'dc.gate': ['The iron gate', '铁门'], 'dc.lava': ['The lava throws you back', '熔岩把你抛了回来'],
  'dc.short': ['A ring of embers at the gate now brings you here', '门口亮起火环，可以直接回到这里'], 'dc.ring': ['Stand in the ring', '站进火环'],
};

export function demonCastle(K, { C, top }) {
  const parts = [], way = [], side = [], rings = [], D = C.demon = { parts, way, side, rings, LAKE, KEEP, COURTS, YARDS, LAVA };
  const none = { look: 'none', demon: 1 }, wave = (t, sec, ph = 0) => sin((t / sec + ph) * TAU);
  // what: how the picture draws it. firm: the lava brings you back to it
  const box = (what, u, v, y, hu, hv, o = {}) => { const q = at(u, v), s = K.box(q.x, y, q.z, hu, hv, { ...none, h: 1.6, ...o }); s.firm = !s.move && !s.conv; parts.push({ what, s }); return s; };
  const disc = (what, u, v, y, r, o = {}) => { const q = at(u, v), s = K.cyl(q.x, y, q.z, r, { ...none, h: 1.4, ...o }); s.firm = !s.move; parts.push({ what, s }); return s; };
  const go = (s, part, o = {}) => { way.push({ s, part, ...o }); return s; };
  const yard = (id, part, o) => { const q = YARDS.find(y => y.id === id); return go(box('yard', X0 - q.x, q.z - Z0, q.y, q.half, q.half, { h: 2 }), part, o); }, court = (q, part) => go(box('court', X0 - q.x, q.z - Z0, q.y, q.half + RIM, q.half + RIM, { h: 2.4 }), part);

  // ---- 1  the gate and the causeway: broad slabs, one easy jump each
  const y0 = 2.7, pier = box('pier', -3.25, 0, y0, 11.75, 5, { h: 4 }); D.pier = pier; D.gate = { x: at(5.4, 0).x, y: y0, z: Z0 }; // from the hill, over the rim of the shell, between two plates
  for (const v of [-1, 1]) K.box(D.gate.x, y0 + 11, Z0 + v * 4, 1.5, 1.5, { ...none, h: 11, wall: true }); // the towers of the gate
  box('step', -15.5, 0, y0 - .36, .6, 3.4, { h: 2 }); D.foot = { x: at(-19, 0).x, z: Z0 };
  go(pier, '1 causeway', { stroll: true, aim: [at(0, 0).x, Z0] });
  go(box('slab', 13.2, 0, .8, 2.6, 3.4), '1 causeway'); yard('dc1', '1 causeway'); yard('dc2', '1 causeway');
  // ---- 2  the lava court: the first of the four
  court(COURT, '2 court');
  // ---- 3  a walk without rails, stones that sink slowly, a log that rolls and a belt that carries you
  const spot = (u, v) => [at(u, v).x, at(u, v).z], w1 = box('walk', 71.5, -5, -3, 5.1, 1.3), w2 = box('walk', 75.3, -9.1, -3, 1.3, 5.2), w3 = box('walk', 79.3, -13, -3, 5, 1.3);
  go(w1, '3 crossing', { stroll: true, aim: spot(63, -5) }); go(w1, '3 crossing', { stroll: true, aim: spot(75.3, -5) }); go(w2, '3 crossing', { stroll: true, aim: spot(75.3, -13) }); yard('dc3', '3 crossing', { stroll: true, aim: spot(88.3, -13) });
  for (let i = 0; i < 3; i++) go(disc('sink', 88.3, -20.8 - 5.6 * i, -2.8, 1.75, { move: (t, o) => { o.y -= .55 * (1 - wave(t, 10, i * .3)); } }), '3 crossing');
  yard('dc4', '3 crossing'); go(box('log', 99.9, -40.85, -2.7, 4.6, .8, { h: 1.6, conv: [0, .7] }), '3 crossing'); go(box('belt', 110.4, -40.85, -2.5, 4, 1.8, { h: .8, conv: [-1.8, 0] }), '3 crossing');
  // ---- 4  the cinder halls: the second
  court(CINDER, '4 cinder halls');
  // ---- 5  two stones that glide between their sides, a round grate, and the door of the keep
  const ku = X0 - KEEP.x, kv = KEEP.z - Z0; go(disc('glide', ku, kv - 37.6, -1.8, 1.95, { move: (t, o) => { o.z += 2.2 * wave(t, 10); } }), '5 to the keep'); go(disc('grate', ku, kv - 28.8, -1.6, 3, { h: .5 }), '5 to the keep');
  go(disc('glide', ku, kv - 22, -1.4, 1.95, { move: (t, o) => { o.z += 1.4 * wave(t, 10, .5); } }), '5 to the keep');
  const sill = box('slab', ku, kv - 15.4, KEEP.floor, 2.6, 2, { h: 2 }), hall = disc('hall', ku, kv, KEEP.floor, KEEP.r + .4, { h: 3 }); go([sill, hall], '5 to the keep');
  // ---- 6  inside: ledges along the wall, a rope across or the long way round, warm air that lifts you, and out by a door high up
  const ring = (a, r) => ({ u: X0 - KEEP.x - r * sin(rad(a)), v: KEEP.z + r * cos(rad(a)) - Z0 }), ledge = (a, y, r = 1.75, R = 11.6, o = {}) => { const q = ring(a, R), s = disc('ledge', q.u, q.v, y, r, { h: .7, ...o }); s.turn = rad(a); return s; };
  const N = 24, step = TAU / N; D.walls = []; for (let i = 0; i < N; i++) { const a = i * step, R = KEEP.r + .6, x = KEEP.x + R * sin(a), z = KEEP.z + R * cos(a), wall = (yTop, h) => D.walls.push(K.box(x, yTop, z, 2.02, .6, { ...none, h, yaw: a, turns: true, wall: true }));
    if (i === 12) wall(28.7, 28.7 - 4.2); else if (i === 0) { wall(KEEP.sill, KEEP.sill + 3); wall(28.7, 2.6); } else wall(28.7, 32); }
  [150, 121, 92, 63, 34].forEach((a, i) => go(ledge(a, .3 + 1.3 * i), '6 keep, below', i ? {} : { off: true })); const A = go(ledge(0, 6.8, 2.6, 11.2), '6 keep, below');
  [-34, -63, -92, -121, -150].forEach((a, i) => go(ledge(a, 7.2 + .32 * i, 1.8, 11.4, { move: (t, o) => { o.y += .35 * wave(t, 8, i * .3); const k = .5 * wave(t, 12, i * .37); o.x += k * cos(rad(a)); o.z -= k * sin(rad(a)); } }), '6 keep, round')); const B = go(ledge(180, 8.9, 2.6, 11.2), '6 keep, round');
  const V = K.vine(KEEP.x, 21, KEEP.z, 12.4, { amp: .5, w: TAU / 6, look: 'rope' }); V.grab = 1.9; V.wide = 1.9; V.face = { x: B.x, z: B.z }; D.rope = V; side.push({ name: 'over the rope', from: [A.x, A.y, A.z], way: [{ s: V, vine: true }, { s: B }] });
  const l = ring(218, 8.2), L = at(l.u, l.v); D.lift = K.lift(L.x, L.z, 1.5, 4, 20.7, { v: 9, look: 'none', hover: true }); go(D.lift, '6 keep, up', { lift: true }); go(ledge(250, 20, 2.4, 11.2), '6 keep, up', { deep: 14 });
  go(ledge(284, 20.8, 1.8), '6 keep, up'); go(ledge(317, 21.4, 1.8), '6 keep, up'); const out = ledge(0, KEEP.sill, 2.9, 11.4); go(out, '6 keep, up');
  // ---- 7  over a bridge to the gallery that hangs on chains: the third
  go(box('walk', ku, kv + 17.4, KEEP.sill, 1.5, 3.6, { h: .8 }), '7 gallery', { stroll: true, aim: [KEEP.x, KEEP.z + 19] }); court(GALLERY, '7 gallery');
  // ---- 8  a broken stair up the outside, on the side of the gate, to the throne on the roof
  [[16.4, 23.6], [20.4, 19.2], [21.8, 13.4], [22, 7.4], [21.8, 1.5], [17.2, -2.2]].forEach(([x, z], i) => go(disc('stair', ku - x, kv + z, 23.3 + 1.28 * i, 1.8, { h: 1.2 }), '8 stair'));
  Object.assign(K.cyl(KEEP.x, KEEP.roof + .2, KEEP.z, KEEP.out + 1.2, { ...none, h: 2.2 }), { gone: true, lens: true }); // only for the lens: the rim of the roof as it is drawn. With you on the gallery, close to the keep, the lens looked over the wall (28.7) right into this rim, and you saw neither yourself nor Vhorrak
  court(THRONE, '8 stair'); D.throne = { x: THRONE.x - 13.6, y: THRONE.y, z: THRONE.z }; box('throne', ku + 14, kv, THRONE.y, 1.8, 2.4, { h: 1.2 });
  // ---- aside, harder: small grates, and a floor of tiles that change place, to an island with a chest
  const s1 = [[54, 16.2, -2.9], [57.6, 20.3, -2.7], [62.4, 22.9, -2.6]].map(([u, v, y], i) => ({ s: disc('grate', u, v, y, 1.35, { h: .4, ...(i === 2 ? { move: (t, o) => { o.x += .9 * wave(t, 8); } } : {}) }) }));
  const quarter = t => { const n = floor(t / 4), k = t - n * 4; return (n + smooth(min(1, max(0, (k - 2.6) / 1.4)))) * PI / 2; }; // still for 2.6 s, then a quarter turn
  for (let i = 0; i < 3; i++) s1.push({ s: [0, 1].map(j => box('tile', 69.5 + 6.9 * i, 23.3, -2.6, 1.4, 1.4, { h: .7, move: (t, o) => { const a = quarter(t) + j * PI + (i % 2 ? PI : 0); o.x += 1.9 * cos(a); o.z += 1.9 * sin(a); } })) });
  const isle = yard('dc6', 'aside'); way.pop(); s1.push({ s: isle }); side.push({ name: 'the floor of tiles', from: [COURT.x, COURT.y, COURT.z + 10], way: s1 }); D.chest = { id: 'dc_f1', area: 'castle', kind: 'chest', x: isle.x - 3.8, y: isle.y, z: isle.z + 3.8, yaw: 2.4 }; C.finds.push(D.chest);

  // ---- the rings of embers, at the edge of each court, out of the way of a fight
  const throwRing = (x, y, z, to, open) => rings.push({ id: rings.length, x, y, z, to, open }), gate = { x: pier.x + 6, y: pier.y, z: pier.z };
  COURTS.forEach((q, i) => { if (i < 3) throwRing(pier.x + 9.8 - 2.7 * i, pier.y, pier.z + 3.7, { x: q.x + (i < 2 ? 9 : 0), y: q.y, z: q.z - (i < 2 ? 0 : 9) }, i + 1); throwRing(q.x + 10.8, q.y, q.z + 10.8, gate, i + 1); });
  throwRing(isle.x - 3.8, isle.y, isle.z - 3.8, { x: COURT.x, y: COURT.y, z: COURT.z + 9 }, 0);

  // ---- the lava. It never ends anything: you fly in a bow back to where you stood firmly
  const inset = (s, x, z) => { if (s.kind === 'cyl') { const dx = x - s.x, dz = z - s.z, l = hypot(dx, dz), k = l ? min(1, max(0, s.r - 1.3) / l) : 0; return { x: s.x + dx * k, y: s.y, z: s.z + dz * k }; } const hx = max(0, s.hx - 1.2), hz = max(0, s.hz - 1.2); return { x: max(s.x - hx, min(s.x + hx, x)), y: s.y, z: max(s.z - hz, min(s.z + hz, z)) }; };
  D.throwTo = (p, to, sec = 1.25, high = 5) => { p.breeze = { bow: true, x: to.x, z: to.z, y: to.y, x0: p.x, y0: p.y, z0: p.z, t: 0, T: sec, high }; p.vine = p.lift = null; };
  D.arc = (a, b, l) => { const k = (D.gate.x - a.x) / (b.x - a.x || 1), h = 7 + l / 12; return k > 0 && k < 1 ? min(36, max(h, (D.gate.y + 13 - a.y - (b.y - a.y) * k) / (4 * k * (1 - k)))) : h; }; // so high that you fly over the gate, not through it
  D.fall = (p, emit) => {
    const q = p.breeze; if (q?.bow) {
      q.t += 1 / 60; const k = min(1, q.t / q.T), was = p.y; p.x = q.x0 + (q.x - q.x0) * k; p.z = q.z0 + (q.z - q.z0) * k; p.y = q.y0 + (q.y + .25 - q.y0) * k + 4 * q.high * k * (1 - k); p.vx = p.vz = 0; p.vy = max(-9, min(9, (p.y - was) * 60)); p.ground = null; p.glide = false; p.dive = p.slide = p.stun = p.dead = 0; p.vine = null; p.jumps = 2;
      if (k >= 1) { p.breeze = null; p.vy = -2; } return true;
    }
    if (p.x > EDGE + 8) { if (p.ground) p.firm = null; return false; }
    if (p.ground?.demon) { if (p.ground.firm) p.firm = { ...inset(p.ground, p.x, p.z) }; return true; }
    if (!p.firm) return false;
    if (p.y < LAVA) { D.throwTo(p, p.firm, 1.25, max(4.5, p.firm.y - p.y + 1)); p.breeze.lava = true; emit('lava', p); }
    return true;
  };
  return D;
}
