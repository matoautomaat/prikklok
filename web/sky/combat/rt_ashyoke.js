// Warlord Ashyoke, the lava ox of the Slag Yard: what is only true of him. His numbers stand in rt_threats.js, his chains in rt_kits.js, the lava that stays, the slab
// that glows in the last act and when the great blow comes in rt_peril.js (ACTS.ashyoke), his body in view_giant_ashyoke.js.
//   hook     his horns, once over his front: get behind him
//   brunt    he lowers his head and runs along a straight line that stands still early. From act 2 on lava stays where he ran
//   veer     last act, only when he is himself (not in the story form): the run did not get you, he digs in and turns once to where you went, and runs again. The new line stands still
//            .7 s before he goes. Then a long breath, and the horns: the beat is uneven. If the first run hit you, the second passes you by (spare in rt_wrath.js)
//   stamp    one hoof, close round him, and then the floor bursts in a ring further out: get out, and in again
//   about    act 1: his horns to the front, and as they come down a hoof out behind him. Who runs round behind him by habit gets that one: beside him you are safe from both
//   tread    act 2: the hoof the other way round: first the ring, then close to him, and a little sooner the ring once more. In, out, in: look which one lights up
//   cracks   from act 2: two cracks cross where you stand, and then two more between them. Walk out into a quarter, then a small step aside
//            A run that ends in the slag round the yard leaves him there with his horns in it: the best moment there is
//   chains   from act 2: the chains of his horns go round. Only close at his chest they do not reach
//   anvil    his great blow: three times both fists on the floor. The free slices turn on with every blow, always the same way: walk along
//   herdcall once, at half his life: three Mooguards climb out of the slag (rt_slagherd.js)
//   slab     the changed arena of act 3: a part of the yard glows, burns for a while, and then another part
// Every mark has its own moment (at); one that comes later shows itself SIGN before it lands. He never leaves his yard (KEEPS).
// Part of what the service plays again: no clock, no chance of its own but F.rand.
import { Math } from './rt_exact.js';
import { call, called, climb, signs, slower, waits } from './rt_slagherd.js'; // HIS HERD
import { UNBOWED } from './rt_unbowed.js';
import { DT, cone, disc, dist, emit, lane, spot, trace, turn, yawTo } from './rt_space.js';

export const ID = 'ashyoke', SIGN = 1, KEEPS = 11.5;
export const STAMP = { near: 4.1, far: 9.2, every: 1.2 };
export const ABOUT = { front: 6.4, back: 7.4, angle: 2.4, every: 1.2 };
export const TREAD = { every: 1.25, last: 1.05 };
export const CRACKS = { long: 17, wide: 1.8, every: 1.1 };
export const CHAINS = { inner: 3.7, range: 10.4 };
export const ANVIL = { range: 26, n: 3, times: 3, every: 1.5, turn: .42 };
export const HORNS = 2.5; // seconds his horns stick in the slag round his yard, when the last run of a pattern takes him to it
export const STRIDE = 6; // metres a second on his way to the middle
export const GAP = { anvil: .94 }; // how wide a free slice is, radians: rt_peril.js takes it from here
const Q = Math.PI / 4, mark = (shape, at, more) => ({ ...shape, at, ...more });
const later = (shape, at, more) => ({ ...shape, range: 0, full: shape, at, wait: Math.max(0, at - SIGN), ...more }), put = (i, ...a) => (i ? later(...a) : mark(...a));
const ring = (at, inner, range) => ({ ...disc(at, range), kind: 'ring', inner });

const stamp = (e, at) => [mark(disc(e, STAMP.near), at), later(ring(e, STAMP.near - .1, STAMP.far), at + STAMP.every, { wait: at })];
const about = (e, yaw, at) => [mark(cone(e, yaw, ABOUT.front, ABOUT.angle), at), later(cone(e, turn(yaw + 4 * Q), ABOUT.back, ABOUT.angle), at + ABOUT.every)];
const tread = (e, at) => { const far = () => ring(e, STAMP.near - .1, STAMP.far); return [mark(far(), at), later(disc(e, STAMP.near), at + TREAD.every, { wait: at }), later(far(), at + TREAD.every + TREAD.last, { wait: at + TREAD.every })]; };
// at: where the cracks cross. Only there a pool of lava stays, and only once.
function cracks(at, yaw, t) { const l = []; for (let n = 0; n < 2; n++) for (const k of [0, 2]) { const a = turn(yaw + (k + n + .5) * Q); l.push(put(n, lane(spot(at, a, -CRACKS.long / 2), a, CRACKS.long, CRACKS.wide), t + n * CRACKS.every, { low: true, leave: n === 1 && k === 0 })); } return l; }
const chains = (e, at) => [mark(ring(e, CHAINS.inner, CHAINS.range), at)];
const anvil = (e, yaw, side, at) => Array.from({ length: ANVIL.times }, (_, i) => put(i, disc(e, ANVIL.range), at + i * ANVIL.every, { ...(i ? { wait: at + (i - 1) * ANVIL.every + .05 } : null), /* the next one shows as soon as the last has fallen */ gap: { yaw: turn(yaw + side * i * ANVIL.turn), angle: GAP.anvil, n: ANVIL.n }, move: 'burst' }));

// The same marks once more from a few numbers, for a friend who looks on (echo/mates_wild.js).
export function marksOf(id, o) {
  const at = o.duration, l = id === 'stamp' ? stamp(o, at) : id === 'about' ? about(o, o.yaw, at) : id === 'tread' ? tread(o, at) : id === 'cracks' ? cracks(o, o.yaw, at) : id === 'chains' ? chains(o, at) : id === 'anvil' ? anvil(o, o.yaw, o.first, at) : null;
  return l && l.map(s => ({ ...s, ...s.full, full: null }));
}
// For what needs the whole yard all lava goes out first.
function cool(F, e) { for (const s of e.lies || []) { s.done = true; const i = F.warnings.indexOf(s); if (i >= 0) F.warnings.splice(i, 1); } if (e.lies) e.lies = []; }
export const ashyoke = {
  place: 'chest', parts: [.68, .34], life: .95, might: 1, ground: 21, keeps: KEEPS,
  lay(F, e, q) {
    if (['stamp', 'tread', 'chains', 'cracks'].includes(q.id)) cool(F, e);
    if (q.id === 'stamp') return stamp(e, q.duration);
    if (q.id === 'about') return about(e, q.yaw, q.duration);
    if (q.id === 'tread') return tread(e, q.duration);
    if (q.id === 'chains') return chains(e, q.duration);
    if (q.id === 'cracks') { const p = F.player, g = F.floor(p.x, p.z, p.y), at = { x: p.x, y: Number.isFinite(g) ? g : e.y, z: p.z }; q.ring = { ...at, gap: q.yaw }; return cracks(at, q.yaw, q.duration); }
    if (q.id === 'anvil') { const h = { x: e.home.x, y: e.home.y, z: e.home.z }; q.gap = { ...q.gap, yaw: turn(q.gap.yaw - yawTo(e, F.player) + yawTo(h, F.player)) }; q.first = q.side; q.ring = { ...h, gap: q.gap.yaw }; return anvil(h, q.gap.yaw, q.first, q.duration); } // in the middle of his yard: he walks there first
    if (q.id === 'herdcall') return signs(e, q);
    return null;
  },
  track() {}, begin() {}, hush() {}, call, holds: waits, climb,
  ended(F, e, q, whole) { if (q.id === 'herdcall') called(F, e); if (whole) e.rest += slower(F); return false; },
  // RHYTHM: his run took him all the way to the slag: his horns stick in it, and he stands there dazed. Only the last run of a pattern, or the next blow would not come.
  rammed(F, e, q, s, bare) {
    if (q.id !== 'brunt' && q.id !== 'veer' || e.string && e.beat < e.string.steps.length - 1 || dist(e, e.home) < KEEPS - 1.6) return 0;
    e.stuck = UNBOWED.shake; /* he tears them loose at once and staggers on */ emit(F, 'stuck', e, { time: HORNS }); bare(F, e, HORNS); return HORNS;
  },
  step(F, e) { const q = e.cue; if (q?.id === 'anvil' && q.t < q.duration) { const d = dist(e, e.home); if (d > .05) Object.assign(e, trace(F, e, yawTo(e, e.home), Math.min(d, STRIDE * DT))); }
    else if (!q) { const d = dist(e, e.home); if (d > KEEPS) { const k = KEEPS / d; e.x = e.home.x + (e.x - e.home.x) * k; e.z = e.home.z + (e.z - e.home.z) * k; } } // a leap back never carries him over the edge
    if (q?.set) for (const s of q.marks) { if (s.full && q.t + 1e-8 >= s.wait) { const f = s.full; s.full = null; Object.assign(s, f); } if (s.wait) s.progress = Math.max(0, Math.min(1, (q.t - s.wait) / (s.at - s.wait))); } },
  // How far he may run on this line before he leaves his yard.
  way(e, yaw, range) { let n = 1; while (n < range && dist(spot(e, yaw, n + .5), e.home) <= KEEPS) n += .5; return Math.min(n, range); },
};
