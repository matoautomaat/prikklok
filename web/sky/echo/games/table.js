// SMALL GAMES: one table with two to four people who take turns, the same on every phone. The state is only the seed and the row of moves.
// A seat without a person is played by the game itself, and by the same dice everywhere, so nobody has to send it. Who has gone or sleeps gets the same help.
//   const T = createTable({ rules, seed, seats: [{ id, bot }], mine, send(n, list), now })
//   T.state, T.log, T.act(move) -> true, T.heard(seat, n, list), T.left(seat), T.tick() -> true when something changed
import { hash, rng } from '../rules/rand.js';

export const THINK = { memory: 1000, four: 1000, cards: 1100 }, SLOW = 25000, GONE = 20000, TAIL = 8;
export function createTable({ rules, seed, seats, mine = 0, send = null, now = () => Date.now(), think = 1000 }) {
  let state = rules.start(seed, seats.length), since = now(), beat = now(), answered = 0; const log = [], heard = seats.map(() => now()), away = seats.map(s => !!s.bot);
  const redo = l => { const s = rules.start(seed, seats.length), ok = []; for (const m of l) { if (!rules.play(s, m)) break; ok.push(m); } state = s; log.length = 0; log.push(...ok); since = now(); };
  const put = m => { if (!rules.play(state, m)) return false; log.push(m); since = now(); return true; }, tell = (from = Math.max(0, log.length - TAIL)) => { if (send) { beat = now(); send(from, log.slice(from, from + 40)); } };
  const help = () => put(rules.bot(state, rng(hash(seed, log.length, 77))));
  return {
    get state() { return state; }, log, seats, mine, get since() { return since; }, away,
    act(m) { if (state.over || state.turn !== mine || !put(m)) return false; tell(); return true; },
    left(seat) { if (seat >= 0 && seat !== mine) away[seat] = true; },
    heard(seat, n, l) {
      if (seat < 0 || seat === mine) return false; heard[seat] = now(); const end = n + l.length; let changed = false;
      if (end < log.length) { if (now() - answered > 700) { answered = now(); tell(Math.max(0, Math.min(n, end))); } } // he is behind: here is the rest
      if (n > log.length) { tell(log.length); return false; } // we are behind: this says how far we are
      for (let i = 0; i < l.length; i++) { const at = n + i; if (at < log.length) { if (log[at] !== l[i]) { if (seat > mine) { tell(at); return changed; } redo([...log.slice(0, at), ...l.slice(i)]); return true; } } else if (put(l[i])) changed = true; else return changed; }
      return changed;
    },
    tick() {
      const t = now(); if (send && t - beat > 3000) tell(); if (state.over) return false; const q = state.turn, wait = t - since;
      if (q !== mine && send && !away[q] && t - heard[q] > GONE) away[q] = true; // nothing heard from him for a while; his moves count again as soon as they come
      if (away[q] ? wait > think * (state.open?.length ? 0.75 : 1) : send && wait > SLOW + (q === mine ? 0 : 1500)) { const ok = help(); if (ok && q === mine) tell(); return ok; } return false;
    },
  };
}
