// SMALL GAMES, the rules of LAST LANTERN: put a card of the same element or the same number on the pile; who has no cards left wins.
// 44 cards of our own: four elements with 1 to 7 and three signs each (rest: the next one waits; turn: the other way round; gift: two cards for the next one), and four rainbows (any element).
// A move: a card 0..43; a rainbow with the element you choose: 100 * (element + 1) + card; 99: take a card (and the turn goes on).
import { rng, shuffle } from '../../rules/rand.js';

export const ELEMENTS = ['fire', 'water', 'leaf', 'wind'], SIGNS = { 8: 'rest', 9: 'turn', 10: 'gift' }, DRAW = 99, HAND = 5, LONG = 140;
export const cardOf = c => (c >= 40 ? { el: -1, v: 11, sign: 'rainbow' } : { el: Math.floor(c / 10), v: c % 10 + 1, sign: SIGNS[c % 10 + 1] || null });
export function start(seed, seats = 3) {
  const s = { game: 'cards', seed, seats, deck: shuffle(rng(seed), [...Array(44).keys()]), hands: [], pile: [], el: 0, turn: 0, way: 1, n: 0, over: false, winner: -1, mixed: 0, last: null, score: Array(seats).fill(0) };
  for (let k = 0; k < seats; k++) s.hands.push(s.deck.splice(0, HAND));
  const i = s.deck.findIndex(c => !cardOf(c).sign); s.pile.push(...s.deck.splice(i, 1)); s.el = cardOf(s.pile[0]).el; // it begins with a plain number
  return s;
}
export const fits = (s, c) => { const k = cardOf(c), t = cardOf(s.pile[s.pile.length - 1]); return k.el < 0 || k.el === s.el || k.v === t.v && t.el >= 0; };
function take(s, who, n) {
  const got = []; for (let i = 0; i < n; i++) {
    if (!s.deck.length) { if (s.pile.length < 2) break; const top = s.pile.pop(); s.deck = shuffle(rng((s.seed + ++s.mixed * 7919) >>> 0), s.pile); s.pile = [top]; }
    const c = s.deck.pop(); s.hands[who].push(c); got.push(c);
  } return got;
}
const next = (s, k = 1) => (((s.turn + s.way * k) % s.seats) + s.seats) % s.seats;
function end(s, who) { s.over = true; s.winner = who; s.score = s.hands.map(h => h.length); }
export function play(s, m) {
  if (s.over || !Number.isInteger(m)) return false; const who = s.turn, hand = s.hands[who];
  if (m === DRAW) { const got = take(s, who, 1); s.last = { who, draw: got.length }; s.turn = next(s); }
  else {
    const el = Math.floor(m / 100) - 1, c = m % 100, k = cardOf(c), i = hand.indexOf(c); if (m < 0 || c > 43 || i < 0 || !fits(s, c) || (k.el < 0 ? el < 0 || el > 3 : el !== -1)) return false;
    hand.splice(i, 1); s.pile.push(c); s.el = k.el < 0 ? el : k.el; s.last = { who, card: c, el: s.el }; if (!hand.length) { s.n++; end(s, who); return true; }
    if (k.sign === 'turn') s.way = -s.way; const to = next(s);
    if (k.sign === 'gift') { s.last.to = to; take(s, to, 2); s.turn = next(s, 2); } else if (k.sign === 'rest' || k.sign === 'turn' && s.seats === 2) { s.last.to = to; s.turn = next(s, 2); } else s.turn = to;
  }
  if (++s.n >= LONG) { const l = s.hands.map(h => h.length), a = Math.min(...l); end(s, l.filter(v => v === a).length > 1 ? -1 : l.indexOf(a)); }
  return true;
}
export function bot(s, R) { // puts what fits; keeps a rainbow for later, and sometimes does not see a card
  const hand = s.hands[s.turn], can = hand.filter(c => fits(s, c)), plain = can.filter(c => c < 40 && R() < 0.86), c = plain.length ? plain[Math.floor(R() * plain.length)] : can.find(q => q >= 40);
  if (c == null) return can.length ? pack(can[0], hand) : DRAW; return pack(c, hand);
}
const pack = (c, hand) => { if (c < 40) return c; const n = [0, 0, 0, 0]; for (const q of hand) if (q < 40) n[cardOf(q).el]++; return (n.indexOf(Math.max(...n)) + 1) * 100 + c; };
export const best = s => s.winner;
