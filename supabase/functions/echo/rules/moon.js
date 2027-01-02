// BOARD GAMES: The Missing Moon Lamp, our own mystery for two to five at the round table. On the evening of the lantern feast the moon lamp is gone from its hook. Who took it, where is it
// hidden, and with what was it lifted down? One card of each kind lies under the cloth; the rest is dealt. Ask, see who shows you a card, and say it when you know. Pure rules; what every game has: see boards.js.
//   19 cards: 0..5 who, 6..12 where, 13..18 with what. What cannot be dealt evenly lies open.
//   a move: an ask, or ASK_ + the same number: to say it: who + 6 * where + 42 * what; END: my turn is over (after an ask); GIVE gives up (with two)
//   you ask in another room than the last time. The others look one after the other, and the first who has one of the three shows it, to you alone (the same one again if you saw it before)
//   who says it wrong asks no more, but still shows his cards
//   S.x: under the cloth, S.h: the hands, S.b: open, S.t: who is to move, S.k: 1 when he has asked, S.f: who said it wrong, S.at: where everybody asked last, S.l: every ask { n, s, q: [who, where, what], by, c }
import { hash, rng, shuffle } from './rand.js';

export const SEATS = [2, 5], ENOUGH = 8, SAY = 300, END = 999, GIVE = 32001, LONG = 320;
export const WHO = ['marlo', 'ginger', 'tansy', 'moth', 'basalt', 'fennel'], WHERE = ['tearoom', 'noodles', 'boathouse', 'startower', 'scrolls', 'moongarden', 'bathhouse'], WHAT = ['rod', 'umbrella', 'kite', 'ladder', 'ladle', 'broom'];
export const CARDS = [...WHO, ...WHERE, ...WHAT], KIND = c => (c < 6 ? 0 : c < 13 ? 1 : 2), ROW = [[0, 6], [6, 13], [13, 19]];
export const pack = q => q[0] + 6 * (q[1] - 6) + 42 * (q[2] - 13), unpack = m => [m % 6, 6 + Math.floor(m / 6) % 7, 13 + Math.floor(m / 42)];

export function start(seed, seats = 3) {
  const R = rng(hash('moon', seed)), x = ROW.map(([a, b]) => a + Math.floor(R() * (b - a))), d = shuffle(R, [...Array(19).keys()].filter(c => !x.includes(c))), each = Math.floor(16 / seats), h = []; for (let i = 0; i < seats; i++) h.push(d.splice(0, each).sort((a, b) => a - b));
  return { seed, c: seats, x, h, b: d, t: 0, k: 0, n: 0, f: Array(seats).fill(0), at: Array(seats).fill(-1), l: [], w: null, o: null };
}
export const turnOf = S => (S.o ? -1 : S.t);
export function can(S, seat, m) {
  if (S.o || seat !== S.t || !Number.isInteger(m)) return false; if (m === END) return S.k === 1; if (m >= SAY) return m < SAY + 252; return m >= 0 && m < 252 && S.k === 0 && unpack(m)[1] !== S.at[seat];
}
export function legal(S, seat = S.t) { const l = []; if (can(S, seat, END)) l.push(END); for (let m = 0; m < 252; m++) { if (can(S, seat, m)) l.push(m); if (can(S, seat, SAY + m)) l.push(SAY + m); } return l; }
function on(S) { S.k = 0; for (let i = 1; i <= S.c; i++) { const s = (S.t + i) % S.c; if (!S.f[s]) { S.t = s; return; } } S.o = { win: -1, why: 'riddle' }; }
export function play(S, seat, m) {
  if (S.o) return false; if (m === GIVE) { if (S.c !== 2 || (seat !== 0 && seat !== 1)) return false; S.o = { win: 1 - seat, why: 'gave' }; return true; } if (!can(S, seat, m)) return false; S.n++;
  if (m === END) on(S);
  else if (m >= SAY) { const q = unpack(m - SAY); S.w = { n: S.n, s: seat, q }; if (q.every((c, i) => c === S.x[i])) { S.o = { win: seat, why: 'found' }; return true; } S.f[seat] = 1; on(S); }
  else {
    const q = unpack(m), e = { n: S.n, s: seat, q, by: -1, c: -1 }; S.at[seat] = q[1]; S.k = 1;
    for (let i = 1; i < S.c && e.by < 0; i++) { const s = (seat + i) % S.c, has = q.filter(c => S.h[s].includes(c)); if (has.length) { e.by = s; const old = has.find(c => S.l.some(a => a.s === seat && a.c === c)); e.c = old ?? has[hash('shows', S.seed, S.n) % has.length]; } } S.l.push(e);
  }
  if (S.n >= LONG && !S.o) S.o = { win: -1, why: 'riddle' }; return true;
}
// what one of us may see: his own cards, and which card was shown only if he saw it or showed it himself. When it is over everybody hears how it was
export const seen = (S, seat) => (S.h ? { c: S.c, me: seat, hand: seat >= 0 ? S.h[seat].slice() : [], left: S.h.map(h => h.length), b: S.b.slice(), t: S.t, k: S.k, n: S.n, f: S.f.slice(), at: S.at.slice(), l: S.l.map(e => ({ ...e, c: seat >= 0 && (e.s === seat || e.by === seat) ? e.c : e.by < 0 ? -1 : -2 })), w: S.w, o: S.o, ...(S.o && { x: S.x.slice() }) } : S);

// ---- thinking it out. P[card]: a bit for everybody who may have it, and bit c: under the cloth. lv 0: only what I saw; 1: also who had nothing to show; 2: also what must be, from all that was asked
export function know(v, lv = 2) {
  const all = (1 << (v.c + 1)) - 1, cloth = 1 << v.c, P = Array(19).fill(all), no = (c, bits) => { const was = P[c]; P[c] &= ~bits; return P[c] !== was; }, is = (c, bit) => { const was = P[c]; P[c] = bit; return P[c] !== was; };
  for (let c = 0; c < 19; c++) { if (v.hand.includes(c)) P[c] = 1 << v.me; else if (v.b.includes(c)) P[c] = 0; else if (v.me >= 0) no(c, 1 << v.me); }
  for (const e of v.l) { if (e.c >= 0 && e.by >= 0) P[e.c] = 1 << e.by; if (lv > 0 || e.s === v.me) for (let i = 1; i < v.c; i++) { const s = (e.s + i) % v.c; if (s === e.by) break; for (const c of e.q) no(c, 1 << s); } }
  for (let more = true, n = 0; more && n < 40; n++) {
    more = false; for (const [a, b] of ROW) { const l = []; for (let c = a; c < b; c++) if (P[c] & cloth) l.push(c); const sure = l.find(c => P[c] === cloth); if (sure !== undefined) { for (const c of l) if (c !== sure && no(c, cloth)) more = true; } else if (l.length === 1 && is(l[0], cloth)) more = true; }
    if (lv < 2) continue; for (const e of v.l) if (e.by >= 0) { const l = e.q.filter(c => P[c] & (1 << e.by)); if (l.length === 1 && is(l[0], 1 << e.by)) more = true; }
    for (let s = 0; s < v.c; s++) { const bit = 1 << s, sure = [], may = []; for (let c = 0; c < 19; c++) { if (P[c] === bit) sure.push(c); else if (P[c] & bit) may.push(c); } if (!may.length) continue; if (sure.length === v.left[s]) { for (const c of may) if (no(c, bit)) more = true; } else if (sure.length + may.length === v.left[s]) for (const c of may) if (is(c, bit)) more = true; }
  }
  return { P, cloth, left: ROW.map(([a, b]) => { const l = []; for (let c = a; c < b; c++) if (P[c] & cloth) l.push(c); return l; }) };
}
export function bot(S, seat, lv, seed) { // it thinks only with what it may see
  const v = seen(S, seat), R = rng(hash('moon', seed, v.n, seat)), K = know(v, lv), of = l => l[Math.floor(R() * l.length)]; if (K.left.every(l => l.length === 1) && (lv || v.k === 0 || R() < .5)) return SAY + pack(K.left.map(l => l[0])); if (v.k) return END;
  const q = ROW.map(([a, b], i) => { const all = []; for (let c = a; c < b; c++) if (i !== 1 || c !== v.at[seat]) all.push(c); const open = all.filter(c => K.left[i].includes(c) && K.P[c] !== K.cloth), mine = all.filter(c => v.hand.includes(c)), safe = all.filter(c => K.P[c] === K.cloth);
    if (R() < [.45, .2, 0][lv]) return of(all); if (open.length) return of(open); return of(lv === 2 && safe.length ? safe : mine.length ? mine : all); });
  if (lv === 2) { const wide = [0, 1, 2].filter(i => K.left[i].length > 1); if (wide.length > 1 && R() < .5) { const i = of(wide), [a, b] = ROW[i], mine = []; for (let c = a; c < b; c++) if (v.hand.includes(c) && c !== v.at[seat]) mine.push(c); if (mine.length) q[i] = of(mine); } } return pack(q);
}
