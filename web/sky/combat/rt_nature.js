// What one kind of animal has that another has not: a guard, a soft side, what a strong blow in its recovery does.
// Pure data and small tests. No clock, no picture: the same calls replay on the server.
import { Math } from './rt_exact.js'; // SPEED: the same last digit on every phone
import { turn, yawTo, emit } from './rt_space.js';
import { shell } from './rt_habits.js'; // MIND

export const COUNTER = .55; // after a blow has fallen nobody warns again for this long: room for one safe cut
export const FRONT = 1.92; // 110 degrees: where closed plates and braced feet are
export const SEAM = { from: 1.4, force: 85 }; // the raised scale: everything further than 80 degrees from its nose
export const AGAIN = .45; // broken off, or on its feet after a daze: so soon it tries again
export const HELP = 62, HOLD = 63; // two entries of the skill list that belong to the companion
export const order = id => id === HELP || id === HOLD;
// strong: what a third or heavy cut does while it is open, once each time.
//   longer: .35 s more · skip: it needs .8 s longer before its next string
export const NATURE = {
  vonkel: { strong: 'longer' }, theepo: { cut: [.3, .62] }, porsela: { guard: .5, strong: 'longer' }, zijdra: { strong: 'longer' },
  bambas: { strong: 'longer' }, mosso: { strong: 'longer' }, vliero: { strong: 'skip' }, tingel: { cut: [.5, .75] },
  dakko: { guard: .5, seam: true, skid: .6 }, geodor: { wall: 1.6, strong: 'longer' }, lumi: { strong: 'skip' }, inkra: { strong: 'longer' },
  kwaki: { strong: 'skip' }, zegella: { guard: .5, strong: 'skip' }, lotil: { strong: 'longer' }, snippo: { strong: 'longer' },
  trommo: { cut: [.62, .85] }, oeli: { strong: 'skip' }, lampio: { cut: [.66, .86], strong: 'longer' }, sleet: { strong: 'longer' },
  brinehound: { strong: 'longer' }, wreckclaw: { strong: 'longer' }, reedwraith: { strong: 'longer' }, leafreaper: { strong: 'longer' }, thornboar: { strong: 'longer' }, eavesfang: { strong: 'longer' }, shroudwing: { strong: 'longer' }, weirfang: { strong: 'longer' }, shearlynx: { strong: 'longer' }, hollowmount: { strong: 'longer' }, // ONLY TO FIGHT
  ...Object.fromEntries(['mooguard', 'hornlance', 'ironyoke', 'horncaptain'].map(k => [k, { strong: 'longer', wall: 1.6, stumble: 1.45 }])), // stumble: seconds it is off its feet when its run hit nothing
};
// How long one of its kind lasts: quick ones little, heavy ones much. Long enough that whoever fights normally meets its first
// moves; a hunt of your own level is over in about ten to fifteen seconds. Its Echo is only there to make you look twice.
const LIFE = {
  zijdra: 3.6, bambas: 3.6, lumi: 3.6, oeli: 3.6, theepo: 3.6, tingel: 3.6, inkra: 3.6, vliero: 3.7, snippo: 3.7, vonkel: 3.9, lampio: 3.9,
  kwaki: 3.9, lotil: 3.9, porsela: 3.7, dakko: 3.8, zegella: 4, mosso: 4.3, trommo: 4.1, geodor: 3.8, sleet: 4.2, mooguard: 4.9, brinehound: 3.4, wreckclaw: 4.5, reedwraith: 3.7, leafreaper: 3.8, thornboar: 4, eavesfang: 4.1, shroudwing: 3.5, weirfang: 3.8, shearlynx: 3.6, hollowmount: 4.2, hornlance: 4.4, ironyoke: 5.3, horncaptain: 5.4, // BEAT: the last three a little less: their armour makes them last longer by itself
};
export const lifeOf = (species, second) => second ? 1.5 : LIFE[species] || 3.7;
export const HERD = new Set(['mooguard', 'hornlance', 'ironyoke', 'horncaptain']); // all ranks of the Horned Kingdom
// The first animals you meet hit softly: full force from level 9 on.
export const forceOf = level => Math.min(1, .64 + .04 * level);
// Heavy or trained: a held spell stops them once, not five times.
export const STURDY = new Set(['vonkel', 'lampio', 'porsela', 'dakko', 'zegella', 'mosso', 'geodor', 'trommo', 'lotil', 'mooguard', 'wreckclaw', 'thornboar', 'eavesfang', 'hollowmount', 'hornlance', 'ironyoke', 'horncaptain']);
export const zap = (e, pulse) => {
  if (e.boss || !STURDY.has(e.species)) return { stun: .28, stagger: 12 };
  const shut = e.cue?.own && NATURE[e.species].guard && e.cue.t >= e.cue.duration * e.cue.lock; // closed plates: only before the line stands still
  return { stun: pulse > 1 || shut ? 0 : .28, stagger: pulse > 1 ? 5 : 12 };
};
export const natureOf = e => e.boss ? {} : NATURE[e.species] || {};
export const offNose = (e, from) => Math.abs(turn(yawTo(e, from) - e.yaw));

// A cut on closed plates: half, and the second one makes it angry.
export function guarded(F, e, from, combo) {
  if (e.habit) return shell(F, e, from, combo); // MIND: a shut shell between two strings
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
  if (n.strong === 'longer') { e.open += .35; e.rest += .35; } else { e.sequence++; e.rest += .8; }
  emit(F, 'shaken', e, { from, how: n.strong });
  return 0;
}
// Its bar is full: what it wanted to do is forgotten, and it limps.
export function broken(e) {
  if (!e.boss) e.rest = Math.min(e.rest, AGAIN);
  if (!natureOf(e).seam) return;
  e.queue = null; e.limp = true; e.sequence = 2; // the sweep, led by its hip
}
