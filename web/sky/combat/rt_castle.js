// THE DEMON CASTLE: three that live only there. They fight by the owner's rule for ordinary monsters (26-12): mostly NORMAL blows, and at most two
// with a red mark, each with its own cooldown. Part of rt_demons.js: this puts rows in KINDS and BLOWS. Played again by the service: dice from F.rand only.
//   normal: no mark on the floor, nothing to dodge. It lands on you when you are in its range at that moment; walk out of its reach and it misses.
//   cool: seconds before this red one may come again
// halberdier   Ash Halberdier: an elite guard, slow and long. Thrusts; hews in front of him; reaps nearly all round him: his back is free
// wickcrawl    Tallow Crawler: low on four long arms, comes in a bend, claws; pounces on where you stand; spits hot wax that stays
// wickstilt    Cage Stilter: a burning cage high on two poles. Stabs with a pole; swings its cage in a ring (go in, under it); lets embers fall where you walk
import { Math } from './rt_exact.js';
import { DT, clamp, disc, dist, yawTo } from './rt_space.js';
import { go, walk } from './rt_walk.js';
import { BLOWS, KINDS, begin, circle, extra, pool } from './rt_demons.js';

export const CASTLE = ['halberdier', 'wickcrawl', 'wickstilt'];
Object.assign(BLOWS, {
  thrust: { move: 'tail', element: 'physical', normal: true, tell: .7, share: .06, rest: .35, pause: 1.3, range: 3, size: 1, lock: .7, step: .9 },
  hew: { move: 'tail', element: 'fire', cool: 12, tell: 1.15, share: .24, rest: 1.5, pause: 1.2, range: 4, size: 1.05, lock: .6, step: .4 },
  reap: { move: 'tail', element: 'physical', cool: 17, tell: 1.1, share: .17, rest: 1.3, pause: 1.2, range: 3.5, size: 4.5, lock: .55, step: .4, clip: 'sweep' },
  claw: { move: 'tail', element: 'physical', normal: true, tell: .5, share: .04, rest: .25, pause: 1.1, range: 1.9, size: 1.6, lock: .7, step: 1.1 },
  pounce: { move: 'dive', element: 'physical', cool: 8, tell: .95, share: .12, rest: 1, pause: 1, range: 1.6, size: 0, lock: .5, step: 0 },
  spit: { move: 'spit', element: 'fire', cool: 12, tell: .7, share: 0, rest: .8, pause: 1, range: 1.5, size: 0, lock: .8, step: 0 },
  stab: { move: 'tail', element: 'physical', normal: true, tell: .6, share: .05, rest: .3, pause: 1.2, range: 2.9, size: 1, lock: .7, step: .8 },
  swing: { move: 'blast', element: 'fire', cool: 9, tell: 1.3, share: .2, rest: 1.4, pause: 1, range: 4.4, size: 0, inner: 1.7, lock: 0, step: 0 },
  drip: { move: 'spit', element: 'fire', cool: 13, tell: .8, share: 0, rest: .6, pause: 1.2, range: 1.5, size: 0, lock: .8, step: 0 },
});
// One of its two red ones when its time is there and it can reach you, else its normal blow. Who has just begun does not start with a red one.
function pick(F, e, m, d, plain, reds) {
  const c = m.cool ||= Object.fromEntries(reds.map(([id], i) => [id, 1.5 + 3 * i + 2 * F.rand()]));
  for (const [id, near, far] of reds) if (F.t >= (m.from ??= F.t) + c[id] && d >= near && d <= far) return id;
  return d <= BLOWS[plain].range + BLOWS[plain].step - .4 ? plain : null;
}
const strike = (F, e, m, d, ask, plain, reds) => {
  const id = pick(F, e, m, d, plain, reds); if (!id) return false;
  const red = !BLOWS[id].normal; if (!ask(red && KINDS[e.species].points > 2)) { e.rest = .15; return false; }
  if (red) m.cool[id] = F.t - m.from + BLOWS[id].cool * (.9 + .3 * F.rand()); begin(F, e, id); return true;
};
Object.assign(KINDS, {
  halberdier: { role: 'other', points: 3, far: false, life: 330, speed: 2.5, r: .55, keep: 2.4, tough: true, think(F, e, K, m, d, ready, ask) {
    if (ready && strike(F, e, m, d, ask, 'thrust', [['reap', 0, 3], ['hew', 0, 3.8]])) return;
    if (d > 2.4) walk(F, e, yawTo(e, F.player), K.speed); else e.pace = 0;
  } },
  wickcrawl: { role: 'other', points: 2, far: false, life: 78, speed: 5, r: .6, keep: 1.5, think(F, e, K, m, d, ready, ask) {
    if (ready && strike(F, e, m, d, ask, 'claw', [['pounce', 2.4, 6.5], ['spit', 3, 8]])) return;
    const side = e.wheel ||= F.rand() < .5 ? -1 : 1, to = F.horde.place?.(e), yaw = to && d < 4 ? yawTo(e, to) : yawTo(e, F.player); // it never comes straight at you: a bend, that closes near you
    if (d > 1.5 && (!to || dist(e, to) > .3 || d > 2.6)) { if (walk(F, e, yaw + side * clamp((d - 2) * .22, 0, .85), K.speed) < .02) e.wheel = -side; } else e.pace = 0;
  } },
  wickstilt: { role: 'other', points: 2, far: false, life: 165, speed: 3.3, r: .5, keep: 2.3, think(F, e, K, m, d, ready, ask) {
    if (ready && strike(F, e, m, d, ask, 'stab', [['swing', 0, 4.2], ['drip', 2.5, 9]])) return;
    m.stride = (m.stride || 0) + DT; const k = m.stride % .9 < .55 ? 1.45 : .25; // long steps, and it hangs still between them
    if (d > 2.4) walk(F, e, yawTo(e, F.player), K.speed * k); else e.pace = 0;
  } },
});
// ---- what the rules of all blows ask of these (rt_demons.js)
Object.assign(extra, {
  shape(F, e, q) { const B = BLOWS[q.id]; if (B.inner) return { ...disc(e, q.range), kind: 'ring', inner: B.inner }; return null; },
  // in its wind-up, once its line stands still
  move(F, e, q, s, dt) {
    if (q.id !== 'pounce' || !s?.locked) return;
    const left = q.duration - q.t + dt, d = dist(e, s), u = clamp(1 - left / (q.duration * (1 - q.lock)), 0, 1); if (d > .05) { e.yaw = yawTo(e, s); go(F, e, e.yaw, Math.min(20, d / left)); } e.lift = 5 * u * (1 - u);
  },
  land(F, e, q) { // -> true: this one is done
    if (q.id === 'spit') { circle(F, e, F.player, { share: .07, range: 1.5, wait: .8, element: 'fire' }); pool(F, e, { ...F.player }, { share: .025, range: 1.5, time: 3.2, wait: .85 }); return true; }
    if (q.id === 'drip') { const p = F.player, at = [{ x: p.x, y: p.y, z: p.z }]; for (const k of [-1, 1]) { const a = yawTo(e, p) + k * 1.2, x = p.x + Math.sin(a) * 2.7, z = p.z + Math.cos(a) * 2.7, y = F.floor(x, z, p.y); if (Number.isFinite(y)) at.push({ x, y, z }); } at.forEach((o, i) => circle(F, e, o, { share: .1, range: 1.45, wait: .8 + .3 * i, element: 'fire', one: 'drip' + e.id })); return true; }
    return false;
  },
  end(e, q) { if (q.id === 'pounce') e.lift = 0; },
});
