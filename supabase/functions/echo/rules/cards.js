// BOARD GAMES: Last Lantern, our own card game for two to four at the round table. Lay a card of the same element or with the same sign as the one on the pile; who has no
// card left has lit the last lantern and wins. Pure rules, the same file on the phone and on the service; what every game of the table has: see boards.js, GAMES.
//   96 cards: four elements (fire, water, leaf, wind), each twice 1 to 8, rest, turn and gift; and eight without an element: four rainbows, four storms
//   rest: the next one waits · turn: the other way round (with two: you again) · gift: the next one takes two and waits · rainbow: you choose the element · storm: that, and the next one takes three and waits
//   a move: a card 0..95; a rainbow or storm with its element: 100 * (element + 1) + card; DRAW: take a card. If it fits you may lay it at once, else KEEP; GIVE gives up (with two)
//   S.h: the hands (nobody sees another one's: seen() leaves only how many), S.d: the cards still to take, S.p: the pile, S.e: the element now, S.t: who is to move, S.w: 1 or -1, S.k: the card just taken, S.a: what happened last
import { hash, rng, shuffle } from './rand.js';

export const SEATS = [2, 4], ENOUGH = 10, HAND = 7, DRAW = 990, KEEP = 991, GIVE = 32001, LONG = 260, ELEMENTS = ['fire', 'water', 'leaf', 'wind'], TOLD = 8; // TOLD: so many things that happened are remembered, to be shown one after the other
export const cardOf = c => (c >= 92 ? { el: -1, sign: 'storm' } : c >= 88 ? { el: -1, sign: 'rainbow' } : { el: Math.floor(c / 22), sign: ['1', '2', '3', '4', '5', '6', '7', '8', 'rest', 'turn', 'gift'][c % 11] });
const top = S => S.p[S.p.length - 1];
export const fits = (S, c) => { const k = cardOf(c), t = cardOf(top(S)); return k.el < 0 || k.el === S.e || t.el >= 0 && k.sign === t.sign; };

export function start(seed, seats = 2) {
  const d = shuffle(rng(hash('cards', seed)), [...Array(96).keys()]), S = { seed, c: seats, h: [], d, p: [], e: 0, t: 0, w: 1, n: 0, k: -1, m: 0, a: [], o: null };
  for (let i = 0; i < seats; i++) S.h.push(d.splice(0, HAND)); const i = d.findIndex(c => cardOf(c).sign < '9'); S.p.push(...d.splice(i, 1)); S.e = cardOf(S.p[0]).el; return S; // it begins with a plain number
}
export const turnOf = S => (S.o ? -1 : S.t);
const handOf = (S, seat) => (S.h ? S.h[seat] : S.me === seat ? S.hand : null) || [];
export function legal(S, seat = S.t) {
  if (S.o || seat !== S.t) return []; const l = S.k >= 0 ? [S.k] : handOf(S, seat), o = []; for (const c of l) if (fits(S, c)) { if (c < 88) o.push(c); else for (let e = 1; e < 5; e++) o.push(e * 100 + c); } o.push(S.k >= 0 ? KEEP : DRAW); return o;
}
function take(S, who, n) {
  const got = []; for (let i = 0; i < n; i++) { if (!S.d.length) { if (S.p.length < 2) break; const t = S.p.pop(); S.d = shuffle(rng(hash('again', S.seed, ++S.m)), S.p); S.p = [t]; } const c = S.d.pop(); S.h[who].push(c); got.push(c); } return got;
}
const next = (S, k = 1) => (((S.t + S.w * k) % S.c) + S.c) % S.c, tell = (S, q) => { S.a.push({ n: S.n, ...q }); if (S.a.length > TOLD) S.a.shift(); };
export function play(S, seat, m) {
  if (S.o || !Number.isInteger(m)) return false; if (m === GIVE) { if (S.c !== 2 || (seat !== 0 && seat !== 1)) return false; S.o = { win: 1 - seat, why: 'gave' }; return true; }
  if (seat !== S.t || !legal(S, seat).includes(m)) return false;
  if (m === DRAW) { const got = take(S, seat, 1); S.n++; if (got.length && fits(S, got[0])) { S.k = got[0]; tell(S, { s: seat, d: 1 }); return true; } tell(S, { s: seat, d: got.length }); S.t = next(S); }
  else if (m === KEEP) { S.n++; S.k = -1; S.t = next(S); }
  else {
    const c = m % 100, k = cardOf(c); S.h[seat].splice(S.h[seat].indexOf(c), 1); S.p.push(c); S.k = -1; S.e = k.el < 0 ? Math.floor(m / 100) - 1 : k.el; S.n++; const q = { s: seat, c, e: S.e, l: S.h[seat].length }; if (!S.h[seat].length) { tell(S, q); S.o = { win: seat, why: 'lantern' }; return true; }
    if (k.sign === 'turn') S.w = -S.w; const to = next(S); if (k.sign === 'gift' || k.sign === 'storm') { q.to = to; q.g = take(S, to, k.sign === 'gift' ? 2 : 3).length; S.t = next(S, 2); } else if (k.sign === 'rest' || k.sign === 'turn' && S.c === 2) { q.to = to; S.t = next(S, 2); } else S.t = to; tell(S, q);
  }
  if (S.n >= LONG) { const l = S.h.map(h => h.length), a = Math.min(...l); S.o = { win: l.filter(v => v === a).length > 1 ? -1 : l.indexOf(a), why: 'long' }; } return true;
}
// what one of us may see: his own cards, of the others how many, never what is still to come (nor the number it was shuffled with). seat -1: who only looks on
export const seen = (S, seat) => (S.h ? { c: S.c, me: seat, hand: seat >= 0 ? S.h[seat].slice() : [], left: S.h.map(h => h.length), deck: S.d.length, p: S.p.slice(-3), e: S.e, t: S.t, w: S.w, n: S.n, k: seat === S.t ? S.k : S.k >= 0 ? -2 : -1, a: structuredClone(S.a), o: S.o } : S);

// ---- the computer knows its own cards and how many the others have, no more. calm: whatever fits; clever: keeps rainbows, gets rid of many of one element; strong: also stops who is nearly done and changes to what it has most of
export function bot(S, seat, lv, seed) {
  const R = rng(hash('cards', seed, S.n, seat)), l = legal(S, seat), hand = handOf(S, seat), many = [0, 0, 0, 0]; for (const c of hand) if (c < 88) many[cardOf(c).el]++; const can = l.filter(m => m < DRAW); if (!can.length) return l[0];
  const nextLeft = (S.h ? S.h[next(S)].length : S.left[next(S)]), rest = hand.length; let best = can[0], v = -1e9;
  for (const m of can) { const k = cardOf(m % 100), e = k.el < 0 ? Math.floor(m / 100) - 1 : k.el; let q = R() * [9, 2.5, .4][lv]; if (lv) { q += many[e] * .8 - (k.el < 0 ? 4 : 0); const hit = ['gift', 'storm', 'rest'].includes(k.sign) || k.sign === 'turn' && S.c === 2; if (lv === 2) { if (nextLeft <= 2) q += hit ? 9 : 0; else if (hit) q += S.c === 2 ? 1.6 : -.5; if (k.sign === 'storm' && nextLeft <= 2) q += 4; if (k.el < 0 && rest <= 2) q += 8; if (k.sign >= '1' && k.sign <= '8') q += .6 * hand.filter(c => c !== m && cardOf(c).sign === k.sign).length; } } if (q > v) { v = q; best = m; } }
  return best;
}
