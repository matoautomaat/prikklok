// ECHO ISLES: what is yours, on this phone. The server decides everything; this keeps
// a copy so nothing has to wait. What you do is shown at once (a guess), goes to the server
// in order, and its answer puts the truth in place. No connection: it says so, keeps
// what you did (also through a reload) and sends it later.
//
//   const store = createStore({ call, id })      without call the rules run here (play.html)
//   store.state      { rev, started, bag, team, party, creatures, trust, spar, book, pages, back, gone, woke, beat, keepers, temples, roads, trials, things, spots, wonders, share }
//   store.on(f)      f(state, what) after every change; -> a function that stops it. what: { action, answer } or { offline } or { refused, code }
//   store.do(action, args)   -> Promise of the answer; a refusal is an Error with a `code` (ALL_REFUSALS in rules/core.js, 'network', 'auth')
//   store.now()      the time of the server, ms: who is where and what the weather does follow from it
import { applyAnswer, emptyState } from './rules/core.js';
import { addXp, canGrow, grown } from './rules/grow.js';
import { BY_ID } from './rules/species.js';
<<<<<<< /tmp/claude-0/s/315604982439/scratchpad/kn_cf/_m
import { takeCat, openChest, meetSomebody, strongest } from './rules/treasures.js';
=======
>>>>>>> /tmp/claude-0/s/315604982439/scratchpad/kn_cf/_j
import { LANTERNS, LODES, MATERIALS, canMake, make, meetingStars, withStars } from './rules/catch.js';

// what can wait for a connection, and what it will look like when it is done
const LATER = {
  gather(s, a, now, C) { const bag = { ...s.bag }, back = { ...s.back }; for (const id of a.ids) { const f = C?.finds?.find(q => q.id === id) ?? LODES.find(q => q.id === id), m = MATERIALS[f?.kind]; back[id] = now + (m?.back ?? 6e5); if (m) bag.stones = { ...bag.stones, [f.kind]: (bag.stones[f.kind] | 0) + m.n }; else if (f?.kind === 'crystal') { bag.crystals++; if (bag.lanterns.paper < 5) bag.lanterns = { ...bag.lanterns, paper: bag.lanterns.paper + 1 }; } else if (f?.kind === 'dumpling') bag.dumplings++; } return { ...s, bag, back }; }, // shards and chests: the server says what was in them
  team: (s, a) => ({ ...s, party: a.party || s.party, team: { fight: a.fight || (a.party?.length >= 3 ? a.party.slice(0, 3) : s.team.fight), walk: a.walk || a.party?.slice(0, 3) || s.team.walk }, creatures: a.moves ? s.creatures.map(c => (a.moves[c.id] ? { ...c, moves: a.moves[c.id] } : c)) : s.creatures }),
  rest: s => ({ ...s, creatures: s.creatures.map(({ left, used, ...c }) => c) }),
  craft: (s, a) => (LANTERNS[a.make] && canMake(a.make, s.bag) >= (a.n || 1) ? { ...s, bag: make(a.make, s.bag, a.n || 1) } : s),
<<<<<<< /tmp/claude-0/s/315604982439/scratchpad/kn_cf/_m
  scan: (s, a, now) => (BY_ID[a.species] ? { ...s, pages: { ...s.pages, [a.species]: withStars(s.pages?.[a.species], ['seen', ...meetingStars(now)]) } } : s), trial: s => s, // met: it stands in the book at once
=======
  scan: (s, a, now) => (BY_ID[a.species] ? { ...s, pages: { ...s.pages, [a.species]: withStars(s.pages?.[a.species], ['seen', ...meetingStars(now)]) } } : s), trial: s => s,
>>>>>>> /tmp/claude-0/s/315604982439/scratchpad/kn_cf/_j
  feed(s, a) { const n = Math.min(a.n || 1, s.bag.dumplings); return { ...s, bag: { ...s.bag, dumplings: s.bag.dumplings - n }, creatures: s.creatures.map(c => (c.id === a.id ? addXp(c, n * 26).creature : c)) }; },
  grow(s, a) { const c = s.creatures.find(q => q.id === a.id); if (!c || !canGrow(c, s.bag.shards)) return s; const k = BY_ID[c.species]; return { ...s, bag: { ...s.bag, shards: { ...s.bag.shards, [k.family]: s.bag.shards[k.family] - k.grows.shards } }, creatures: s.creatures.map(q => (q === c ? grown(c) : q)) }; },
  pet: s => s,
  place(s, a) { const spots = { ...s.spots }; for (const k in spots) if (k === a.spot || spots[k] === a.item) delete spots[k]; if (a.item) spots[a.spot] = a.item; return { ...s, spots }; },
  share: (s, a) => ({ ...s, share: a.on }),
  release: (s, a) => ({ ...s, creatures: s.creatures.filter(c => c.id !== a.id), team: { fight: s.team.fight.filter(i => i !== a.id), walk: s.team.walk.filter(i => i !== a.id) }, party: s.party.filter(i => i !== a.id) }),
  cat: (s, a) => keep(s, takeCat(s, a.id)), chest: (s, a) => keep(s, openChest(s, a.id)), meet: (s, a) => { const r = meetSomebody(s, a.id, strongest(s.creatures)); return r ? keep(s, r) : s; }, // found is found, also without a connection
  duelEnd: s => s, fightEnd: s => s,
};
function keep(s, { cats, treasures, owned }) { return { ...s, cats, treasures, owned }; }
const WAIT = [1200, 2500, 5000, 10000, 20000, 30000], sleep = (ms, win) => new Promise(r => { const t = setTimeout(done, ms); function done() { clearTimeout(t); win?.removeEventListener?.('online', done); r(); } win?.addEventListener?.('online', done); });
const lost = e => e?.code === 'network' || /\b5\d\d\b/.test(e?.message || '') || e?.name === 'TypeError' && /fetch/i.test(e.message || '');

export function createStore({ call = null, id = 'me', store: box = globalThis.localStorage, C = null, name = '', clock = Date.now, patience = WAIT } = {}) {
  const KEY = 'echo.state.' + id, win = globalThis.window, get = k => { try { return JSON.parse(box.getItem(k)); } catch { return null; } }, put = (k, v) => { try { box.setItem(k, JSON.stringify(v)); } catch { /* full or private: then only the server knows */ } };
  const kept = call ? get(KEY) : null, listeners = new Set(); let base = emptyState(); if (kept?.state?.creatures) base = { ...base, ...kept.state, bag: { ...base.bag, ...kept.state.bag } }; let state = base, queue = [], busy = false, offline = false, shift = kept?.shift || 0, closed = false, serial = 0, known = !!kept;
  const rid = () => Date.now().toString(36) + '-' + (++serial).toString(36) + Math.random().toString(36).slice(2, 8), now = () => clock() + shift;
  if (Array.isArray(kept?.queue)) queue = kept.queue.filter(q => LATER[q.action]).map(q => ({ ...q, ok() {}, no() {} })); // what was not sent before the page went away

  // without a server the rules run right here, and what happened is kept in this browser
  let local = null; if (!call) local = (async () => { const [{ createCore }, { memoryDb }, homes] = await Promise.all([import('./rules/core.js'), import('./rules/memory.js'), import('./rules/homes.js')]), KEEP = 'echo.world.' + id;
    const db = memoryDb({ data: get(KEEP), demo: true, onChange: d => put(KEEP, d.dump()) }), world = C ? { HOMES: C.homes, FINDS: C.finds, STONES: C.stones, SPOTS: C.spots, WONDERS: C.wonders, TRIALS: C.trials } : homes, core = createCore(db, world); return (action, args) => core.run({ staff: id, name, action, args, now: now() }); })();
  const send = async (action, args) => { if (call) { const a = await call(action, args); if (a?.error) throw Object.assign(new Error(a.error.message || a.error), { code: a.error.code || a.code || a.error }); return a; } return (await local)(action, args); };

  const save = () => { if (call) put(KEY, { state: base, shift, queue: queue.filter(q => LATER[q.action]).map(({ action, args, at }) => ({ action, args, at })) }); };
  const tell = what => { for (const f of [...listeners]) try { f(state, what); } catch (e) { console.error(e); } };
  const think = what => { state = queue.reduce((s, q) => { try { return LATER[q.action]?.(s, q.args, q.at, C) ?? s; } catch { return s; } }, base); tell(what); };
  const line = v => { if (offline === v) return; offline = v; tell({ offline: v }); if (v) watch(); else clearTimeout(knock); };
  // without a line we keep knocking, also when nothing waits to be sent: else "no connection" stayed until you happened to pick something up
  let knock = null; const probe = () => { if (closed || !offline) return; if (!queue.length) queue.push(item('hello', {})); work(); }, watch = () => { clearTimeout(knock); knock = setTimeout(() => { if (closed || !offline) return; probe(); watch(); }, Math.min(8000, patience[patience.length - 1])); knock.unref?.(); }; win?.addEventListener?.('online', probe);

  async function work() { // one after another, in the order you did them
    if (busy) return; busy = true;
    while (queue.length && !closed) {
      const q = queue[0]; let a = null, bad = null;
      for (let n = 0; ; n++) {
        try { a = await send(q.action, q.args); bad = null; line(false); break; } catch (e) {
          bad = e; const slow = e?.code === 'slow' || e?.message === 'slow'; if (closed) return; if (!lost(e) && !(slow && LATER[q.action])) break;
          if (!slow) line(true); if (!LATER[q.action] && n >= 2) break; await sleep(patience[Math.min(n, patience.length - 1)], win); if (closed) return;
        }
      }
      queue.splice(queue.indexOf(q), 1);
      if (!bad) { if (Number.isFinite(a?.now)) shift = a.now - clock(); if (Math.abs(shift) < 1500) shift = 0; base = applyAnswer(base, a); known = true; think({ action: q.action, args: q.args, answer: a }); save(); q.ok(a); }
      else { bad.code ||= code(bad); think({ refused: q.action, code: bad.code, args: q.args }); save(); q.no(bad); if (LATER[q.action] && bad.code !== 'auth' && q.action !== 'duelEnd' && q.action !== 'fightEnd') queue.unshift(...(queue.some(o => o.action === 'hello') ? [] : [item('hello', {})])); } // our picture was wrong: ask how it is
    }
    busy = false;
  }
  const code = e => (/^[a-z_]{3,20}$/.test(e?.message || '') ? e.message : 'refused'), item = (action, args) => { const q = { action, args, at: now() }; q.p = new Promise((ok, no) => { q.ok = ok; q.no = no; }); q.p.catch(() => {}); return q; };
  const api = {
    get state() { return state; }, get offline() { return offline; }, get known() { return known; }, get waiting() { return queue.length; }, now,
    on(f) { listeners.add(f); return () => listeners.delete(f); },
    do(action, args = {}) {
      if (!LATER[action] && action !== 'hello' && offline) { sleep(0).then(probe); return Promise.reject(Object.assign(new Error('network'), { code: 'network' })); } // it needs an answer now, and there is nobody
      const last = queue[queue.length - 1], a = action === 'hello' ? args : { ...args, rid: args.rid || rid() };
      if (last && last.action === action && (action === 'team' || action === 'share') && queue.length > 1) { last.args = { ...last.args, ...args, ...(last.args.moves && args.moves ? { moves: { ...last.args.moves, ...args.moves } } : {}) }; think({ action, guess: true }); save(); return last.p; } // only the last wish counts
      const q = item(action, a); queue.push(q); if (LATER[action]) { think({ action, args, guess: true }); save(); } work(); return q.p;
    },
    // the first hello; when nobody answers, what we remember from last time is good enough to walk around with
    async open(ms = 6000) { const h = api.do('hello'); if (queue.length > 1) think({ guess: true }); await Promise.race([h.catch(() => {}), new Promise(r => setTimeout(r, known ? Math.min(ms, 1200) : ms))]); return state; },
    close() { closed = true; clearTimeout(knock); win?.removeEventListener?.('online', probe); save(); listeners.clear(); },
  };
  return api;
}
