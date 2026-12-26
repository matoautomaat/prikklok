// SMALL GAMES, the rules of PAIRS: sixteen cards, eight animals, each of them twice. Turn two; the same: they are yours and you go on.
// Pure: the same seed and the same moves give the same table on every phone. A move is the number of a card.
//   const s = start(seed, seats)     play(s, move) -> true when it was allowed     s.turn, s.over, s.score     bot(s, R) -> a move
import { rng, shuffle } from '../../rules/rand.js';
import { SPECIES } from '../../rules/species.js';

export const PAIRS = 8;
export function start(seed, seats = 2) {
  const R = rng(seed), who = shuffle(R, SPECIES.map(s => s.id)).slice(0, PAIRS);
  return { game: 'memory', seats, cards: shuffle(R, [...who, ...who]), own: Array(PAIRS * 2).fill(-1), open: [], last: null, seen: [], turn: 0, score: Array(seats).fill(0), n: 0, flips: Array(seats).fill(0), over: false };
}
export function play(s, m) {
  if (s.over || !Number.isInteger(m) || m < 0 || m >= s.cards.length || s.own[m] >= 0 || s.open.includes(m)) return false;
  s.n++; s.flips[s.turn]++; s.open.push(m); s.seen = s.seen.filter(k => k !== m); s.seen.push(m); s.last = null;
  if (s.open.length < 2) return true;
  const [a, b] = s.open, hit = s.cards[a] === s.cards[b]; s.open = []; s.last = { a, b, hit, seat: s.turn };
  if (hit) { s.own[a] = s.own[b] = s.turn; s.score[s.turn]++; s.over = s.own.every(o => o >= 0); } else s.turn = (s.turn + 1) % s.seats;
  return true;
}
// It remembers only the last few cards somebody turned, and forgets one of them now and then: a child of eight wins from it.
export function bot(s, R, keep = 5) {
  const free = s.cards.map((_, i) => i).filter(i => s.own[i] < 0 && !s.open.includes(i)), know = s.seen.slice(-keep).filter(i => free.includes(i) && R() < 0.8);
  if (s.open.length) { const twin = know.find(i => s.cards[i] === s.cards[s.open[0]]); if (twin != null) return twin; const fresh = free.filter(i => !s.seen.includes(i)); return (fresh.length ? fresh : free)[Math.floor(R() * (fresh.length || free.length))]; }
  for (const i of know) if (know.some(k => k !== i && s.cards[k] === s.cards[i])) return i;
  const fresh = free.filter(i => !s.seen.includes(i)); return (fresh.length ? fresh : free)[Math.floor(R() * (fresh.length || free.length))];
}
export const best = s => { const m = Math.max(...s.score), l = s.score.filter(v => v === m); return l.length > 1 ? -1 : s.score.indexOf(m); }; // who won; -1 together
