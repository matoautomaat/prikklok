// THE HUNDRED WICKS: the third act of the bosses, from 35% of their life on. One new move each, and a hall that has changed once more. What a
// row means: the top of rt_demon_boss.js and of rt_demon_court.js. Played again by the service: see rt_demons.js.
// Never more than two dangers at once: one blow, and what the floor does. The burning stripes hold still while a great blow goes on.
//
//   Old Knell   whirl     the bell on its chain, twice round him, three to seven metres: stand close to him, or far away
//   Ozmarel     sink      he melts into the floor, follows you under it, and comes up where the circle stood still
//               verdict3  the Verdict three times; the next free slice always lies beside the last one
//   Vhorrak     star      five arms of coals turn slowly round him: walk along in the gap. They turn while they are still pale
//               breath3   the Kiln Breath once all the way round: go behind it, close to him, and walk along
import { Math } from './rt_exact.js';
import { DT, clamp, cone, disc, dist, emit, lane, spot, trace, turn, yawTo } from './rt_space.js';
import { hurt } from './rt_hits.js';
import { go } from './rt_walk.js';
import { harm, later, mark, ring } from './rt_demons.js';
import { BREATH, COURT, inhale, middle, pull } from './rt_demon_court.js';

const TURN = Math.PI * 2;
export const WHIRL = { inner: 3, range: 7, at: 5, ball: 1.9, speed: 5.2, turns: 2 }, STAR = { arms: 5, from: 1.6, wide: 1.3, spin: .5, time: 6, again: 1 }, ROUND = 5, SINK = { deep: 6, down: .4, up: .16, speed: 11 };
const strikeRing = (F, e) => ({ ...disc(e, WHIRL.range), kind: 'ring', inner: WHIRL.inner });

// The whole ring is red; what hurts is the bell itself when it comes past. He walks after you while it goes round.
function whirl(F, e, q, dt) {
  const s = q.marks[0]; if (!q.bell) { q.bell = { source: e, element: 'physical', move: 'tail', damage: q.damage, low: false, projectile: false, started: true, ...disc(e, WHIRL.ball) }; q.held = 0; q.spun = 0; }
  q.held += dt; const a = Math.min(WHIRL.turns * TURN, q.held * WHIRL.speed), b = q.bell; if (dist(e, F.player) > 2) go(F, e, yawTo(e, F.player), 1.3);
  s.x = e.x; s.y = e.y; s.z = e.z; Object.assign(b, spot(e, turn(q.yaw + a), WHIRL.at)); q.angle = turn(q.yaw + a); F.blow = { e, t: F.t };
  if (a >= (q.spun + 1) * TURN) { q.spun++; b.tagged = 0; if (q.spun < WHIRL.turns) emit(F, 'bell', e, {}); }
  if (!b.tagged && hurt(F, b)) { b.tagged = q.held; emit(F, 'impact', F.player, { shape: { ...b }, element: 'physical', from: e }); }
  return a >= WHIRL.turns * TURN;
}
// Under the floor nothing reaches him (worth 0, rt_demon_boss.js). The circle goes with you, then it stands still for a second.
function under(F, e, q, dt) {
  const left = q.duration - q.t, S = e.reign; e.lift = q.t < SINK.down ? -SINK.deep * (q.t / SINK.down) * (q.t / SINK.down) : left < SINK.up ? -SINK.deep * clamp(left / SINK.up, 0, 1) : -SINK.deep; S.under = q.t > SINK.down * .5 && left > SINK.up;
  const d = dist(e, F.player); if (q.t > SINK.down && q.t < q.duration * q.lock && d > .7) { const m = F.horde.at, w = (F.horde.edge?.half ?? F.horde.half) - 1; go(F, e, yawTo(e, F.player), Math.min(SINK.speed, (d - .6) / dt)); e.x = clamp(e.x, m.x - w, m.x + w); e.z = clamp(e.z, m.z - w, m.z + w); }
}
function risen(F, e) { e.lift = 0; e.reign.under = false; emit(F, 'rise', e, { from: e }); ring(F, e, e, { share: .1, range: 9.5, speed: 6.5, wide: .7, wait: .95, from: 3.4 }); }

function arms(F, e, q) { const far = F.horde.half * 1.5; q.way = F.rand() < .5 ? 1 : -1; q.arm = yawTo(e, F.player) + TURN / STAR.arms / 2; q.hot = 0; for (let i = 0; i < STAR.arms; i++) q.marks.push(mark(F, e, lane(e, 0, far - STAR.from, STAR.wide), q, q.duration, { damage: harm(F, e, .08), locked: true, low: true, free: true, own: true, star: true })); swing(F, e, q, 0); }
function swing(F, e, q, dt) { q.arm = turn(q.arm + q.way * STAR.spin * dt); q.marks.forEach((s, i) => { const a = turn(q.arm + i * TURN / STAR.arms), p = spot(e, a, STAR.from); s.x = p.x; s.z = p.z; s.y = e.y; s.yaw = a; s.turned = q.arm; s.t = q.t; s.progress = Math.min(1, q.t / q.duration); }); }
function star(F, e, q, dt) { swing(F, e, q, dt); q.hot -= dt; F.blow = { e, t: F.t }; for (const s of q.marks) s.started = true; if (q.hot <= 0 && q.marks.some(s => hurt(F, s))) q.hot = STAR.again; return q.t >= q.duration + STAR.time; }

function round(F, e, q, dt) {
  if (!q.beam) { q.held = 0; const old = q.marks[0]; q.beam = Object.assign(old, lane(e, q.yaw, BREATH.far, BREATH.wide), { angle: 0, locked: true, started: true, progress: 1, beam: true, low: false }); emit(F, 'breath', e, { from: e, seconds: ROUND }); }
  q.held += dt; const s = q.beam, u = clamp(q.held / ROUND, 0, 1); s.yaw = e.yaw = turn(q.yaw + q.side * TURN * u); s.t += dt; F.blow = { e, t: F.t };
  if (!s.tagged && hurt(F, s)) s.tagged = q.held; return u >= 1;
}

// The floor of the foundry: six stripes, three by three. They glow up, burn two seconds, and then it is the turn of the others.
export const STRIPES = { n: 6, wait: 1.4, hot: 2, rest: 1.4 };
export function stripes(F, e) {
  const h = F.horde, m = h.at, o = h.stripes = { side: 0, k: 0, on: false, n: STRIPES.n }; let t = -1.5; const s = { source: e, element: 'fire', move: 'pool', damage: harm(F, e, .05), low: true, sea: true, projectile: false, ...disc(e, .6) };
  later(e, { stripes: true, tick() {
    const q = e.blow; if (q && (q.signature || LAST[q.id]?.calm)) { o.k = 0; o.on = false; t = -STRIPES.rest; return false; } // a great blow: the floor holds still
    const was = t; t += DT; if (was < 0 && t >= 0) o.side = 1 - o.side; o.k = t < 0 ? 0 : Math.min(1, t / STRIPES.wait); o.on = t >= STRIPES.wait; if (!o.on) return false; if (was < STRIPES.wait) emit(F, 'stripes', middle(F), {});
    const p = F.player, x = p.x - m.x + h.half, i = Math.floor(x / (h.half * 2 / STRIPES.n)); if (i % 2 === o.side && !(F.hero.protection > 0)) { s.x = p.x; s.y = p.y; s.z = p.z; hurt(F, s); }
    if (t >= STRIPES.wait + STRIPES.hot) { t = -STRIPES.rest; o.on = false; o.k = 0; } return false;
  } });
}

const { palmr, palms, palml, stamp, verdict, clawback, claw, tailsweep, horns, landing } = COURT;
const rings = (F, e) => { for (const wait of [.95, 2.05]) ring(F, e, e, { share: .12, range: 12, speed: 7, wide: .7, wait, from: 4.5 }); };
export const LAST = {
  whirl: { move: 'tail', element: 'physical', tell: 1.2, share: .14, rest: 1, range: WHIRL.range, lock: .7, bell: true, shape: strikeRing, act: whirl },
  palmq: { ...palmr, tell: .75, share: .12 }, palmr3: { ...palmr, share: .12 }, palml3: { ...palml, share: .12 }, palms3: { ...palms, tell: .95, share: .12 }, gavel: { ...stamp, tell: 1.4, share: .24, rest: 2 },
  verdict3: { ...verdict, rest: 1 }, verdict4: { ...verdict, tell: 1.5, rest: 1 }, verdict5: { ...verdict, tell: 1.5, rest: 3 },
  sink: { move: 'slam', element: 'fire', tell: 2.2, share: .2, rest: 1.6, range: 3.4, lock: .545, during: under, shape: (F, e) => disc(e, 3.4), land: risen },
  claw3: { ...claw, tell: .75, share: .12 }, clawback3: { ...clawback, share: .12 }, tail3: { ...tailsweep, share: .18 },
  breath3: { move: 'breath', element: 'fire', tell: 3.8, share: .3, rest: 2.6, range: BREATH.far, lock: .25, signature: true, start: inhale, during: pull, act: round, shape: (F, e, q) => ({ ...cone(e, q.yaw, BREATH.far, 6.3), round: true }) },
  star: { move: 'raise', element: 'fire', tell: 1.6, share: 0, rest: 1.8, range: 0, calm: true, start: arms, during: swing, act: star },
  horns1: { ...horns, tell: 1, rest: 1, wake: null }, horns2: { ...horns, tell: 1.3, rest: 1.6, wake: null }, quake: { ...landing, tell: 1.2, share: .24, rest: 2.4, calm: true, land: rings },
};
