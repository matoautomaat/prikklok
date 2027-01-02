// BOARD GAMES: the stone tables in the parks, as the service keeps them. The phone says what it wants to do; here stands the game itself, so a move that is not
// one does nothing, hidden cards stay hidden and who won is never the word of a phone. core.js brings it for the action `board`.
//   board { do: 'open', g, n, lv }   I sit down at an empty table; n: how many of us at most, the rest the computer, lv: how strong that is     -> { table }
//   board { do: 'join', id }         I take the other stool            board { do: 'go', id }   we begin with who is here (a game for more than two)
//   board { do: 'move', id, n, m }   my move m, as move number n: too late or twice does nothing and you get the table as it is
//   board { do: 'look', id }         how it stands; without an id: the game I was in. Who looks is there; who is not seen for AWAY has gone
//   board { do: 'leave', id }        I get up: the game is over and nobody lost            board { do: 'again', id }   once more, the other way round
//   board { do: 'solo', g, lv, n }   against the computer on the phone: only a ticket -> { solo: { id, g, lv, n, seed, me } }
//   board { do: 'done', id, l }      how that went, move by move: played again here before it counts
// A finished game, won or lost, is worth a little experience, at most MANY times in EVERY. There is nothing else to get.
// What a game file has: SEATS [least, most], ENOUGH (moves of a real game), start(seed, seats), turnOf(S), legal(S, seat), play(S, seat, m), seen(S, seat), bot(S, seat, lv, seed); S.n moves, S.o null or { win: seat or -1, why }
import { hash, rng } from './rand.js';
import { gain } from './hero.js';
import * as chess from './chess.js';
import * as four from './four.js';
import * as cards from './cards.js';
import * as moon from './moon.js';

export const GAMES = { chess, four, cards, moon }; // another game is one more line here
export const AWAY = 100e3, XP = 18, MANY = 3, EVERY = 20 * 36e5, LEAST = 60e3, KEEP = 2 * 864e5; // LEAST: so long a game takes at least before it is worth something; KEEP: when a table is swept
const isId = v => typeof v === 'string' && /^[a-z]{8}$/.test(v), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const idOf = roll => Array.from({ length: 8 }, () => String.fromCharCode(97 + Math.min(25, Math.floor(roll() * 26)))).join('');
const seedOf = roll => Math.floor(roll() * 4294967296) >>> 0;

export function view(T, staff) { // what one of us may see of it: never who somebody is, only whether he is there
  const me = T.seats.findIndex(q => q.staff === staff && !q.gone), S = T.S;
  return { id: T.id, g: T.g, me, open: !S, want: T.want, seats: T.seats.map(q => (q.bot !== undefined ? { bot: q.bot } : q.gone ? { gone: true } : { on: true })), n: S?.n ?? 0, ...(S && { s: GAMES[T.g].seen(S, me) }), o: T.o ?? S?.o ?? null, ...(T.next && { next: T.next }) };
}
const over = T => T.o ?? T.S?.o ?? null;
function robots(T) { const G = GAMES[T.g]; for (let i = 0; i < 200 && !over(T); i++) { const s = G.turnOf(T.S), q = T.seats[s]; if (!q || q.bot === undefined) return; if (!G.play(T.S, s, G.bot(T.S, s, q.bot, T.seed))) { T.o = { win: -1, why: 'stuck' }; return; } } }
function begin(T, x) {
  const G = GAMES[T.g]; while (T.seats.length < Math.max(G.SEATS[0], T.want)) T.seats.push({ bot: T.lv }); T.seed = seedOf(x.roll); T.at = x.now;
  if (T.side !== undefined ? T.seats[T.side].staff !== T.by : x.roll() < .5) T.seats.reverse(); T.S = G.start(T.seed, T.seats.length); robots(T);
}
function out(T, i, why) { // somebody goes: with two it is over, with more the computer takes the cards
  const q = T.seats[i]; if (!T.S) { T.seats.splice(i, 1); if (!T.seats.length) T.o = { win: -1, why }; return; } if (over(T)) return; const left = T.seats.filter((s, k) => k !== i && s.staff && !s.gone).length;
  if (GAMES[T.g].SEATS[1] > 2 && left) { T.seats[i] = { bot: 1, was: q.staff }; robots(T); } else { q.gone = true; T.o = { win: -1, why }; }
}
function sweep(T, now, me) { if (over(T)) return; for (let i = T.seats.length - 1; i >= 0; i--) { const q = T.seats[i]; if (q.staff && !q.gone && q.staff !== me && now - q.seen > AWAY) out(T, i, 'away'); } }

export function reward(p, now) { // is there still something to get? It counts here
  const b = p.boards ??= {}; b.got = (b.got ?? []).filter(t => now - t < EVERY && t <= now); if (!p.hero || b.got.length >= MANY) return 0; b.got.push(now); return XP;
}
const earn = (x, res) => { const n = reward(x.p, x.now); if (n) { Object.assign(res, gain(x.p.hero, n), { heroXP: n }); x.part('hero'); } return res; };
function tell(x, T, res = {}) { // my answer; and if it is over, what it was worth to me: once
  const me = T.seats.find(q => q.staff === x.staff); if (me) me.seen = x.now; const o = over(T), b = x.p.boards ??= {};
  if (o && b.on === T.id) { delete b.on; if (me && !me.gone && !me.paid && T.S && T.S.n >= GAMES[T.g].ENOUGH && x.now - T.at >= LEAST) { me.paid = true; earn(x, res); } } return { ...res, table: view(T, x.staff) };
}
async function leaveOld(x, not) { const b = x.p.boards ??= {}; if (!b.on || b.on === not) return; const T = await x.t.board(b.on); delete b.on; if (!T || over(T)) return; const i = T.seats.findIndex(q => q.staff === x.staff && !q.gone); if (i >= 0) { out(T, i, 'left'); await x.t.saveBoard(T, x.now); } }

export async function goBoard(x, no) {
  const { args: a, p, t, now, staff } = x, b = p.boards ??= {}, G = Object.hasOwn(GAMES, a.g) ? GAMES[a.g] : null, lv = a.lv ?? 1;
  const mine = T => T.seats.findIndex(q => q.staff === staff && !q.gone), fetch = async id => { if (!isId(id)) no('bad'); const T = await t.board(id); if (!T) no('gone'); sweep(T, now, staff); return T; };
  switch (a.do) {
    case 'solo': { if (!G || !int(lv, 0, 2) || !int(a.n ?? G.SEATS[0], ...G.SEATS)) no('bad'); const n = a.n ?? G.SEATS[0], seed = seedOf(x.roll); const mine = (b.solos ??= {})[a.g] = { id: idOf(x.roll), g: a.g, lv, n, seed, me: n > 2 ? 0 : x.roll() < .5 ? 0 : 1, at: now }; const { at, ...s } = mine; return { solo: s }; }
    case 'done': { const q = Object.values(b.solos ?? {}).find(s => s.id === a.id); if (!q) no('gone'); const S = replay(q, a.l); if (!S) no('bad'); delete b.solos[q.g]; return S.n >= GAMES[q.g].ENOUGH && now - q.at >= LEAST ? earn(x, { o: S.o }) : { o: S.o }; }
    case 'open': {
      if (!G || !int(lv, 0, 2) || !int(a.n ?? G.SEATS[0], ...G.SEATS)) no('bad'); await leaveOld(x); await t.sweepBoards?.(now - KEEP);
      const T = { id: idOf(x.roll), g: a.g, want: a.n ?? G.SEATS[0], lv, by: staff, at: now, seats: [{ staff, seen: now }], S: null }; b.on = T.id; await t.saveBoard(T, now); return { table: view(T, staff) };
    }
    case 'join': {
      const T = await fetch(a.id); if (mine(T) < 0) { if (over(T)) no('gone'); if (T.S || T.seats.length >= T.want) no('full'); await leaveOld(x, T.id); T.seats.push({ staff, seen: now }); b.on = T.id; if (T.seats.length === T.want) begin(T, x); }
      const r = tell(x, T); await t.saveBoard(T, now); return r;
    }
    case 'go': { const T = await fetch(a.id); if (mine(T) < 0) no('not_yours'); if (!T.S && !over(T) && GAMES[T.g].SEATS[1] > 2) begin(T, x); const r = tell(x, T); await t.saveBoard(T, now); return r; }
    case 'move': {
      const T = await fetch(a.id), i = mine(T); if (i < 0) no('not_yours'); let bad = false;
      if (T.S && !over(T) && a.n === T.S.n) { if (!Number.isInteger(a.m) || !GAMES[T.g].play(T.S, i, a.m)) bad = true; else robots(T); } const r = tell(x, T, bad ? { wrong: true } : {}); await t.saveBoard(T, now); return r;
    }
    case 'look': { const id = a.id ?? b.on; if (!id) return { table: null }; if (!isId(id)) no('bad'); const T = await t.board(id); if (!T) { if (b.on === id) delete b.on; return { table: null }; } sweep(T, now, staff); const r = tell(x, T); await t.saveBoard(T, now); return r; }
    case 'leave': { const T = await fetch(a.id), i = mine(T); if (b.on === T.id) delete b.on; if (i >= 0) { const r = over(T) ? tell(x, T) : (out(T, i, 'left'), { table: view(T, staff) }); await t.saveBoard(T, now); return r; } return { table: view(T, staff) }; }
    case 'again': {
      const T = await fetch(a.id), i = mine(T); if (i < 0) no('not_yours'); if (!over(T)) no('not_now'); if (T.next) { const N = await t.board(T.next); if (N && !over(N)) return goBoard({ ...x, args: { do: 'join', id: T.next } }, no); }
      const N = { id: idOf(x.roll), g: T.g, want: T.want, lv: T.lv, by: staff, at: now, seats: [{ staff, seen: now }], S: null, ...(T.want === 2 && { side: 1 - i }) }; T.next = N.id; b.on = N.id; await t.saveBoard(T, now); await t.saveBoard(N, now); return { table: view(N, staff) };
    }
    default: no('bad');
  }
}

// A game against the computer, played again from its ticket: every move a real one, to the end, and the moves of the computer were its own. Three of those are looked
// at, chosen by the ticket: all of them would take the service seconds. There is nothing to win with it: won or lost is worth the same.
export function replay(q, l) {
  const G = GAMES[q.g]; if (!Array.isArray(l) || l.length > 1200 || !l.every(m => Number.isInteger(m))) return null; const S = G.start(q.seed, q.n), his = [], R = rng(hash(q.id, 'look')); let n = 0;
  const T = G.start(q.seed, q.n); for (const m of l) { const s = G.turnOf(T); if (s < 0) return null; if (s !== q.me) his.push(n); if (!G.play(T, s, m)) return null; n++; } if (!T.o) return null;
  const look = new Set(Array.from({ length: 3 }, () => his[Math.floor(R() * his.length)])); n = 0; for (const m of l) { const s = G.turnOf(S); if (look.has(n++) && G.bot(S, s, q.lv, q.seed) !== m) return null; G.play(S, s, m); } return T;
}
