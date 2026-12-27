// THE HUNDRED WICKS: the blows of Ozmarel and Vhorrak. What a row means: the top of rt_demon_boss.js. Played again by the service: see rt_demons.js.
//   count   so many of his candles this one blow puts out (the picture burns e.reign.left of them)
//   start(F, e, q)   at the first moment of the sign     during(F, e, q, dt)   every step of it
//   act(F, e, q, dt)   after it landed, every step until it says true     wake(F, e, q)   every step of a run     fly   a wall only ends the run
import { Math } from './rt_exact.js';
import { DT, clamp, cone, disc, dist, emit, lane, spot, trace, turn, yawTo } from './rt_space.js';
import { hurt } from './rt_hits.js';
import { go } from './rt_walk.js';
import { circle, harm, lands, later, mark, pool, ring, wipe } from './rt_demons.js';

export const SLICE = Math.PI / 4, CROSS = { wide: 1, from: 3, to: 5, spin: .4, time: 4, again: 1.2 }, BREATH = { wide: 3.5, far: 14, turn: 2.0944, time: 2.5, pull: 2 };
export const middle = F => ({ x: F.horde.at.x, y: F.floor(F.horde.at.x, F.horde.at.z, F.player.y) || F.player.y, z: F.horde.at.z });
const round = range => (F, e) => disc(e, range), before = (range, angle) => (F, e, q) => cone(e, q.yaw, range, angle), ahead = (range, width) => (F, e, q) => lane(e, q.yaw, range, width);
const own = (F, e) => (F.horde.pools || []).filter(p => p.source === e && !p.sea).length;
const slap = { move: 'tail', element: 'physical', tell: 1, share: .13, rest: .8, range: 4, lock: .6, step: 1.8, shape: before(4, 2) };

// ------------------------------------------------------------------ Ozmarel: count. The Verdict: eight slices from the middle, the guilty ones fill red.
// four guilty, every other one · five guilty, never three in a row, and then the other way round
const DOOM = [[0, 2, 4, 6], [1, 2, 4, 5, 7]];
function judge(F, e, q) {
  const S = e.reign, m = middle(F), far = F.horde.half * 1.5; let l;
  if (q.id === 'verdict3' || q.id === 'verdict4' || q.id === 'verdict5') { S.free = q.id === 'verdict3' ? Math.floor(F.rand() * 4) : (S.free + (F.rand() < .5 ? 1 : 3)) % 4; l = [0, 1, 2, 3, 4, 5, 6, 7].filter(i => i % 4 !== S.free); } // two free, opposite; the next one lies beside it
  else if (q.id === 'verdict2') l = [0, 1, 2, 3, 4, 5, 6, 7].filter(i => !S.guilty.includes(i)); else { const k = Math.floor(F.rand() * 8); l = DOOM[Math.min(1, S.phase)].map(i => (i + k) % 8); }
  S.guilty = l; for (const i of l) q.marks.push(mark(F, e, cone(m, turn(i * SLICE), far, SLICE), q, q.duration, { damage: q.damage, locked: true, low: true, slices: l, free: false }));
}
function toMiddle(F, e, q, dt) { const m = middle(F), d = dist(e, m), left = q.duration * .4 - q.t; for (const s of q.marks) { s.t = q.t; s.progress = Math.min(1, q.t / q.duration); } if (d > .1 && left > 0) go(F, e, yawTo(e, m), Math.min(9, d / left)); }
function doom(F, e, q) { for (const s of q.marks) if (lands(F, e, s)) break; }
// Wax falls where you are, three times: keep walking. It stays lying, hot.
function rain(F, e, q) {
  let n = 0, t = .5; later(e, { tick() { t += DT; if (t < .5) return false; t = 0; const low = F.floor(F.player.x, F.player.z, F.player.y), p = { x: F.player.x, y: Number.isFinite(low) ? low : F.player.y, z: F.player.z }; /* on the floor, also under a jump */ circle(F, e, p, { share: .1, range: 1.8, wait: 1, element: 'fire' }); if (own(F, e) < 5) pool(F, e, p, { share: .03, range: 1.8, time: 6, wait: 1.3 }); return ++n >= 3; } });
}
// Four walls of wax from him to the edge, turning; between three and five metres from him there is a way through.
function cross(F, e, q) {
  const far = F.horde.half * 1.5, way = F.rand() < .5 ? 1 : -1, wait = q.duration, at = { x: e.x, y: e.y, z: e.z }; let yaw = yawTo(e, F.player) + Math.PI / 4, hot = 0;
  const l = []; for (let i = 0; i < 8; i++) l.push(mark(F, e, lane(at, yaw, 1, CROSS.wide), q, wait, { damage: harm(F, e, .12), locked: true, low: true, free: true, own: true, cross: true }));
  const set = () => l.forEach((s, i) => { const a = turn(yaw + (i >> 1) * Math.PI / 2), out = i & 1, p = spot(at, a, out ? CROSS.to : .4); s.x = p.x; s.z = p.z; s.yaw = a; s.range = out ? far - CROSS.to : CROSS.from - .4; }); set();
  const o = later(e, { mark: null, tick() {
    const t = l[0].t + DT; for (const s of l) { s.t = t; s.progress = Math.min(1, t / wait); s.started = t >= wait; s.turned = yaw; } if (t < wait) return false;
    yaw = turn(yaw + way * CROSS.spin * DT); set(); hot -= DT; F.blow = { e, t: F.t }; if (hot <= 0 && l.some(s => hurt(F, s))) hot = CROSS.again;
    if (t < wait + CROSS.time) return false; for (const s of l) wipe(F, s); return true;
  } }); o.marks = l;
}
// The edge of the hall is no longer to be trusted: from `edge` metres on it burns, for the rest of the fight.
export function edge(F, e, less, share, element = 'fire') {
  const h = F.horde, m = h.at; h.edge = { half: h.half - less, on: false, element }; let t = 0; const s = { source: e, element, move: 'pool', damage: harm(F, e, share), low: true, sea: true, projectile: false, kind: 'disc', x: 0, y: 0, z: 0, range: .6, inner: 0 };
  later(e, { edge: true, tick() { t += DT; if (t < 1.6) return false; h.edge.on = true; const p = F.player; if (Math.max(Math.abs(p.x - m.x), Math.abs(p.z - m.z)) > h.edge.half && !(F.hero.protection > 0)) { s.x = p.x; s.y = p.y; s.z = p.z; hurt(F, s); } return false; } });
}

// ------------------------------------------------------------------ Vhorrak: heat. The Kiln Breath: it draws you in, then it burns from one side to the other.
export function pull(F, e, q, dt) { const p = F.player, s = q.marks[0], d = dist(e, p); if (d > 2.4) move(F, yawTo(p, e), BREATH.pull * dt); if (s) s.side = q.side; }
function move(F, yaw, d) { const p = F.player, n = trace(F, p, yaw, d); p.x = n.x; p.y = n.y; p.z = n.z; }
export function inhale(F, e, q) { q.side = F.rand() < .5 ? 1 : -1; if (F.horde.pools) for (const o of [...e.after || []]) if (o.pool && !o.pool.sea) o.pool.time = Math.min(o.pool.time, o.pool.t); } // his fire on the floor is drawn in as well
function burn(F, e, q, dt) {
  if (!q.beam) { q.held = 0; for (const s of q.marks) wipe(F, s); q.beam = mark(F, e, lane(e, q.yaw, BREATH.far, BREATH.wide), q, 0, { damage: q.damage, locked: true, started: true, progress: 1, beam: true, low: false }); q.marks = [q.beam]; emit(F, 'breath', e, { from: e, seconds: BREATH.time }); }
  q.held += dt; const s = q.beam, u = clamp(q.held / BREATH.time, 0, 1); s.yaw = e.yaw = turn(q.yaw + q.side * BREATH.turn * (u - .5)); s.t += dt; F.blow = { e, t: F.t };
  if (!s.tagged && hurt(F, s)) s.tagged = q.held; return u >= 1;
}
// From the air: three strips, one after the other, each where you are 1.1 seconds before.
function strips(F, e, q) {
  let n = 0, t = -(q.duration - 3.3) + 1.1; const wide = BREATH.wide;
  later(e, { tick() { t += DT; if (t < 1.1) return false; t = 0; const s = mark(F, e, lane(e, yawTo(e, F.player), 22, wide), { move: 'beam', element: 'fire' }, 1.1, { damage: harm(F, e, .25), locked: true });
    later(e, { mark: s, tick() { s.t += DT; s.progress = Math.min(1, s.t / 1.1); if (s.t + 1e-8 < 1.1) return false; lands(F, e, s); emit(F, 'breath', e, { from: e, seconds: .35, shape: { ...s } }); return true; } }); return ++n >= 3; } });
}
const wind = (F, e, q, dt) => { if (q.t > .35) move(F, yawTo(e, F.player), 4.6 * dt); };
function ember(F, e) { const q = e.blow; q.trod = (q.trod ?? 2) + DT * 15; if (q.trod < 2.4 || own(F, e) >= 8) return; q.trod = 0; pool(F, e, e, { share: .05, range: 1.4, time: 4, wait: .5 }); }
// Six coals round you, then six between them: in the middle nothing falls. Stand still.
function coals(F, e, q) { const p = { ...F.player }, a = F.rand() * 6; for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const c = spot(p, turn(a + i * Math.PI / 3 + k * Math.PI / 6), 2.9), y = F.floor(c.x, c.z, p.y); if (Number.isFinite(y)) circle(F, e, { ...c, y }, { share: .1, range: 1.5, wait: 1 + k * 1.1, element: 'fire' }); } }
function cracks(F, e, q) { for (const k of [-1, 0, 1]) q.marks.push(mark(F, e, lane(e, turn(q.yaw + k * .5), 12, 1.5), q, q.duration, { damage: q.damage, locked: true, low: true })); }

const rush = { move: 'charge', element: 'fire', tell: 1.1, share: .2, rest: 1.4, range: 13, wide: 3, lock: .6, speed: 15, run: true, wake: ember, shape: (F, e, q) => lane(e, q.yaw, dist(e, trace(F, e, q.yaw, q.range)), q.wide) }, dive = { ...rush, tell: 1.15, share: .18, rest: .5, range: 22, wide: 3, lock: .55, speed: 24, fly: true, wake: null };
export const COURT = {
  palml: slap, palmr: { ...slap, tell: 1 }, palm1: { ...slap, tell: .85 }, half: { ...slap, tell: 1, range: 4.4, step: 1.2, shape: before(4.4, 3.1416) },
  verdict: { move: 'judge', element: 'physical', tell: 4, share: .45, rest: 3, range: 0, signature: true, start: judge, during: toMiddle, land: doom }, verdict1: { move: 'judge', element: 'physical', tell: 4, share: .45, rest: 1, range: 0, signature: true, start: judge, during: toMiddle, land: doom }, verdict2: { move: 'judge', element: 'physical', tell: 1.6, share: .45, rest: 3, range: 0, signature: true, start: judge, during: toMiddle, land: doom },
  waxrain: { move: 'raise', element: 'fire', tell: 2, share: 0, rest: 1, range: 0, count: 3, start: rain }, grab: { move: 'beam', element: 'physical', tell: 1.2, share: .18, rest: 1.6, range: 7, lock: .6, shape: ahead(7, 1.7) }, grab1: { move: 'beam', element: 'physical', tell: 1.1, share: .18, rest: 1, range: 7, lock: .6, shape: ahead(7, 1.7) },
  stampring: { move: 'slam', element: 'physical', tell: 1.2, share: .18, rest: 1.3, range: 3.6, lock: .5, step: 1.2, shape: round(3.6), land: (F, e) => ring(F, e, e, { share: .1, range: 9.5, speed: 6.5, wide: .7, wait: .95, from: 3.6 }) },
  palms: { ...slap, tell: 1, share: .18, range: 4.6, shape: before(4.6, 2.7) }, stamp: { move: 'slam', element: 'physical', tell: 1, share: .18, rest: 1.6, range: 3.8, lock: .5, step: 1.6, shape: round(3.8) },
  waxcross: { move: 'raise', element: 'fire', tell: 1.5, share: 0, rest: 3.2, range: 0, start: cross },

  claw: { ...slap, tell: .85, range: 4.6, shape: before(4.6, 2.1) }, clawback: { ...slap, range: 4.6, shape: before(4.6, 2.1) }, tailsweep: { move: 'tail', element: 'physical', tell: 1, share: .18, rest: 1, range: 6, lock: 0, shape: before(6, 3.4907) },
  breath: { move: 'breath', element: 'fire', tell: 3.8, share: .4, rest: 3.2, range: BREATH.far, lock: .25, signature: true, start: inhale, during: pull, act: burn, shape: before(BREATH.far, BREATH.turn + .3) },
  hoof: { move: 'beam', element: 'fire', tell: 1.1, share: .15, rest: 1.1, range: 12, start: cracks, land: doom }, horns: rush,
  takeoff: { move: 'wind', element: 'storm', tell: 1.05, share: 0, rest: .4, range: 0, during: wind }, airbreath: { move: 'breath', element: 'fire', tell: 4.4, share: 0, rest: 3.2, range: 22, signature: true, start: strips },
  dive1: dive, dive2: { ...dive, tell: 1.2 }, dive3: { ...dive, tell: 1.2, rest: 2.4 }, coals: { move: 'raise', element: 'fire', tell: 2.1, share: 0, rest: 1, range: 0, count: 2, start: coals },
  landing: { move: 'slam', element: 'fire', tell: 1.3, share: .24, rest: 1.4, range: 4.5, lock: .5, step: 2, shape: round(4.5) },
};
export const JUDGES = {
  ozmarel: { speed: 2.6, near: 2.8, far: 'grab', call: 'wickimp', phases: [
    { until: .7, row: [['palm1', 'palmr', 'half'], ['verdict'], ['waxrain'], [['grab'], ['stampring'], '?']] },
    { until: .35, arena: 'edge', less: 2.5, share: .08, row: [['palm1', 'palmr', 'palms', 'stamp'], ['verdict1', 'verdict2'], ['waxcross'], ['grab1', 'grab']] },
    { until: 0, arena: 'last', less: 4, share: .08, quick: 1.25, row: [['palmq', 'palmr3', 'palml3', 'palms3', 'gavel'], ['verdict3', 'verdict4', 'verdict5'], ['sink'], ['waxcross']] },
  ] },
  vhorrak: { speed: 2.8, near: 3, far: 'horns', call: 'wickimp', phases: [
    { until: .7, row: [['claw', 'clawback'], ['breath'], ['tailsweep'], [['hoof'], ['horns'], '?']] },
    { until: .35, arena: 'edge', less: 2, share: .08, up: true, row: [['takeoff'], ['airbreath'], ['dive1', 'dive2', 'dive3'], ['coals'], ['landing']] },
    { until: 0, arena: 'last', stripes: true, quick: 1.2, row: [['claw3', 'clawback3', 'tail3'], ['breath3'], ['star'], ['horns1', 'horns2'], ['quake']] },
  ] },
};
