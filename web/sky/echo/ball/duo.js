// TWO PHONES at one table: who stands at which end, and the small words between them. No pictures here, so the test can play it.
//   const D = createDuo({ me: () => 'id', send, now })      D.stand(end | null, g, score)  I stand at this end (0 | 1), or I leave      D.hear(P, m)      D.update(dt)
//   D.walk(x, f)  where I am: said at most three times a second (every word counts for the whole line: net.js), and only when it changed
//   D.other: { id, name, end, g, s } at the other end, or null      D.ends: who stands where      D.on = { hit(w, s, g), miss(s, g), here(o), away(o), walk(x, f) }
// Words (through games/word.js): { k: 't', id, e, g, s }  I am here   { k: 'b', id, w, g, s }  my stroke   { k: 'm', id, g, s }  I missed it   { k: 'x', id }  I leave      { k: 'w', id, x, f }  there I walk (cm)      g: which match, s: [mine, yours]
//   o in b and m: alone against somebody of the restaurant (foe 1..3): 1..3 it was his, 4..6 it was mine. Only said while a friend looks on: D.watched()
// Who looks on hears it (D.on.look(end, word)) and says nothing.
// Who strikes says where the ball goes; who misses says so. Nobody decides anything about the other.
export const TABLE_ID = 'pingpong', QUIET = 6, BEAT = 1.4, STEP = 0.34;
export function createDuo({ me, send, now = () => performance.now() / 1000, watched = () => false }) {
  const ends = [null, null], on = {}; let mine = null, beat = 0, wx = 0, wf = 0, rest = 0, g = 0, score = [0, 0], was = null;
  const hi = () => { beat = BEAT; send({ k: 't', id: TABLE_ID, e: mine, g, s: was ? score.slice() : [0, 0] }); }, /* the score against the waiter is nobody else's */ off = e => { const o = ends[e]; ends[e] = null; if (o && o === was) { was = null; on.away?.(o); } };
  const seat = (P, m) => { for (const e of [0, 1]) if (ends[e]?.id === P.id && e !== m.e) off(e); let o = ends[m.e]; if (o && o.id !== P.id) return null; // somebody else is there already
    const fresh = !o; o ||= ends[m.e] = { id: P.id, name: P.name, end: m.e }; o.t = now(); o.g = m.g; o.s = m.s; return fresh ? 1 : 0; };
  const check = () => { const o = mine === null ? null : ends[1 - mine]; if (o && o !== was) { was = o; on.here?.(o); /* first the new match, then the word with its score */ hi(); } };
  const D = {
    on, ends, get other() { return was; }, get mine() { return mine; },
    stand(e, g_ = 0, s = [0, 0]) { g = g_; score = s; if (e === mine) return; if (e === null) { mine = null; was = null; send({ k: 'x', id: TABLE_ID }); return; } mine = e; was = null; hi(); check(); },
    now(g_, s) { g = g_; score = s; }, again(g_) { g = g_; score = [0, 0]; hi(); },
    hit(w) { beat = BEAT; send({ k: 'b', id: TABLE_ID, w: w.slice(), g, s: score.slice() }); }, walk(x, f) { if (!was || rest > 0) return; x = Math.round(x * 100); f = Math.round(f * 100); if (Math.abs(x - wx) + Math.abs(f - wf) < 6) return; wx = x; wf = f; rest = STEP; send({ k: 'w', id: TABLE_ID, x, f }); },
    show(w, foe, his) { if (was || mine === null || !watched()) return; const o = his ? foe : foe + 3; send(w ? { k: 'b', id: TABLE_ID, w: w.slice(), g, s: [0, 0], o } : { k: 'm', id: TABLE_ID, g, s: [0, 0], o }); }, // alone against the restaurant: a stroke, or (null) a ball missed
    miss() { beat = BEAT; send({ k: 'm', id: TABLE_ID, g, s: score.slice() }); },
    hear(P, m) {
      if (m.id !== TABLE_ID) return; if (m.k === 'x') { for (const e of [0, 1]) if (ends[e]?.id === P.id) off(e); return; }
      if (m.k === 't') { if (m.e === mine) { if (P.id < me()) { mine = 1 - mine; on.move?.(mine); hi(); } else return hi(); } /* both at the same end at the same moment: one of us walks round */ seat(P, m); check(); if (was?.id === P.id) on.word?.(m); return; }
      if (mine === null) { const e = ends.findIndex(o => o?.id === P.id); if (e >= 0) { ends[e].t = now(); on.look?.(e, m); } return; } if (m.o) return;
      if (!was || was.id !== P.id) return; was.t = now(); if (m.k === 'b') on.hit?.(m.w, m.s, m.g); else if (m.k === 'm') on.miss?.(m.s, m.g); else if (m.k === 'w') on.walk?.(m.x / 100, m.f / 100);
    },
    update(dt) { rest -= dt; for (const e of [0, 1]) if (ends[e] && now() - ends[e].t > QUIET) off(e); if (mine !== null && (beat -= dt) <= 0) hi(); },
  }; return D;
}
// a stroke of his that you had already: he waits for you, so your word got lost. Did you miss that ball, then you say so once more; is it still on its way, or have you struck, nothing (that one you say again yourself)
export const deaf = (m, D) => { if (m.phase === 'point' || m.phase === 'end' || m.phase === 'serve') D.miss(); };
// 'I missed it' may come after the score that knows of it already: then that point is not counted twice
export function missed(m, s) { if (m.phase !== 'fly' || m.to !== 1) return false; if (m.score[0] === s[1] && m.score[1] === s[0] && s[1] > 0) m.score[0]--; m.miss(); return true; }
// the two scores next to each other: what the other says counts when he knows of more points; is it a tie, then the near end is right
export function agree(m, s, g, my, end) { const a = s[1] + s[0], b = m.score[0] + m.score[1]; if (g !== my || m.score[0] === s[1] && m.score[1] === s[0]) return false; if (a < b || a === b && end === 0) return false; m.score[0] = s[1]; m.score[1] = s[0]; m.turn?.(); return true; }
export const first = (end, g) => (end === g % 2 ? 0 : 1); // who serves first: the near end, and then by turns
