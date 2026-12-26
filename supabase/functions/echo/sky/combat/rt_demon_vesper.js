// THE HUNDRED WICKS: Pale Vesper. What a row means: the top of rt_demon_boss.js and of rt_demon_court.js. Played again by the service: see
// rt_demons.js. Lesson: read her pauses, and find the real one.
//   vigil    she lifts the lantern and the dark closes in: only the circles of light stay safe. First act three that lie still, second two that walk,
//            third three that go out one after the other, the next one always beside the last
//   gone     she sinks away; a glow in the floor shows where she comes up, .9 s before
//   three    three shapes round you. Two are smoke and only burst; she has the lights in her antlers, comes last and then stands open
//   thorns   roots in a ring round you, one slice of six stays free     spiral   two arms of balls that turn: walk along between them
//   raise4   four small ones; four blows of the stick break it off, then she stands open
// F.horde.lights = [{ x, y, z, range, k: how much of it is left, still }], F.horde.ghosts = [{ x, y, z, yaw, k: 0 to 1 of its rush, on }]
import { Math } from './rt_exact.js';
import { DT, clamp, cone, disc, dist, emit, lane, spot, trace, turn, yawTo } from './rt_space.js';
import { hurt } from './rt_hits.js';
import { N, circle, fly, harm, lands, later, mark, wipe } from './rt_demons.js';

export const VIGIL = { tell: 3.5, light: 2.2, walk: 2, out: .9, apart: 3.6, stay: 1.4 }, FOG = { range: 2, speed: 1.2, wait: 1.2, share: .05 }, GONE = { down: .3, up: .16, deep: 6 }, THREE = { far: 5.5, sign: .95, apart: 1.1, range: 8, wide: 1.8 }, SPIRAL = { time: 4, every: .36, spin: .9, speed: 5, range: 11 };
const inside = (F, less) => (F.horde.edge?.half ?? F.horde.half) - less, low = F => F.horde.at.y || 0, middle = F => ({ x: F.horde.at.x, y: low(F), z: F.horde.at.z });
// Where you are, on the floor of the court: in a jump, in a fall or down beside the court you are at another height, and whoever comes up at that height hangs in the air or stands in the floor for ever.
export function under(F, less = 1.4) { const m = F.horde.at, w = inside(F, less), p = F.player, x = clamp(p.x, m.x - w, m.x + w), z = clamp(p.z, m.z - w, m.z + w), y = F.floor(x, z, low(F)); return { x, y: Number.isFinite(y) ? y : low(F), z }; }
const held = (F, p, less) => { const m = F.horde.at, w = inside(F, less); return Math.abs(p.x - m.x) <= w && Math.abs(p.z - m.z) <= w; };
// The first of twelve ways round `from`, beginning at yaw, on which you can really walk so far.
function beside(F, from, yaw, far, less, ok) {
  let best = { x: from.x, y: from.y, z: from.z }, most = -1;
  for (let i = 0; i < 12; i++) { const a = turn(yaw + (i & 1 ? -1 : 1) * ((i + 1) >> 1) * .5236), p = trace(F, from, a, far), d = dist(from, p); if (!held(F, p, less) || ok && !ok(p)) continue; if (d > far - .05) return p; if (d > most) { most = d; best = p; } }
  return best;
}

// ------------------------------------------------------------------ the lantern vigil
function vigil(F, e, q) {
  const phase = e.reign.phase, n = phase === 1 ? 2 : 3, p = under(F, VIGIL.light + .4), l = [], a = F.rand() * 6.2832, less = VIGIL.light + .4;
  for (let i = 0; i < n; i++) {
    const far = phase === 2 ? (i ? VIGIL.apart : 2.5) : 3 + 2 * F.rand(), from = phase === 2 && i ? l[i - 1] : p;
    const c = beside(F, from, turn(phase === 2 ? a + i * .9 : a + i * 6.2832 / n), far, less, o => l.every(b => dist(b, o) > (phase === 2 ? 3 : 2.6)));
    l.push({ x: c.x, y: c.y, z: c.z, range: VIGIL.light, k: 1, yaw: turn(a + i * 2.4 + 1.6), still: phase !== 1, ends: phase === 2 ? q.duration - (n - 1 - i) * VIGIL.out : 99 });
  }
  F.horde.lights = l; const s = mark(F, e, disc(middle(F), F.horde.half * 1.5), q, q.duration, { damage: q.damage, locked: true, low: false, dark: true, far: F.horde.half * 1.5 }); q.marks.push(s); let t = 0;
  later(e, { lights: true, tick() {
    t += DT; const p = F.player;
    for (const c of l) {
      c.k = clamp((c.ends - t) / .5, 0, 1); if (t >= q.duration || c.still) continue;
      const n = trace(F, c, c.yaw, VIGIL.walk * DT); if (dist(n, c) < VIGIL.walk * DT * .5 || !held(F, n, less)) c.yaw = turn(yawTo(c, middle(F)) + .5); else { c.x = n.x; c.y = n.y; c.z = n.z; }
    }
    s.range = l.some(c => t < c.ends + .05 && dist(c, p) <= c.range) ? 0 : s.far; // in the light nothing reaches you
    if (t < q.duration + .35) return false; F.horde.lights = null; return true;
  } });
}
function dark(F, e, q) { emit(F, 'dark', middle(F), { from: e }); }

// ------------------------------------------------------------------ away, and up again beside you
function sink(F, e, q) {
  const S = e.reign, t = q.t, left = q.duration - t; if (t >= GONE.down && !q.moved) { q.moved = true; if (q.id === 'gone3') shapes(F, e); else { const c = beside(F, under(F), F.rand() * 6.2832, 4, 1.4); e.x = c.x; e.y = c.y; e.z = c.z; } }
  e.lift = t < GONE.down ? -GONE.deep * (t / GONE.down) * (t / GONE.down) : left < GONE.up ? -GONE.deep * clamp(left / GONE.up, 0, 1) : -GONE.deep; S.under = t > GONE.down * .5 && left > GONE.up; e.yaw = q.yaw = yawTo(e, F.player);
}
function up(F, e) { e.lift = 0; e.reign.under = false; emit(F, 'rise', e, { from: e }); }
function shapes(F, e) { // of eight ways to lay the triangle round you the one with the most room
  const p = under(F, .8), a = F.rand() * 6.2832; let best = null, most = -1;
  for (let k = 0; k < 8; k++) { const l = [0, 1, 2].map(i => trace(F, p, turn(a + k * .2618 + i * 2.0944), THREE.far)), room = l.every(c => held(F, c, .8)) ? Math.min(...l.map(c => dist(p, c))) : 0; if (room > most) { most = room; best = l; } }
  const i = Math.floor(F.rand() * 3), me = best[i], l = best.filter((c, k) => k !== i).map(c => ({ x: c.x, y: c.y, z: c.z, yaw: yawTo(c, p), k: 0, on: true })); e.x = me.x; e.y = me.y; e.z = me.z; F.horde.ghosts = l;
  later(e, { ghosts: true, tick() { for (const g of l) if (g.on && !(g.sign > 0)) g.yaw = yawTo(g, F.player); if (l.some(g => g.on)) return false; F.horde.ghosts = null; return true; } });
}
function rushes(F, e) { // the two of smoke, one after the other
  (F.horde.ghosts || []).forEach((g, i) => { let t = -i * THREE.apart, s = null;
    later(e, { get mark() { return s; }, tick() {
      t += DT; if (t < 0) return false; const at = THREE.sign;
      if (!s) { s = mark(F, e, lane(g, g.yaw, THREE.range, THREE.wide), { move: 'charge', element: 'shadow' }, at, { damage: harm(F, e, .12), ghost: true, one: 'ghosts' }); g.sign = 1; }
      s.t = t; s.progress = Math.min(1, t / at); if (t < at * .55) { g.yaw = yawTo(g, F.player); s.yaw = g.yaw; s.range = dist(g, trace(F, g, g.yaw, THREE.range)); } else s.locked = true;
      if (t < at) return false; if (!s.started) { g.from = { x: g.x, z: g.z }; lands(F, e, s); }
      g.k = Math.min(1, (t - at) / .28); g.x = g.from.x + Math.sin(g.yaw) * s.range * g.k; g.z = g.from.z + Math.cos(g.yaw) * s.range * g.k; if (g.k < 1) return false; g.on = false; return true;
    } }); });
}

// ------------------------------------------------------------------ balls, roots, helpers, fog
const fan = angles => ({ move: 'bolt', element: 'shadow', tell: .8, share: .08, rest: .8, range: 13,
  start(F, e, q) { for (const a of angles) q.marks.push(mark(F, e, lane(e, turn(q.yaw + a), 13, 1.15), q, q.duration, { damage: q.damage, locked: true, one: 'balls' })); },
  during(F, e, q) { for (const s of q.marks) { s.t = q.t; s.progress = Math.min(1, q.t / q.duration); } },
  land(F, e, q) { for (const s of q.marks) wipe(F, s); q.marks.length = 0; for (const a of angles) fly(F, e, turn(q.yaw + a), .08, 13, 7); F.blow = { e, t: F.t }; emit(F, 'shot', e, { from: e, element: 'shadow' }); } });
function roots(F, e) { let n = 0, t = .5; later(e, { tick() { t += DT; if (t < .5) return false; t = 0; circle(F, e, under(F, 0), { share: .1, range: 1.6, wait: 1, element: 'poison', one: 'roots' }); return ++n >= 3; } }); }
function thorns(F, e, q) { const p = under(F, 0), free = turn(yawTo(p, middle(F)) + (F.rand() - .5) * 2); q.free = free; for (let i = 1; i < 6; i++) q.marks.push(mark(F, e, cone(p, turn(free + i * 1.0472), 4.4, 1.0472), q, q.duration, { damage: q.damage, locked: true, low: true, one: 'thorns' })); }
const grow = (F, e, q) => { for (const s of q.marks) { s.t = q.t; s.progress = Math.min(1, q.t / q.duration); } }, doom = (F, e, q) => { for (const s of q.marks) if (lands(F, e, s)) break; };
function wake(F, e, q) { const m = middle(F), a = F.rand() * 6.2832, l = []; for (let i = 0; i < 4; i++) { const p = spot(m, turn(a + i * 1.5708), 5); if (Number.isFinite(F.floor(p.x, p.z, m.y))) l.push({ x: p.x, z: p.z }); } if (l.length) F.horde.call('wickimp', l, e); }
function spin(F, e, q, dt) {
  if (q.held === undefined) { q.held = 0; q.next = 0; q.way = F.rand() < .5 ? 1 : -1; q.arm = turn(yawTo(e, F.player) + 1.5708); }
  q.held += dt; q.next -= dt; q.arm = turn(q.arm + q.way * SPIRAL.spin * dt); F.blow = { e, t: F.t };
  if (q.next <= 0 && q.held < SPIRAL.time) { q.next += SPIRAL.every; for (const k of [0, 3.14159]) fly(F, e, turn(q.arm + k), .07, SPIRAL.range, SPIRAL.speed); emit(F, 'shot', e, { from: e, element: 'shadow' }); }
  return q.held >= SPIRAL.time;
}
// Green fog that roams. While the lantern hangs it does nobody any harm: then there is enough to look at.
export function fog(F, e, phase) {
  for (let i = 0; i < phase + 2; i++) {
    const m = middle(F), a = F.rand() * 6.2832, c = spot(m, a, inside(F, 3) * .8), s = { source: e, element: 'poison', move: 'pool', damage: harm(F, e, FOG.share), projectile: false, low: true, sea: true, fog: true, ...disc(c, FOG.range), t: 0, wait: FOG.wait, time: 999, lit: false }; let yaw = turn(a + 2.2);
    (F.horde.pools ||= []).push(s);
    later(e, { pool: s, tick() {
      s.t += DT; const n = trace(F, s, yaw, FOG.speed * DT); if (dist(n, s) < FOG.speed * DT * .5 || !held(F, n, 1.2)) yaw = turn(yawTo(s, m) + F.rand() - .5); else { s.x = n.x; s.y = n.y; s.z = n.z; }
      s.lit = s.t >= s.wait && !e.blow?.signature; if (s.lit && !(F.hero.protection > 0)) hurt(F, s); return false;
    } });
  }
}

const dusk = { move: 'dark', element: 'shadow', tell: VIGIL.tell, share: .35, rest: 2.4, range: 0, signature: true, start: vigil, land: (F, e, q) => { doom(F, e, q); dark(F, e, q); }, during: (F, e, q) => { const s = q.marks[0]; s.t = q.t; s.progress = Math.min(1, q.t / q.duration); } };
const gone = { move: 'raise', element: 'shadow', tell: 1.2, share: 0, rest: .4, range: 0, during: sink, land: up };
const lunge = { move: 'charge', element: 'physical', tell: 1, share: .14, rest: 1.6, range: 7, wide: 2, lock: .6, speed: 18, run: true, fly: true, shape: (F, e, q) => lane(e, q.yaw, dist(e, trace(F, e, q.yaw, q.range)), q.wide) };
export const PRIEST = {
  balls: fan([0, -.36, .36]), balls1: { ...fan([0, -.3, .3, -.6, .6]) }, balls2: { ...fan([-.15, .15, -.45, .45]), tell: 1.2 },
  vigil: dusk, clawp: { move: 'tail', element: 'physical', tell: .75, share: .14, rest: .9, range: 3, lock: .6, step: 4, shape: (F, e, q) => cone(e, q.yaw, 3, 2.2) },
  gone, lunge, lunge1: { ...lunge, rest: 0 }, lunge2: { ...lunge, rest: 1.8 }, roots: { move: 'raise', element: 'poison', tell: 1, share: 0, rest: 2, range: 0, count: 3, start: roots },
  raise4: { move: 'raise', element: 'poison', tell: 1.6, share: 0, rest: 1.4, range: 0, start: (F, e, q) => { q.hp = e.hp; }, during: (F, e, q) => { if (q.hp - e.hp >= 4 * N * F.stats.attack) q.broke = 2; }, land: wake },
  gone3: { ...gone, rest: 0 }, three: { move: 'raise', element: 'shadow', tell: THREE.apart * 2, share: 0, rest: 0, range: 0, start: rushes }, lunge3: { ...lunge, tell: 1.1, share: .12, rest: 2 },
  thorns: { move: 'slam', element: 'poison', tell: 1.3, share: .16, rest: 1, range: 4.4, start: thorns, during: grow, land: doom }, spiral: { move: 'raise', element: 'shadow', tell: 1, share: 0, rest: 1.6, range: 0, calm: true, act: spin },
};
export const VESPER = { vesper: { speed: 2.2, near: 6.5, far: 'lunge', call: 'wickimp', begin: fog, phases: [
  { until: .7, row: [['balls'], ['vigil'], ['clawp'], [['gone', 'lunge'], ['roots'], '?']] },
  { until: .35, arena: 'edge', less: 3, share: .06, element: 'poison', row: [['raise4'], ['vigil'], ['balls1', 'balls2'], ['gone', 'lunge1', 'gone', 'lunge2']] },
  { until: 0, arena: 'dark', less: 3, share: .06, element: 'poison', row: [['gone3', 'three', 'lunge3'], ['vigil'], ['thorns'], ['spiral']] },
] } };
