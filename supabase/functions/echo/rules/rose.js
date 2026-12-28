// ECHO ISLES: the Hundred-Year Night: Elowen sleeps again, and the forest behind the haunted house wakes for one real day. It can be done again. Pure: the page
// and the service read the same state in the same way, but only the service writes it (action `rose` in core.js). The story: docs/stories/hundred-year-night.md
//   p.tales.rose = { n: finished rounds, s: how far you are (STEP), c: which candles burn (bits), m: 1 when the night creature in the wood is beaten, t0: ms, when you lifted her, d0: ms, when the fifth candle burned, until: ms, the forest is awake until, base: ms, when it woke }
//   fresh(s, now) -> the state as it is now (always read through this, never the raw field)     isAwake(s, now)     awakeAt(until, now) -> 0..1, how awake the land is: the last ten minutes it goes down softly
//   She sleeps again only when you once woke her: her small tale `thorn` (tales.js) is done. The night creature: `rose` in tale_foes.js, an ordinary fight that the service plays again.
//   goRose(x, no) { do: 'lift' | 'bed' | 'light' | 'climbed' | 'wake', at: [x, z], i: which candle }     threadFell(x, out): the Uninvited is beaten
// `at` comes from the phone: it keeps honest pages in order and is no proof. What protects the reward: the fourth step is only passed by a fight that the
// service played again (threadFell), and one round takes at least a day. Everything may be sent twice and gives the same state.
import { isDone } from './tales.js';
export const DAY = 86_400_000, DUSK = 600_000, CLIMB = 15_000, NEAR = 9, ALL = 31;
export const STEP = { sleep: 0, carry: 1, candles: 2, dream: 3, boss: 4, chair: 5 }, BOSS = 'uninvited'; // what is to be done now
export const AT = { sleep: [44, -17], bed: [-2.6, -12.4], meadow: [9, 11] }; // haunt; the other places are in ../rose/places.js
export const FLAMES = [[3.6, -10.2], [-6.2, -9.4], [9.2, -9.3], [8.2, -20.4], [-9, -19]]; // the five birthday candles (../rose/house_plan.js: CANDLES): hall, dining room, library, music, kitchen
export const FIRST = { crystals: 12, dumplings: 4 }, LATER = { crystals: 5 };
const EMPTY = { n: 0, s: 0, c: 0, m: 0, t0: 0, d0: 0, until: 0, base: 0 }, TOP = { s: 5, c: ALL, m: 1 };
const whole = (v, top = 9e15) => (Number.isFinite(v) && v > 0 ? Math.min(top, Math.floor(v)) : 0);
export function fresh(s, now) {
  const q = { ...EMPTY }; if (!s || typeof s !== 'object') return q; for (const k in q) q[k] = whole(s[k], TOP[k]);
  return q.until && now >= q.until ? { ...EMPTY, n: q.n } : q;
}
export const isAwake = (s, now) => whole(s?.until) > now;
export function awakeAt(until, now) { const k = Math.max(0, Math.min(1, (whole(until) - now) / DUSK)); return k * k * (3 - 2 * k); }

const near = (at, [x, z], r = NEAR) => Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) && (at[0] - x) * (at[0] - x) + (at[1] - z) * (at[1] - z) <= r * r;
// Only after a win that was played again, and only for who climbed up to her
export function threadFell(x, out) {
  if (!out?.won || out.again || out.giant !== BOSS) return false; const T = x.p.tales ??= {}, s = fresh(T.rose, x.now); if (s.s !== STEP.boss || isAwake(s, x.now)) return false;
  T.rose = { ...s, s: STEP.chair }; out.rose = STEP.chair; x.part('tales'); return true;
}
export function goRose(x, no) {
  const { p, now, args } = x, s = fresh(p.tales?.rose, now), up = isAwake(s, now);
  const put = (more = {}) => { (p.tales ??= {}).rose = s; x.part('tales'); return { rose: { ...s }, ...more }; }, again = () => put({ again: true });
  const step = (n, spot) => { if (up || s.s > n) return true; if (s.s < n) no('not_ready'); if (spot && !near(args.at, spot)) no('far'); return false; }; // true: that is behind you already
  switch (args.do) {
    case 'lift': if (step(STEP.sleep, AT.sleep)) return again(); if (!isDone(p.tales, 'thorn')) no('not_ready'); s.s = STEP.carry; s.m = 0; s.t0 = now; if (p.tales.guest?.id === 'thorn') p.tales.guest = null; return put(); // she cannot walk with you and sleep
    case 'bed': if (step(STEP.carry, AT.bed)) return again(); if (!s.m) no('not_ready'); s.s = STEP.candles; s.c = 0; return put();
    case 'light': {
      const i = args.i; if (!Number.isInteger(i) || i < 0 || i >= FLAMES.length) no('bad'); if (step(STEP.candles) || s.c & 1 << i) return again(); if (!near(args.at, FLAMES[i])) no('far');
      s.c |= 1 << i; if (s.c === ALL) { s.s = STEP.dream; s.d0 = now; } return put();
    }
    case 'climbed': if (step(STEP.dream)) return again(); if (now - s.d0 < CLIMB) no('not_ready'); s.s = STEP.boss; return put();
    case 'wake': {
      if (step(STEP.chair)) return again(); const first = s.n === 0; Object.assign(s, { n: s.n + 1, s: 0, c: 0, m: 0, t0: 0, d0: 0, base: now, until: now + DAY });
      return put({ first, got: x.give(first ? FIRST : LATER) });
    }
    default: return no('bad');
  }
}
