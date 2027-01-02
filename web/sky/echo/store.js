// ECHO ISLES: what is yours, on this phone. The server decides everything; this keeps
// a copy so nothing has to wait. What you do is shown at once (a guess), goes to the server
// in order, and its answer puts the truth in place. No connection: it says so, keeps
// what you did (also through a reload) and sends it later.
//
//   const store = createStore({ call, id })      without call the rules run here (play.html)
//   store.state      { rev, started, bag, team, party, creatures, trust, spar, book, pages, back, gone, woke, beat, keepers, temples, roads, trials, giants, things, spots, wonders, share }
//   store.on(f)      f(state, what) after every change; -> a function that stops it. what: { action, answer } or { offline } or { refused, code }
//   store.do(action, args)   -> Promise of the answer; a refusal is an Error with a `code` (ALL_REFUSALS in rules/core.js, 'network', 'auth')
//   store.unsettled  how many finished real-time fights wait for the service; store.late() -> [{ args, answer } or { args, code }] of those from before
//                    this page, once: a recording has its own place on the phone (echo.hunt.<id>) and is sent again, with the same request id, until it has its answer
//   store.now()      the time of the server, ms: who is where and what the weather does follow from it
import { ALL_REFUSALS, applyAnswer, emptyState } from './rules/core.js';
import { HUNT_PART } from './rules/hunt.js';
import { followGuess } from './rules/grow.js';
import { addXp, canGrow, grown } from './rules/grow.js';
import { BY_ID } from './rules/species.js';
import { takeCat, openChest, meetSomebody, strongest, familyAt, dishBack, dishXp, ONCE } from './rules/treasures.js';
import { deco, buy } from './rules/house.js'; // HOUSE
import { LANTERNS, LODES, MATERIALS, canMake, leadLamp, make, meetingStars, setLamp, takeLamp, withStars } from './rules/catch.js';

// what can wait for a connection, and what it will look like when it is done
const LATER = {
  gather(s, a, now, C) { const bag = { ...s.bag }, back = { ...s.back }; for (const id of a.ids) { const f = C?.finds?.find(q => q.id === id) ?? LODES.find(q => q.id === id), m = MATERIALS[f?.kind]; back[id] = now + (m?.back ?? (f?.kind === 'dish' || f?.kind === 'feast' ? dishBack(id) : f?.kind === 'chest' ? ONCE : 6e5)); if (m) bag.stones = { ...bag.stones, [f.kind]: (bag.stones[f.kind] | 0) + m.n }; else if (f?.kind === 'crystal') { bag.crystals++; if (bag.lanterns.paper < 5) bag.lanterns = { ...bag.lanterns, paper: bag.lanterns.paper + 1 }; } else if (f?.kind === 'dish' || f?.kind === 'feast') { const k = f.kind === 'dish' ? 'dishes' : 'feasts', w = familyAt(id); if (w) bag[k] = { ...bag[k], [w]: (bag[k]?.[w] | 0) + 1 }; } } return { ...s, bag, back }; }, // chests: the server says what was in them
  team: (s, a) => ({ ...s, party: a.party || s.party, team: { fight: a.fight || (a.party?.length >= 3 ? a.party.slice(0, 3) : s.team.fight), walk: a.walk?.slice(0, 1) || a.party?.slice(0, 1) || s.team.walk }, creatures: a.moves ? s.creatures.map(c => (a.moves[c.id] ? { ...c, moves: a.moves[c.id] } : c)) : s.creatures }),
  follow: followGuess,
  rest: s => ({ ...s, creatures: s.creatures.map(({ left, used, ...c }) => c) }),
  craft: (s, a) => (LANTERNS[a.make] && canMake(a.make, s.bag) >= (a.n || 1) ? { ...s, bag: make(a.make, s.bag, a.n || 1) } : s),
  light(s, a) { const r = a.take !== undefined ? takeLamp(s, a.take) : a.use === 'set' ? setLamp(s, a) : leadLamp(s, a.lantern); return typeof r === 'string' ? s : { ...s, bag: r.bag, lamps: r.lamps ?? s.lamps }; },
  scan: (s, a, now) => (BY_ID[a.species] && !BY_ID[a.species].foe ? { ...s, pages: { ...s.pages, [a.species]: withStars(s.pages?.[a.species], ['seen', ...meetingStars(now), ...(a.big ? ['big'] : [])]) } } : s), trial: s => s,
  feed(s, a) {
    if (a.dish) { const f = a.dish; return s.bag.dishes?.[f] > 0 ? { ...s, bag: { ...s.bag, dishes: { ...s.bag.dishes, [f]: s.bag.dishes[f] - 1 } }, creatures: s.creatures.map(c => (c.id === a.id ? addXp(c, dishXp(f, BY_ID[c.species].family)).creature : c)) } : s; }
    const n = Math.min(a.n || 1, s.bag.dumplings); return { ...s, bag: { ...s.bag, dumplings: s.bag.dumplings - n }, creatures: s.creatures.map(c => (c.id === a.id ? addXp(c, n * 26).creature : c)) };
  },
  grow(s, a) { const c = s.creatures.find(q => q.id === a.id); const f = c && BY_ID[c.species].family; if (!c || !canGrow(c) || !(s.bag.feasts?.[f] > 0)) return s; return { ...s, bag: { ...s.bag, feasts: { ...s.bag.feasts, [f]: s.bag.feasts[f] - 1 } }, creatures: s.creatures.map(q => (q === c ? grown(c) : q)) }; },
  pet: s => s,
  place(s, a) { const spots = { ...s.spots }; for (const k in spots) if (k === a.spot || spots[k] === a.item) delete spots[k]; if (a.item) spots[a.spot] = a.item; return { ...s, spots }; },
  share: (s, a) => ({ ...s, share: a.on }),
  deco(s, a) { const h = deco(s, a); return typeof h === 'string' ? s : { ...s, house: h }; }, buy(s, a) { const r = buy(s, a.thing); return typeof r === 'string' ? s : { ...s, ...r }; }, // HOUSE
  release: (s, a) => ({ ...s, creatures: s.creatures.filter(c => c.id !== a.id), team: { fight: s.team.fight.filter(i => i !== a.id), walk: s.team.walk.filter(i => i !== a.id) }, party: s.party.filter(i => i !== a.id) }),
  cat: (s, a) => keep(s, takeCat(s, a.id)), chest: (s, a) => keep(s, openChest(s, a.id)), meet: (s, a) => { const r = meetSomebody(s, a.id, strongest(s.creatures)); return r ? keep(s, r) : s; }, // found is found, also without a connection
  discover: (s, a) => ((s.discovered ?? []).includes(a.id) ? s : { ...s, discovered: [...(s.discovered ?? []), a.id] }),
  duelEnd: s => s, fightEnd: s => s, huntEnd: s => s,
};
function keep(s, { cats, treasures, owned }) { return { ...s, cats, treasures, owned }; }
const WAIT = [1200, 2500, 5000, 10000, 20000, 30000], sleep = (ms, win) => new Promise(r => { const t = setTimeout(done, ms); function done() { clearTimeout(t); win?.removeEventListener?.('online', done); r(); } win?.addEventListener?.('online', done); });
const SURE = new Set(ALL_REFUSALS.filter(c => c !== 'slow' && c !== 'locked')); // the service has looked at the fight and says no. Everything else (no line, a server that stopped halfway, signed out) can still come right
const TRIES = 5, OPENS = 8, TOO_LONG = { hunt: 12000, huntEnd: 25000 }; // a request that hangs: ask again, the same request id gives the same answer
const lost = e => e?.code === 'network' || /\b5\d\d\b/.test(e?.message || '') || e?.name === 'TypeError' && /fetch/i.test(e.message || '');

export function createStore({ call = null, id = 'me', store: box = globalThis.localStorage, C = null, name = '', clock = Date.now, patience = WAIT, hang = TOO_LONG } = {}) {
  const KEY = 'echo.state.' + id, FIGHTS = 'echo.hunt.' + id, win = globalThis.window, get = k => { try { return JSON.parse(box.getItem(k)); } catch { return null; } }, put = (k, v) => { try { box.setItem(k, JSON.stringify(v)); } catch { /* full or private: then only the server knows */ } };
  const kept = call ? get(KEY) : null, listeners = new Set(); let base = emptyState(); if (kept?.state?.creatures) base = { ...base, ...kept.state, bag: { ...base.bag, ...kept.state.bag } }; let state = base, queue = [], busy = false, offline = false, shift = kept?.shift || 0, closed = false, serial = 0, known = !!kept;
  const rid = () => Date.now().toString(36) + '-' + (++serial).toString(36) + Math.random().toString(36).slice(2, 8), now = () => clock() + shift;
  if (Array.isArray(kept?.queue)) queue = kept.queue.filter(q => LATER[q.action]).map(q => ({ ...q, ok() {}, no() {} })); // what was not sent before the page went away

  // without a server the rules run right here, and what happened is kept in this browser
  let local = null; if (!call) local = (async () => { const [{ createCore }, { memoryDb, boxBoards }, homes] = await Promise.all([import('./rules/core.js'), import('./rules/memory.js'), import('./rules/homes.js')]), KEEP = 'echo.world.' + id;
    const db = memoryDb({ data: get(KEEP), demo: true, boards: boxBoards(box), onChange: d => put(KEEP, d.dump()) }), world = C ? { HOMES: C.homes, FINDS: C.finds, STONES: C.stones, SPOTS: C.spots, WONDERS: C.wonders, TRIALS: C.trials, DISCOVER: C.discover } : homes, core = createCore(db, world, async () => (await import('../combat/profile_replay.js')).localEngine(C)); return (action, args) => core.run({ staff: id, name, action, args, now: now() }); })();
  const send = async (action, args) => { if (call) { const a = await call(action, args); if (a?.error) throw Object.assign(new Error(a.error.message || a.error), { code: a.error.code || a.code || a.error }); return a; } return (await local)(action, args); };

  // The recording of a finished fight has a place of its own: another tab or a full save never takes it away.
  const fights = () => { const l = get(FIGHTS); return Array.isArray(l) ? l.filter(q => q?.args?.hunt && typeof q.args.tape === 'string' && q.args.rid) : []; }, isFight = q => q.action === 'huntEnd' && !!q.args.tape;
  const keepFight = ({ args, at, opens = 0 }) => put(FIGHTS, [...fights().filter(q => q.args.rid !== args.rid), { args, at, opens }].slice(-4)), dropFight = ({ args }) => { const l = fights(), rest = l.filter(q => q.args.rid !== args.rid); if (rest.length !== l.length) put(FIGHTS, rest); };
  let aside = [], late = []; // aside: the service keeps failing on it; the rest goes on, and it is tried again before the next hunt and the next time you open the game
  if (call) for (const q of fights().reverse()) { if (q.opens >= OPENS) dropFight(q); else { const o = { action: 'huntEnd', args: q.args, at: q.at, opens: q.opens + 1, before: true, ok() {}, no() {} }; keepFight(o); queue.unshift(o); } }
  const inTime = (action, p) => { const ms = call && hang[action]; if (!ms) return p; let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Object.assign(new Error('slow'), { code: 'slow' })), ms); })]).finally(() => clearTimeout(t)); };
  // A long recording goes in numbered parts, only the last one settles and has a request id: a part that comes twice
  // must really be laid down again, not answered from memory.
  // Another device in between can leave the list half full: then once more from the first part.
  const deliver = (action, args) => parcel(action, args).catch(e => { if (args.tape?.length > HUNT_PART && code(e) === 'old') return parcel(action, args); throw e; });
  async function parcel(action, args) {
    const { tape } = args; let part = 0;
    if (action === 'huntEnd' && tape) for (; (part + 1) * HUNT_PART < tape.length; part++) {
      const out = await inTime(action, send(action, { hunt: args.hunt, part, more: true, tape: tape.slice(part * HUNT_PART, (part + 1) * HUNT_PART) }));
      if (out.received !== part + 1) { if (out.again) return out; throw Object.assign(new Error('old'), { code: 'old' }); }
    }
    return inTime(action, send(action, part ? { ...args, part, tape: tape.slice(part * HUNT_PART) } : args));
  }

  const save = () => { if (call) put(KEY, { state: base, shift, queue: queue.filter(q => LATER[q.action] && q.action !== 'huntEnd').map(({ action, args, at }) => ({ action, args, at })) }); };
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
        const wait = q.args.open?.from; if (wait && aside.some(o => o.args.hunt === wait)) { bad = Object.assign(new Error('kept'), { code: 'kept' }); break; } // CARRY: it began with the charges of a fight that is not settled yet, so it waits behind that one
        try { a = await deliver(q.action, q.args); bad = null; line(false); break; } catch (e) {
          bad = e; const slow = e?.code === 'slow' || e?.message === 'slow'; if (closed) return; const again = call && isFight(q) && !SURE.has(e?.code) && !SURE.has(e?.message) && e?.code !== 'auth' && n + 1 < (q.once ? 1 : TRIES) && !slow; if (!lost(e) && !(slow && LATER[q.action]) && !again) break;
          if (lost(e)) line(true); if (!LATER[q.action] && n >= 2) break; await sleep(patience[Math.min(n, patience.length - 1)], win); if (closed) return;
        }
      }
      queue.splice(queue.indexOf(q), 1);
      if (isFight(q) && !closed) { if (bad && !SURE.has(bad.code ||= code(bad))) { bad.code = 'kept'; q.before = q.once = true; aside.push(q); } else { dropFight(q); if (q.before) late.push(bad ? { args: q.args, code: bad.code } : { args: q.args, answer: a }); } }
      if (!bad) { if (Number.isFinite(a?.now)) shift = a.now - clock(); if (Math.abs(shift) < 1500) shift = 0; base = applyAnswer(base, a); known = true; think({ action: q.action, args: q.args, answer: a }); save(); q.ok(a); }
      else { bad.code ||= code(bad); think({ refused: q.action, code: bad.code, args: q.args }); save(); q.no(bad); if (LATER[q.action] && bad.code !== 'auth' && !['duelEnd', 'fightEnd', 'huntEnd'].includes(q.action)) queue.unshift(...(queue.some(o => o.action === 'hello') ? [] : [item('hello', {})])); } // our picture was wrong: ask how it is
    }
    busy = false;
  }
  const code = e => (/^[a-z_]{3,20}$/.test(e?.message || '') ? e.message : 'refused'), item = (action, args) => { const q = { action, args, at: now() }; q.p = new Promise((ok, no) => { q.ok = ok; q.no = no; }); q.p.catch(() => {}); return q; };
  const api = {
    get state() { return state; }, get offline() { return offline; }, get known() { return known; }, get waiting() { return queue.length; }, get loose() { return !!call && queue.some(q => !LATER[q.action]); /* RELEASE: gone when the page goes now */ }, get unsettled() { return queue.filter(isFight).length + aside.length; }, late: () => late.splice(0), now,
    on(f) { listeners.add(f); return () => listeners.delete(f); },
    do(action, args = {}) {
      if (!LATER[action] && action !== 'hello' && offline) { sleep(0).then(probe); return Promise.reject(Object.assign(new Error('network'), { code: 'network' })); } // it needs an answer now, and there is nobody
      const last = queue[queue.length - 1], a = action === 'hello' ? args : { ...args, rid: args.rid || rid() };
      if (last && last.action === action && (action === 'team' || action === 'share') && queue.length > 1) { last.args = { ...last.args, ...args, ...(last.args.moves && args.moves ? { moves: { ...last.args.moves, ...args.moves } } : {}) }; think({ action, guess: true }); save(); return last.p; } // only the last wish counts
      if (action === 'hunt' && args.ready && call && queue.length + aside.length) { if (aside.length) { queue.push(...aside.splice(0)); work(); } return inTime(action, send(action, a)); } // OPEN: a ticket changes nothing, so it does not wait behind the end of the last fight
      const q = item(action, a); if (action === 'hunt' && aside.length) queue.push(...aside.splice(0)); queue.push(q); if (isFight(q) && call) keepFight(q); if (LATER[action]) { think({ action, args, guess: true }); save(); } work(); return q.p;
    },
    // a fight that is decided but not over yet (its last film plays): only laid ready on the phone. do() with this request id takes its place; if it never comes, it goes the next time you open the game
    hold(action, args) { if (!call) return null; const a = { ...args, rid: rid() }; keepFight({ args: a, at: now() }); return a.rid; },
    giants: () => Object.fromEntries(Object.entries(state.giants ?? {}).map(([id, g]) => [id, { met: true, bowed: g.n > 0, lost: g.lost }])), // who of the five you have met, and who is on your side
    // the first hello; when nobody answers, what we remember from last time is good enough to walk around with
    async open(ms = 6000) { const h = api.do('hello'); if (queue.length > 1) think({ guess: true }); await Promise.race([h.catch(() => {}), new Promise(r => setTimeout(r, known ? Math.min(ms, 1200) : ms))]); return state; },
    close() { closed = true; clearTimeout(knock); win?.removeEventListener?.('online', probe); save(); listeners.clear(); },
  };
  return api;
}
