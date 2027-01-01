// WOLKENTUIN, playing together: who is in the game now, and in which land. Only first names, only people with "Samen spelen" on, only while they play; nothing is
// kept anywhere. It is one more channel, for all lands together, on which everybody says a few words every half minute (more people: less often).
//   const M = createList({ ask, line, me, here, on, T })     ask, line, T: as for createTogether; me() -> { look, doing }; on: () => {} when the list changed
//     M.list -> [{ id, name, who, here, doing }] the others, by name      M.told()  what you do changed: say it soon      M.close()
// Names and lands are checked here; a page that does not know this channel simply is not in the list.
import { cleanName, topicOf, web } from './together.js';
export const EVERY = 30000, ALL = 'friends', MOST_LIST = 40; const BUDGET_LIST = 4; // ms between two signs of life, the name of the channel, people at most, messages a second for everybody together
const WHO = ['lan', 'bo', 'xin', 'asami', 'masker'], ID = /^[a-z0-9]{8,12}$/, LAND = /^[a-z]{2,16}$/, WORD = /^[a-z][a-z0-9_.-]{0,23}$/i;
export const every = n => Math.max(EVERY, Math.round(1000 * n * n / BUDGET_LIST));
export function createList({ ask, line, me = () => ({}), here, on = () => {}, T = web }) {
  const people = new Map(), id = Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(T.random() * 36)]).join(''); let L = null, room_ = null, name = '?', shut = false, timer = null, day = null, back = null, misses = 0, spoke = -1e9;
  const changed = () => { try { on(); } catch (e) { console.error('friends', e); } }, room = () => people.size + 1;
  function say(a = 0) { if (shut) return; T.clearTimeout(timer); if (L?.up) { const m = me() || {}; if (L.send('p', { i: id, n: name, h: here, w: WHO.includes(m.look?.who) ? m.look.who : 'lan', d: WORD.test(m.doing || '') ? m.doing : '', a })) spoke = T.now(); } timer = T.setTimeout(() => { tidy(); say(); }, every(room()) * (0.9 + 0.2 * T.random())); }
  function tidy() { let n = 0; for (const P of [...people.values()]) if (T.now() - P.heard > every(room()) * 3.3) { people.delete(P.id); n++; } if (n) changed(); }
  function hear(k, m) {
    if (shut || typeof m?.i !== 'string' || !ID.test(m.i) || m.i === id) return; if (k === 'b') { if (people.delete(m.i)) changed(); return; } if (k !== 'p' || typeof m.h !== 'string' || !LAND.test(m.h)) return;
    const was = people.get(m.i); if (!was && people.size >= MOST_LIST) return; const P = { id: m.i, name: cleanName(m.n), who: WHO.includes(m.w) ? m.w : 'lan', here: m.h, doing: typeof m.d === 'string' && WORD.test(m.d) ? m.d : '', heard: T.now() }; people.set(P.id, P);
    if (!was || was.here !== P.here || was.name !== P.name || was.doing !== P.doing) changed(); if (m.a === 1) soon(300 + 2500 * T.random());
  }
  const soon = ms => { if (back != null) return; back = T.setTimeout(() => { back = null; say(); }, Math.max(ms, spoke + 5000 - T.now())); }; // one answer for everybody who came in at once
  async function begin() {
    let a = null; try { a = await ask(); } catch (e) { if (e?.code === 'auth' && L) { L.close(); L = room_ = null; people.clear(); changed(); } /* GUESTS: taken out */ if (!shut && misses < 6) day = T.setTimeout(begin, Math.min(300000, 15000 * 2 ** misses++)); return; } if (shut) return; const topic = topicOf(a?.room, ALL); if (!topic) return; misses = 0; name = cleanName(a.name);
    if (!L || topic !== room_) { room_ = topic; L?.send('b', { i: id }); L?.close(); people.clear(); L = line({ topic, msg: hear, up: v => { if (v && !shut) say(1); } }); } /* GUESTS ask every few minutes: the same room stays */ const left = Number(a.until) - Number(a.now); day = T.setTimeout(begin, Math.min(864e5, Math.max(60000, Number.isFinite(left) ? left : 0)) + 2000 + 20000 * T.random());
  }
  begin();
  return { id, get list() { return [...people.values()].sort((a, b) => a.name.localeCompare(b.name)).map(({ id: i, name: n, who, here: h, doing }) => ({ id: i, name: n, who, here: h, doing })); }, told() { soon(400); }, close() { if (shut) return; L?.send('b', { i: id }); shut = true; for (const h of [timer, day, back]) T.clearTimeout(h); L?.close(); L = null; people.clear(); } };
}
