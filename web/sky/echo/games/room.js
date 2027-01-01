// SMALL GAMES: asking a friend, and being asked. Works with everybody who plays in this land now and has "playing together" on.
//   const R = createRoom({ door, now, on: { asked(o), gone(id), go(o), word(seat, m) } })     door: friends.js { me, list(), send(m), hear(f) }
// mine(g): is this one of our games? Two rooms may listen at the same door
//   R.more(o): who was asked still chooses something; the time starts anew, for the one who asked too
//   R.people() -> [{ id, name, d }]   R.ask(player, g, v)   R.yes(o), R.no(o)   R.send(m)   R.leave()   R.waiting   R.tick()
import { KEYS } from './word.js';

export const WAIT = 24000, SEATS = { party: 4, steamer: 4, pond: 4, fizz: 4, sleep: 4, wok: 4, cloud: 4, photo: 4, count: 4, pearl: 4, ride: 4, night: 4, tiles: 4, duck: 4, train: 4, cups: 4, memory: 4, four: 2, cards: 4, race: 4, bell: 4, wake: 4, climb: 4, sky: 4 };
const fresh = () => Array.from({ length: 8 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('');
export function createRoom({ door, now, on, mine = () => true }) {
  let host = null, guest = null, live = null; const asks = new Map(); // host: my question; guest: I said yes and wait; live: we play
  const stop = door.hear((P, m) => {
    if (m.k === 'ask') { if (m.to !== door.me || live && !on.free?.() || !mine(m.g)) return; /* free: that round is over, so you can be asked for the next one */ const o = { id: m.id, from: P.id, name: P.name, g: m.g, v: m.v, till: now() + WAIT }; asks.set(m.id, o); on.asked?.(o); return; }
    if (host?.id === m.id && host.to.has(P.id)) { if (m.k === 'c') { host.t = now(); return; } if (m.k === 'in') { host.to.set(P.id, true); host.first ||= now(); } else if (m.k === 'no' || m.k === 'x') { host.to.delete(P.id); on.no?.(P); if (!host.to.size) host = null; } check(); return; }
    if (m.k === 'x' && asks.has(m.id)) { asks.delete(m.id); on.gone?.(m.id); }
    if (m.k === 'x' && guest?.id === m.id && guest.from === P.id) { guest = null; on.gone?.(m.id); }
    if (m.k === 'go' && guest?.id === m.id && guest.from === P.id && m.ids[0] === P.id && m.ids.includes(door.me) && (m.g === 'climb' /* counts from now when a clock is wrong: race.js */ || Math.abs(m.at - now()) < 20000)) { const g = guest; guest = null; begin(m, m.ids, g.name); return; }
    if (live?.id === m.id) { const seat = live.ids.indexOf(P.id); if (seat >= 0) on.word?.(seat, m); }
  });
  const names = ids => ids.map(id => (id === door.me ? '' : door.list().find(p => p.id === id)?.name || '')), begin = (m, ids) => { asks.clear(); live = { id: m.id, ids }; on.go?.({ ...m, ids, mine: ids.indexOf(door.me), names: names(ids) }); };
  function check() { // two seats: as soon as he says yes. More: when everybody answered, or some seconds after the first yes
    if (!host) return; const yes = [...host.to].filter(([, y]) => y).map(([id]) => id), all = yes.length === host.to.size; if (!yes.length || !(all || yes.length + 1 >= SEATS[host.g] || now() - host.first > 7000)) return;
    const m = { k: 'go', id: host.id, g: host.g, v: host.v, seed: Math.floor(Math.random() * 4294967295), ids: [door.me, ...yes].slice(0, SEATS[host.g]), at: Math.round(now() + 2600) }; host = null; door.send(m); begin(m, m.ids);
  }
  return {
    people: () => door.list(), get waiting() { return host ? [...host.to.keys()] : null; }, get joining() { return guest; }, get live() { return live; },
    ask(id, g, v = 0) { if (!KEYS.includes(g)) return false; if (!host || host.g !== g || host.v !== v) host = { id: fresh(), g, v, to: new Map(), t: now(), first: 0 }; if (host.to.has(id) || host.to.size + 1 >= SEATS[g]) return false; const ok = door.send({ k: 'ask', id: host.id, to: id, g, v }); if (ok) host.to.set(id, false); return !!ok; },
    yes(o) { asks.delete(o.id); if (o.till < now()) return false; if (host) { door.send({ k: 'x', id: host.id }); host = null; } guest = { ...o, till: now() + 15000 }; return !!door.send({ k: 'in', id: o.id }); },
    more(o) { if (!asks.has(o.id) || o.till < now()) return false; o.till = now() + WAIT; return !!door.send({ k: 'c', id: o.id }); },
    no(o) { asks.delete(o.id); door.send({ k: 'no', id: o.id }); },
    send(m) { return live ? door.send({ ...m, id: live.id }) : false; },
    leave() { for (const q of [live, host, guest]) if (q) door.send({ k: 'x', id: q.id }); live = host = guest = null; },
    tick() { const t = now(); for (const o of asks.values()) if (o.till < t) { asks.delete(o.id); on.gone?.(o.id); } if (host && t - host.t > WAIT + 9000) { host = null; on.late?.(); } if (guest && guest.till < t) { guest = null; on.late?.(); } check(); },
    close() { this.leave(); stop(); },
  };
}
