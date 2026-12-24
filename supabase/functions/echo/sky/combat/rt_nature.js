// What one kind of animal has that another has not: a guard, a soft side, what a strong blow in its recovery does.
// Pure data and small tests. No clock, no picture: the same calls replay on the server.
import { turn, yawTo, emit } from './rt_space.js';

export const COUNTER = .55; // after a blow has fallen nobody warns again for this long: room for one safe cut
export const FRONT = 1.92; // 110 degrees: where closed plates and braced feet are
export const SEAM = { from: 1.4, force: 60 }; // the raised scale: everything further than 80 degrees from its nose
export const HELP = 62, HOLD = 63; // two entries of the skill list that belong to the companion
// strong: what a third or heavy cut does while it is open, once each time.
//   longer: .35 s more · skip: its next move falls out
export const NATURE = {
  vonkel: { strong: 'longer' }, theepo: { cut: [.3, .62] }, porsela: { guard: .5, strong: 'longer' }, zijdra: { strong: 'longer' },
  bambas: { strong: 'longer' }, mosso: { strong: 'longer' }, vliero: { strong: 'skip' }, tingel: { cut: [.5, .75] },
  dakko: { guard: .5, seam: true, skid: .6 }, geodor: { wall: 1.6, strong: 'longer' }, lumi: { strong: 'skip' }, inkra: { strong: 'longer' },
  kwaki: { strong: 'skip' }, zegella: { guard: .5, strong: 'skip' }, lotil: { strong: 'longer' }, snippo: { strong: 'longer' },
  trommo: { cut: [.62, .85] }, oeli: { strong: 'skip' }, lampio: { cut: [.5, .75], strong: 'longer' },
};
// Heavy or trained: a held spell stops them once, not five times.
export const STURDY = new Set(['vonkel', 'lampio', 'porsela', 'dakko', 'zegella', 'mosso', 'geodor', 'trommo', 'lotil']);
export const zap = (e, pulse) => {
  if (e.boss || !STURDY.has(e.species)) return { stun: .28, stagger: 12 };
  const shut = e.cue?.own && NATURE[e.species].guard && e.cue.t >= e.cue.duration * e.cue.lock; // closed plates: only before the line stands still
  return { stun: pulse > 1 || shut ? 0 : .28, stagger: pulse > 1 ? 5 : 12 };
};
export const natureOf = e => e.boss ? {} : NATURE[e.species] || {};
export const offNose = (e, from) => Math.abs(turn(yawTo(e, from) - e.yaw));

// A cut on closed plates: half, and the second one makes it angry.
export function guarded(F, e, from, combo) {
  const q = e.cue, n = natureOf(e);
  if (!combo || !q?.own || !n.guard || e.stun || q.t >= q.duration || offNose(e, from) > FRONT / 2) return 1;
  e.rattle = (e.rattle || 0) + 1;
  if (e.rattle === 2 && n.seam) e.queue = 'quake';
  emit(F, 'guard', e, { from, combo, amount: e.rattle });
  return n.guard;
}
// The first move of its kind stands firm against a strong cut from the front. From the side it breaks off, and some
// have a beat in which it does from everywhere.
export function firm(e, from, heavy) {
  const q = e.cue; if (heavy || !q?.own) return false;
  const [a, b] = natureOf(e).cut || [2, 0], k = q.t / q.duration;
  return !(k >= a && k < b) && offNose(e, from) <= FRONT / 2;
}
// A strong cut in its recovery. Gives the extra weight on the bar.
export function opened(F, e, from, strong, combo) {
  if (!(e.open > 0) || e.shaken || !e.soft) return 0; // soft: its blow missed you
  const n = natureOf(e);
  // A chain that began in time may be finished: the first two cuts on the soft side hold it open a little longer.
  if (n.seam && (combo === 1 || combo === 2) && !(e.held >= 2) && offNose(e, from) >= SEAM.from) {
    e.held = (e.held || 0) + 1; e.open = Math.max(e.open, .5); e.rest = Math.max(e.rest, e.open);
  }
  if (!strong) return 0;
  if (n.seam) {
    if (offNose(e, from) < SEAM.from) return 0;
    e.shaken = true; emit(F, 'seam', e, { from }); return SEAM.force;
  }
  if (!n.strong) return 0;
  e.shaken = true;
  if (n.strong === 'longer') { e.open += .35; e.rest += .35; } else e.sequence++;
  emit(F, 'shaken', e, { from, how: n.strong });
  return 0;
}
// Its bar is full: what it wanted to do is forgotten, and it limps.
export function broken(e) {
  if (!natureOf(e).seam) return;
  e.queue = null; e.limp = true; e.sequence = 2; // the sweep, led by its hip
}
