// SMALL GAMES: the words two phones say to each other for a game (together.js sends them, friends.js opens the door). Nothing else gets through,
// nothing in them is worth anything: who won is only shown, never written down for a prize.
//   { k: 'ask', id, to, g, v }   will you play        { k: 'in' | 'no' | 'c', id } (c: I am still choosing, wait for me)        { k: 'go', id, g, v, seed, ids, at }   it begins at this common time
//   { k: 'q', id, d }  the kitchen game that was here until 26-12-2026: an old open page may still send it. It is let through and nobody answers it
//   { k: 't' | 'b' | 'm' | 'w', id, … }  table tennis: I am here, my stroke, I missed, there I walk (ball/duo.js)
//   { k: 'u', id, g, s, c, i, n, o, b }  a stone table in the park (echo/tables): I sit at table s on stool c as player i, move n; o 0 playing 1 open 2 against the computer 3 gone; b what it looks like
//   { k: 'l', id, n, l }  the moves from number n     { k: 'p', id, s, u, h }  where I drive     { k: 'd', id, s }  my result     { k: 'x', id }  I leave
import { volleyWord } from './volley_word.js'; // { k: 'v', id, w }: the match over the net at Coral Beach
export const KEYS = ['memory', 'four', 'cards', 'race', 'bell', 'wake', 'party', 'steamer', 'pond', 'fizz', 'sleep', 'wok', 'cloud', 'photo', 'count', 'pearl', 'ride', 'night', 'tiles', 'duck', 'train', 'cups', 'climb', 'sky']; // climb: the race to the sky castle (echo/race_mates.js); { k: 'p', id, s, u: 0, h } says there how far up somebody is, h 1: he falls
// PARTY PLAZA (echo/party/match.js):  { k: 'i', id, r, t, x, y, h, n, c }  my thumb     { k: 's', id, r, b, t, m, n, d }  how it is, from the phone that decides     { k: 'n', id, r, g, seed, at, q, c }  the next round
const obj = v => v && typeof v === 'object' && !Array.isArray(v), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, num = (v, a, b) => typeof v === 'number' && v >= a && v <= b, who = v => typeof v === 'string' && /^[a-z0-9]{4,16}$/.test(v);
const four = (l, most) => Array.isArray(l) && l.length > 0 && l.length < 5 && l.every(v => int(v, 0, most));
export function gameWord(m) {
  if (!obj(m) || typeof m.id !== 'string' || !/^[a-z]{8}$/.test(m.id)) return null; const { k, id } = m, what = KEYS.includes(m.g) && int(m.v, 0, 9);
  if (k === 'in' || k === 'no' || k === 'x' || k === 'c') return { k, id };
  if (k === 'ask') return what && who(m.to) ? { k, id, to: m.to, g: m.g, v: m.v } : null;
  if (k === 'go') return what && int(m.seed, 0, 4294967295) && num(m.at, 0, 1e14) && Array.isArray(m.ids) && m.ids.length > 1 && m.ids.length < 5 && m.ids.every(who) && new Set(m.ids).size === m.ids.length ? { k, id, g: m.g, v: m.v, seed: m.seed, ids: m.ids.slice(), at: m.at } : null;
  if (k === 'l') return int(m.n, 0, 400) && Array.isArray(m.l) && m.l.length < 41 && m.l.every(q => int(q, 0, 999)) ? { k, id, n: m.n, l: m.l.slice() } : null;
  if (k === 'p') return num(m.s, 0, 9999) && num(m.u, -20, 20) && num(m.h, -4, 4) ? { k, id, s: m.s, u: m.u, h: m.h } : null;
  if (k === 'q') return typeof m.d === 'string' && /^[\x20-\x7e]{2,1600}$/.test(m.d) ? { k, id, d: m.d } : null;
  const by = q => (int(q.o, 1, 6) ? { o: q.o } : {}); /* o: against whom of the restaurant I play, and whose stroke it is, for who looks on */ const two = Array.isArray(m.s) && m.s.length === 2 && m.s.every(q => int(q, 0, 99)) && int(m.g, 0, 999); // table tennis (ball/duo.js)
  if (k === 't') return two && int(m.e, 0, 1) ? { k, id, e: m.e, g: m.g, s: m.s.slice() } : null; if (k === 'm') return two ? { k, id, g: m.g, s: m.s.slice(), ...by(m) } : null;
  if (k === 'b') return two && Array.isArray(m.w) && m.w.length === 10 && m.w.every(q => int(q, -9999, 9999)) ? { k, id, w: m.w.slice(), g: m.g, s: m.s.slice(), ...by(m) } : null;
  if (k === 'w') return int(m.x, -250, 250) && int(m.f, -450, -140) ? { k, id, x: m.x, f: m.f } : null;
  if (k === 'i') return int(m.r, 1, 999) && int(m.t, 0, 9999) && num(m.x, -3, 3) && num(m.y, -3, 3) && int(m.h, 0, 1) && int(m.n, 0, 999) && int(m.c, -1, 99) ? { k, id, r: m.r, t: m.t, x: m.x, y: m.y, h: m.h, n: m.n, c: m.c } : null;
  if (k === 's') return int(m.r, 1, 999) && int(m.b, 0, 99) && int(m.t, 0, 9999) && int(m.m, 0, 15) && four(m.n, 1e6) && typeof m.d === 'string' && /^[\x20-\x7e]{2,1600}$/.test(m.d) ? { k, id, r: m.r, b: m.b, t: m.t, m: m.m, n: m.n.slice(), d: m.d } : null;
  if (k === 'n') return KEYS.includes(m.g) && int(m.r, 1, 999) && int(m.q, 0, 1) && int(m.seed, 0, 4294967295) && num(m.at, 0, 1e14) && four(m.c, 999) ? { k, id, r: m.r, g: m.g, q: m.q, seed: m.seed, at: m.at, c: m.c.slice() } : null;
  if (k === 'y') return id === 'snstones' && int(m.n, 0, 1) && int(m.r, 0, 2) && int(m.g, 0, 9) && int(m.s, -1, 4) ? { k, id, n: m.n, r: m.r, g: m.g, s: m.s } : null; // the singing stones (snow/wood.js): line r, note g, stone s; s -1: listen
  if (k === 'v') { const w = volleyWord(m.w); return w && { k, id, w }; }
  if (k === 'z') return int(m.e, 4, 6) && int(m.to, -1, 3) ? { k, id, e: m.e, to: m.to } : null; // the ring race (echo/skyrace): a parcel, what was in it, and whom it reaches
  if (k === 'u') return ['chess', 'four', 'cards', 'moon'].includes(m.g) && int(m.s, 0, 2) && int(m.c, 0, 4) && int(m.i, -1, 4) && int(m.n, 0, 1200) && int(m.o, 0, 3) && typeof m.b === 'string' && /^[\x20-\x7e]{0,200}$/.test(m.b) ? { k, id, g: m.g, s: m.s, c: m.c, i: m.i, n: m.n, o: m.o, b: m.b } : null;
  if (k === 'f') return id === 'fishrods' && int(m.s, 0, 6) && int(m.x, -20000, 20000) && int(m.y, -5000, 15000) && int(m.z, -20000, 20000) && int(m.f, -1, 99) ? { k, id, s: m.s, x: m.x, y: m.y, z: m.z, f: m.f } : null; // somebody fishes (echo/fishing/mates.js): what the float does, where (in tenths of a metre), which fish
  if (k === 'd') return num(m.s, 0, 9999) ? { k, id, s: m.s } : null;
  return null;
}
