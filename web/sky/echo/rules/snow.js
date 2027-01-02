// ECHO ISLES: the girl in the cage, her snowman and the palace of ice: a quest for one real day, that can be done again. Pure: the page and the service
// read the same state in the same way, but only the service writes it (action `snow` in core.js).
//   p.tales.snow = { n: finished rounds, key: 1 = the ice key in hand, e / b: Eira / Tuantuan: 0 not found, 1 with you, 2 waits at home,
//     el / bl: how long they walk with you already, counted down from FOLLOW to KEEP and never further (nobody gets tired: the owner, 27-12), ea / ba: ms of the last count, t0: ms, when the first of them was found, until: ms, the castle stands until, base: ms, when its film began }
//   fresh(s, now) -> the state as it is now (always read through this, never the raw field)     isStanding(s, now)     snowClue(s, now) -> 'cage' | 'pal' | null
//   goSnow(x, no) { do: 'open' | 'pal' | 'spent' | 'home' | 'back' | 'walk' | 'rise', at: [x, z], who: 'e' | 'b', s }     keyFell(x, out): Ashyoke is beaten
// `at` comes from the phone: it keeps honest pages in order and is no proof. What protects the reward: the key comes only from a fight that the service
// played again, and one round takes at least a day. Everything may be sent twice and gives the same state.
export const FOLLOW = 480, KEEP = 180, DAY = 86_400_000, SLACK = 5, TICK = 30, SOON = 60_000, NEAR = 8, HOME = 16, STAGE = 20;
export const AT = { cage: [596.27, 23.54], west: [-256.27, -23.54] /* before his kingdom; a page of 2026 still says that */, was: [-76.27, -7.54] /* before the long road */, hide: [-66, -10], open: [-83, -201] }; // peak, isles, skerry: the other places are in ../snow/places.js
export const SMALL = [-54, -22]; // `open` on the coast before it grew: a page that was still open when the great coast came counts too
export const FIRST = { crystals: 12, lanterns: { sky: 1 } }, LATER = { crystals: 5 };
const EMPTY = { n: 0, key: 0, e: 0, b: 0, el: 0, bl: 0, ea: 0, ba: 0, t0: 0, until: 0, base: 0 }, TOP = { key: 1, e: 2, b: 2, el: FOLLOW, bl: FOLLOW }, PAGE = 5;
const whole = (v, top = 9e15) => (Number.isFinite(v) && v > 0 ? Math.min(top, Math.floor(v)) : 0);
export function fresh(s, now) {
  const q = { ...EMPTY }; if (!s || typeof s !== 'object') return q; for (const k in q) q[k] = whole(s[k], TOP[k]);
  return q.until && now >= q.until ? { ...EMPTY, n: q.n } : q;
}
export const isStanding = (s, now) => whole(s?.until) > now;
export function snowClue(s, now) { const q = fresh(s, now); return isStanding(q, now) ? null : q.e === 0 ? 'cage' : q.b === 0 ? 'pal' : null; }

const near = (at, [x, z], r) => Array.isArray(at) && at.length === 2 && at.every(Number.isFinite) && (at[0] - x) * (at[0] - x) + (at[1] - z) * (at[1] - z) <= r * r;
// The key falls with him: only after a win that was played again, only for who has nobody and nothing yet.
export function keyFell(x, out) {
  if (!out?.won || out.again || out.giant !== 'ashyoke') return false; const T = x.p.tales ??= {}, s = fresh(T.snow, x.now); if (s.e || s.key || isStanding(s, x.now)) return false;
  T.snow = { ...s, key: 1 }; out.key = 1; x.part('tales'); return true;
}
export function goSnow(x, no) {
  const { p, now, args } = x, was = p.tales?.snow, s = fresh(was, now), up = isStanding(s, now), who = args.who, L = who + 'l', A = who + 'a';
  const put = (more = {}) => { (p.tales ??= {}).snow = s; if (!isStanding(s, now) && p.tales.guest?.id === 'ice') p.tales.guest = null; /* no palace, no walk with her: she cannot be in two places */ x.part('tales'); return { snow: { ...s }, ...more }; }, again = () => put({ again: true });
  const found = (k, r) => { s[k] = 1; s[k + 'l'] = FOLLOW; s[k + 'a'] = now; s.t0 ||= now; return put(r); };
  const his = () => { if (who !== 'e' && who !== 'b') no('bad'); };
  switch (args.do) {
    case 'open':
      if (s.e) return again(); if (!s.key) no('not_ready'); if (!near(args.at, AT.cage, NEAR) && !near(args.at, AT.west, NEAR) && !near(args.at, AT.was, NEAR)) no('far');
      s.key = 0; return found('e');
    case 'pal':
      if (s.b) return again(); if (up) no('not_ready'); if (!near(args.at, AT.hide, NEAR)) no('far'); return found('b');
    case 'spent': {
      his(); if (s[who] === 2) return again(); if (s[who] !== 1 || typeof args.s !== 'number' || !Number.isFinite(args.s) || args.s < 0) no('bad');
      s[L] = Math.max(KEEP, Math.round(s[L] - Math.min(args.s, Math.max(0, (now - s[A]) / 1000) + SLACK))); s[A] = Math.max(now, s[A]); return put(); // she stays with you
    }
    case 'home':
      his(); if (s[who] === 2) return again(); if (s[who] !== 1) no('not_ready'); if (!near(args.at, AT.open, HOME) && !near(args.at, SMALL, HOME)) no('far'); s[who] = 2; s[L] = 0; return put();
    case 'back': // you send them home from wherever you are: they know the way
      his(); if (s[who] === 2) return again(); if (s[who] !== 1) no('not_ready'); s[who] = 2; s[L] = 0; return put();
    case 'walk':
      his(); if (s[who] === 1) return again(); if (s[who] !== 2 || up) no('not_ready'); s[who] = 1; s[L] = FOLLOW; s[A] = now; return put();
    case 'rise': {
      if (up) return again(); if (s.e !== 2 || s.b !== 2 || now - s.t0 < SOON) no('not_ready'); if (!near(args.at, AT.open, STAGE) && !near(args.at, SMALL, STAGE)) no('far');
      const first = s.n === 0, page = (p.tales.ice | 0) < PAGE; s.base = now; s.until = now + DAY; s.n++; if (page) p.tales.ice = PAGE;
      return put({ first, got: x.give(first ? FIRST : LATER), ...(page ? { page: 'ice' } : {}) });
    }
    default: return no('bad');
  }
}
