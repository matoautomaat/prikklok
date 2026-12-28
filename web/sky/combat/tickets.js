// Tickets for fights in the open world. Coming near a home you ask the service who is there; the answer waits on the phone until a blow
// falls, so nobody waits for a line then. One ticket is one fight. Somebody else (integration.js) says who may fight; this only asks and keeps.
//   const tickets = createTickets({ store, land, map, me })      me() -> what your strength depends on, as text
//   tickets.want(home, ids, now)        as often as you like; it asks when it has nothing good for these animals
//   tickets.get(ids, now) -> ticket     good for all of these, or null
//   tickets.used(ticket)                it became a fight
//   tickets.soon(ids, ms) -> Promise    the ticket that is on its way, or null when it did not come in time
import { HUNT_VERSION } from './profile_version.js';
import { TICKET } from './profile_open.js';

const FRESH = 110000, SPARE = 4000, EACH = 5000, KEEP = 3, TWICE = 8000; // so old it is asked anew; so long before its end it no longer begins a fight; one question per home per 5 s; so many homes
export function createTickets({ store, land, map, me, old = () => {}, over = () => false, told = () => {} /* WATCH (watch.js) */, clock = () => performance.now(), often = () => false }) { // often(ids): who stands beside you may change how strong they are (STORY FORM): ask again after TWICE
 
  const homes = new Map(), waiting = new Set(), spent = new Set(); let failed = 0, outdated = false; // outdated: this page is older than the service
  const age = (t, now) => now - t.at;
  const good = (h, ids, now, max) => h?.ticket && h.ticket.me === me() && age(h.ticket, now) < max && ids.every(id => h.ticket.ids.includes(id)) ? h.ticket : null;
  function want(home, ids, now) {
    let h = homes.get(home);
    if (h?.ticket && h.ticket.me !== me()) { h.ticket = null; h.next = 0; } // you grew or changed your things: ask again at once
    if (h?.last && !ids.some(id => h.last.includes(id))) h.next = 0; // AGAIN: others live here now (their next visit): they do not wait for the question about the ones before them
    if (good(h, ids, now, often(ids) ? TWICE : FRESH) || h?.asking || clock() < (h?.next ?? 0) || clock() < failed) return;
    if (!h) homes.set(home, h = {}); else { homes.delete(home); homes.set(home, h); }
    while (homes.size > KEEP) { const k = [...homes.keys()].find(k => !homes.get(k).asking && k !== home); if (k === undefined) break; homes.delete(k); }
    h.next = clock() + EACH; h.last = ids; const mine = me(), n = (h.turn || 0) % ids.length, asks = n ? [...ids.slice(n), ...ids.slice(0, n)] : ids; // JOIN: a fight broken off before anybody fell: for a minute the service gives that same ticket again, but not when the pack is asked for in another order
    h.asking = store.do('hunt', { ready: true, land, version: HUNT_VERSION, map, ids: asks.slice(0, ids[0].startsWith('keep.') ? 8 : 5), ...(spent.size && { spent: [...spent].slice(-8) }) /* AGAIN: the service gives none of these again, also when the message that they are used did not arrive */, ...(over(ids[0]) && { over: true }) }).then(a => {
      if (!a?.ready || a.setup?.version !== HUNT_VERSION || a.setup.map !== map) throw Object.assign(new Error('old'), { code: 'old' });
      if (h.redo) { h.redo = false; h.next = 0; return; } if (a.falls) told(ids[0], a.falls); // WATCH
      // The service gives the same ticket to the same question for a minute. Asked twice, the second answer can come when the fight already runs on it: a win after
      // a loss was then sent under the ticket of that loss, and did not count. One ticket is one fight.
      if (spent.has(a.hunt)) { h.no = ''; h.next = clock() + 1500; return; }
      h.ticket = { hunt: a.hunt, at: a.at, setup: a.setup, charge: a.charge, me: mine, ids: a.setup.animals.map(w => w.id) };
      h.no = ''; outdated = false;
    }).catch(e => { h.no = e?.code || 'network'; /* GIANT: why not */ h.redo = false; if (e?.code === 'watch') { h.ticket = null; told(ids[0]); } if (e?.code === 'old') { outdated = true; failed = clock() + 60000; old(); } else if (e?.code === 'locked') failed = clock() + 60000; })
      .finally(() => { h.asking = null; for (const f of [...waiting]) f(); });
  }
  const get = (ids, now) => { for (const h of homes.values()) { const t = good(h, ids, now, TICKET - SPARE); if (t) return t; } return null; };
  return {
    want, get, why: home => outdated ? 'old' : homes.get(home)?.no || '', // GIANT
    used(t) { spent.add(t.hunt); if (spent.size > 40) spent.delete(spent.values().next().value); for (const h of homes.values()) if (h.ticket && h.ticket.hunt === t.hunt) { h.ticket = null; h.next = 0; } },
    soon: (ids, ms, now = store.now) => new Promise(done => {
      const look = () => { const t = get(ids, now()); if (t) end(t); }, end = t => { clearTimeout(timer); waiting.delete(look); done(t); }, timer = setTimeout(() => end(null), ms);
      waiting.add(look); look();
    }),
    again(home) { const h = homes.get(home); if (h) { h.ticket = h.last = null; h.next = 0; h.no = ''; h.redo = !!h.asking; } }, // WATCH: a new battle, a new question
    drop() { for (const h of homes.values()) h.ticket = null; },
  };
}
