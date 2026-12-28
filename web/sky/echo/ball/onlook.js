// TABLE TENNIS for who only looks on: the match as it is heard from the one or two who play (duo.js), once more on this phone. Nothing here is said back, nothing is
// decided: a stroke that is not heard is a ball that rolls away. No pictures here, so the test can play it.
//   const O = createOnlook()     O.hear(end, word, two)  two: at both ends stands a friend     O.update(dt) -> what happened (pong.js)     O.stop()
//   O.m the match, seen from the end O.end; null: nothing heard yet     O.foe 1..3 who of the restaurant plays, 0 nobody
import { createMatch } from './pong.js';
export const LATE = 4; // s without a word while the ball is on its way: the word was lost, the ball is put back and the next serve goes on
export function createOnlook() {
  let m = null, end = 0, still = 0, foe = 0, pair = false, g = -1, was = '';
  const O = {
    get m() { return m; }, get end() { return end; }, get foe() { return foe; }, get two() { return pair; },
    hear(e, q, two = false) {
      if (q.k !== 'b' && q.k !== 'm' && q.k !== 'w') return; if (two && q.o) return; // an old word from before the friend came
      if (q.k === 'b') { const k = String(q.w); if (m && k === was) return; was = k; } /* said twice, for the friend who had not heard it */ if (!m && q.k !== 'b') return; if (!m || two !== pair || !two && e !== end) { m = createMatch({ foe: 'friend', look: true }); pair = two; end = two ? 0 : e; foe = 0; still = 0; g = q.g; } const by = (e === end ? 0 : 1) ^ (q.o < 4 ? 1 : 0);
      if (q.k === 'w') return m.see(q.x / 100, q.f / 100, by); still = 0; if (q.o) foe = (q.o - 1) % 3 + 1; if (m.phase === 'end' || q.g !== g) { m.again(); g = q.g; } if (q.k === 'm') m.miss(by);
      else if (m.hear(q.w, by) && m.s.serve) { const k = m.score[0] + m.score[1]; m.first = (by + (Math.min(...m.score) >= 6 ? k : k >> 1)) % 2; } // who really serves: so the next one has the ball in his hand
      if (two) { const a = by ? [q.s[1], q.s[0]] : q.s; if (a[0] + a[1] >= m.score[0] + m.score[1]) { m.score[0] = a[0]; m.score[1] = a[1]; } }
    },
    update(dt) { if (!m) return []; if ((still += dt) > LATE && m.phase === 'fly') m.miss(m.to); return m.step(dt); },
    stop() { m = null; foe = 0; pair = false; },
  };
  return O;
}
