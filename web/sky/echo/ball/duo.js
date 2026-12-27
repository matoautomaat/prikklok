// TWO PHONES at one table: who stands at which end, and the small words between them. No pictures here, so the test can play it.
//   const D = createDuo({ me: () => 'id', send, now })      D.stand(end | null, g, score)  I stand at this end (0 | 1), or I leave      D.hear(P, m)      D.update(dt)
//   D.other: { id, name, end, g, s } at the other end, or null      D.ends: who stands where      D.on = { hit(w, s, g), miss(s, g), here(o), away(o) }
// Words (through games/word.js): { k: 't', id, e, g, s }  I am here   { k: 'b', id, w, g, s }  my stroke   { k: 'm', id, g, s }  I missed it   { k: 'x', id }  I leave      g: which match, s: [mine, yours]
// Who strikes says where the ball goes; who misses says so. Nobody decides anything about the other.
export const TABLE_ID = 'pingpong', QUIET = 6, BEAT = 1.4;
export function createDuo({ me, send, now = () => performance.now() / 1000 }) {
  const ends = [null, null], on = {}; let mine = null, beat = 0, g = 0, score = [0, 0], was = null;
  const hi = () => { beat = BEAT; send({ k: 't', id: TABLE_ID, e: mine, g, s: was ? score.slice() : [0, 0] }); }, /* the score against the waiter is nobody else's */ off = e => { const o = ends[e]; ends[e] = null; if (o && o === was) { was = null; on.away?.(o); } };
  const seat = (P, m) => { for (const e of [0, 1]) if (ends[e]?.id === P.id && e !== m.e) off(e); let o = ends[m.e]; if (o && o.id !== P.id) return null; // somebody else is there already
    const fresh = !o; o ||= ends[m.e] = { id: P.id, name: P.name, end: m.e }; o.t = now(); o.g = m.g; o.s = m.s; return fresh ? 1 : 0; };
  const check = () => { const o = mine === null ? null : ends[1 - mine]; if (o && o !== was) { was = o; on.here?.(o); /* first the new match, then the word with its score */ hi(); } };
  const D = {
    on, ends, get other() { return was; }, get mine() { return mine; },
    stand(e, g_ = 0, s = [0, 0]) { g = g_; score = s; if (e === mine) return; if (e === null) { mine = null; was = null; send({ k: 'x', id: TABLE_ID }); return; } mine = e; was = null; hi(); check(); },
    now(g_, s) { g = g_; score = s; }, again(g_) { g = g_; score = [0, 0]; hi(); },
    hit(w) { beat = BEAT; send({ k: 'b', id: TABLE_ID, w: w.slice(), g, s: score.slice() }); }, miss() { beat = BEAT; send({ k: 'm', id: TABLE_ID, g, s: score.slice() }); },
    hear(P, m) {
      if (m.id !== TABLE_ID) return; if (m.k === 'x') { for (const e of [0, 1]) if (ends[e]?.id === P.id) off(e); return; }
      if (m.k === 't') { if (m.e === mine) { if (P.id < me()) { mine = 1 - mine; on.move?.(mine); hi(); } else return hi(); } /* both at the same end at the same moment: one of us walks round */ seat(P, m); check(); if (was?.id === P.id) on.word?.(m); return; }
      if (!was || was.id !== P.id) return; was.t = now(); if (m.k === 'b') on.hit?.(m.w, m.s, m.g); else if (m.k === 'm') on.miss?.(m.s, m.g);
    },
    update(dt) { for (const e of [0, 1]) if (ends[e] && now() - ends[e].t > QUIET) off(e); if (mine !== null && (beat -= dt) <= 0) hi(); },
  }; return D;
}
// the two scores next to each other: what the other says counts when he knows of more points; is it a tie, then the near end is right
export function agree(m, s, g, my, end) { const a = s[1] + s[0], b = m.score[0] + m.score[1]; if (g !== my || m.score[0] === s[1] && m.score[1] === s[0]) return false; if (a < b || a === b && end === 0) return false; m.score[0] = s[1]; m.score[1] = s[0]; return true; }
export const first = (end, g) => (end === g % 2 ? 0 : 1); // who serves first: the near end, and then by turns
