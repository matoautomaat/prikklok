// WOLKENTUIN, playing together: who is in the game now, and in which land. Only first names, only people with "Samen spelen" on, only while they play; nothing is
// kept anywhere. It is one more channel, for all lands together, on which everybody says a few words every half minute (more people: less often).
//   const M = createList({ ask, line, me, here, on, T })     ask, line, T: as for createTogether; me() -> { look, doing }; on: () => {} when the list changed
//     M.list -> [{ id, name, who, here, doing }] the others, by name      M.told()  what you do changed: say it soon      M.close()
// `p` is the mark of the person, as in together.js: only to know who of your guests is here (echo/invite.js). It proves nothing.
// Names and lands are checked here; a page that does not know this channel simply is not in the list.
import { cleanName, createFlood, topicOf, web } from './together.js';
export const EVERY = 30000, ALL = 'friends', MOST_LIST = 40; const BUDGET_LIST = 4, BYE = 5000; // ms between two signs of life, the name of the channel, people at most, messages a second for everybody together; ms after a goodbye (anybody can write one) until somebody is out of the list
const WHO = ['lan', 'bo', 'xin', 'asami', 'masker'], ID = /^[a-z0-9]{8,12}$/, LAND = /^[a-z]{2,16}$/, WORD = /^[a-z][a-z0-9_.-]{0,23}$/i;
export const every = n => Math.max(EVERY, Math.round(1000 * n * n / BUDGET_LIST));
export function createList({ ask, line, me = () => ({}), here, on = () => {}, T = web }) {
  const people = new Map(), id = Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(T.random() * 36)]).join(''); let L = null, room_ = null, name = '?', shut = false, timer = null, day = null, back = null, misses = 0, spoke = -1e9, good = 0, met = false, mark = null, hang = null; const flood = createFlood(MOST_LIST), gone = P => { T.clearTimeout(P.bye); return people.get(P.id) === P && people.delete(P.id); }, empty = () => { for (const P of [...people.values()]) gone(P); };
  const changed = () => { try { on(); } catch (e) { console.error('friends', e); } }, room = () => people.size + 1;
  function say(a = 0) { if (shut) return; T.clearTimeout(timer); if (L?.up) { const m = me() || {}; if (L.send('p', { i: id, ...(mark ? { p: mark } : {}), n: name, h: here, w: WHO.includes(m.look?.who) ? m.look.who : 'lan', d: WORD.test(m.doing || '') ? m.doing : '', a })) spoke = T.now(); } timer = T.setTimeout(() => { tidy(); say(); }, every(room()) * (0.9 + 0.2 * T.random())); }
  function tidy() { let n = 0; for (const P of [...people.values()]) if (T.now() - P.heard > every(room()) * 3.3) { gone(P); n++; } if (n) changed(); }
  function hear(k, m) {
    if (shut || typeof m?.i !== 'string' || !ID.test(m.i) || m.i === id || flood.loud(m.i, T.now())) return; const was = people.get(m.i); if (k === 'b') { if (was && was.bye == null) was.bye = T.setTimeout(() => { if (gone(was)) changed(); }, BYE); return; } if (k !== 'p' || typeof m.h !== 'string' || !LAND.test(m.h)) return;
    if (!was) { if (!flood.fresh(T.now())) return; for (const q of [...people.values()]) if (q.bye != null && q.name === cleanName(m.n)) gone(q); /* he loaded the page again or sailed on: one line, not two */ if (people.size >= MOST_LIST) gone([...people.values()].reduce((a, b) => ((b.bye != null) - (a.bye != null) || a.heard - b.heard) > 0 ? b : a)); /* first who said goodbye, then who was silent longest */ } else T.clearTimeout(was.bye);
    const P = { id: m.i, mark: typeof m.p === 'string' && ID.test(m.p) ? m.p : null, name: cleanName(m.n), who: WHO.includes(m.w) ? m.w : 'lan', here: m.h, doing: typeof m.d === 'string' && WORD.test(m.d) ? m.d : '', heard: T.now() }; people.set(P.id, P);
    if (!was || was.here !== P.here || was.name !== P.name || was.doing !== P.doing) changed(); if (m.a === 1) soon(300 + 2500 * T.random());
  }
  const soon = ms => { if (back != null) return; back = T.setTimeout(() => { back = null; say(); }, Math.max(ms, spoke + 5000 - T.now())); }; // one answer for everybody who came in at once
  async function begin() {
    let a = null; try { a = await (met ? Promise.race([ask(), new Promise((_, no) => { hang = T.setTimeout(() => no(Error('network')), 20000); })]) : ask()); T.clearTimeout(hang); } catch (e) { T.clearTimeout(hang); if (L && (e?.code === 'auth' || T.now() >= good)) { L.send('b', { i: id }); L.close(); L = room_ = null; empty(); changed(); } /* GUESTS: taken out, or the name of the room is too old and nobody says the next one: out of it, and on asking */ if (!shut && (misses < 6 || met && e?.code !== 'auth')) day = T.setTimeout(begin, Math.min(300000, 15000 * 2 ** misses++)); return; } if (shut) return; const topic = topicOf(a?.room, ALL); if (!topic) return; misses = 0; met = true; name = cleanName(a.name); mark = typeof a.who === 'string' && ID.test(a.who) ? a.who : null;
    if (!L || topic !== room_) { room_ = topic; L?.send('b', { i: id }); L?.close(); empty(); L = line({ topic, msg: hear, up: v => { if (v && !shut) say(1); } }); } /* GUESTS ask every few minutes: the same room stays */ const left = Number(a.until) - Number(a.now); good = T.now() + (left > 0 ? left : 0); day = T.setTimeout(begin, Math.min(864e5, Math.max(60000, Number.isFinite(left) ? left : 0)) + 2000 + 20000 * T.random());
  }
  begin();
  return { id, get list() { return [...people.values()].sort((a, b) => a.name.localeCompare(b.name)).map(({ id: i, mark: p, name: n, who, here: h, doing }) => ({ id: i, mark: p, name: n, who, here: h, doing })); }, told() { soon(400); }, close() { if (shut) return; L?.send('b', { i: id }); shut = true; for (const h of [timer, day, back, hang]) T.clearTimeout(h); L?.close(); L = null; empty(); } };
}
