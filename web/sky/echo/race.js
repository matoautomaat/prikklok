// WOLKENTUIN, the sky castle: a race to the top. You strike the gong at the foot, 3-2-1, and climb; the clock stands still when you are on your feet
// before the gate. No limit, no checkpoint: who falls begins below again and the clock runs on. Here are only the rules, without a picture
// (that is race_look.js), so two players can race in a test.
//   const R = createRace({ start, finish, me, clock, common, free, best, keep, on })
//     start { x, y, z }, finish { x, y, z, r }     me: { x, y, z, ground } as it is now     clock(): ms of this phone     common(): ms that are the same for everybody (store.now)
//     free(): may you be asked along now     best(): your best time or null     keep(s): remember it     on: { beat(3..1), go(), done(R), stop(why), mate(m) }
//     wait: s. No update() for longer than this (your book is open, the phone is in your pocket) and nobody runs along: the clock stood still as well. 0: never
//   R.press()  strike the gong      R.stop()  the little cross      R.close()  the card at the top away      R.update()  every picture
//   R.meet(id, at, people)  a race that was agreed with friends (race_mates.js): begins at common() = at; [{ id, name }] run along      R.met  this is such a race
//   R.lift()   you were set down somewhere (the start): that is no ride up      R.lost(id, out)  he is gone, or here again
//   R.phase    'idle' | 'count' | 'run' | 'done'      R.s  seconds      R.list()  who stood there first: [{ me, name, s, out }]      R.place
//
// The door for friends: R.join(mates) -> leave()
//   mates = { send(m), hear(f) -> stop }     f({ id, name }, m) for whatever another phone said; names come in clean (together.js does that)
//   { start: 1, id, at }  somebody struck the gong: at = common() of the moment you may go. Who stands near the gong gets the same 3-2-1
//   { in: 1, id }         I run along          { done: 1, id, s }  I am there, after s seconds          { stop: 1, id }  I stopped
// Nothing is kept of anybody else: names and times are gone when the next race begins or the land closes.
export const BEAT = 0.8, COUNT = BEAT * 3, REACH = 3.2, ALONG = 14, MOST = 12, LONGEST = 35999; // s; s; m from the gong to strike it; m from the gong to be taken along; people; s

const isId = v => typeof v === 'string' && /^[a-z]{8}$/.test(v), low = s => Math.floor(s * 10 + 1e-6) / 10;
export const newId = (random = Math.random) => Array.from({ length: 8 }, () => 'abcdefghijklmnopqrstuvwxyz'[Math.floor(random() * 26)]).join('');
// 83.47 -> 1:23.4
export const words = (s, zh = false) => { const n = Math.round(low(s) * 10), m = Math.floor(n / 600), r = n - m * 600; return `${m}:${String(Math.floor(r / 10)).padStart(2, '0')}.${r % 10}`; };

export function createRace({ start, finish, me, clock = Date.now, common = clock, free = () => true, best = () => null, keep = () => {}, on = {}, random = Math.random, wait = 0 }) {
  let seen = null, phase = 'idle', id = null, at = 0, go = 0, beat = 0, s = 0, last = null, had = null, better = false, M = null, off = null, again = [], met = false; const mates = new Map(), tell = (k, ...a) => on[k]?.(...a);
  const send = m => { try { M?.send(m); } catch (e) { console.warn('sky: race', e?.message); } }, near = (q, r) => Math.hypot(me.x - q.x, me.z - q.z) < r && Math.abs(me.y - q.y) < 3;
  function begin(i, when, left) { met = false; mates.clear(); again = []; phase = 'count'; id = i; at = when; go = clock() + left * 1000; beat = 0; s = 0; last = null; better = false; had = best(); }
  const add = from => { let q = mates.get(from.id); if (!q) { if (mates.size >= MOST) return null; mates.set(from.id, q = { id: from.id, name: '', s: null, out: false }); } q.name = from.name; return q; };
  function hear(from, m) {
    if (!from?.id || !m || !isId(m.id)) return;
    if (m.start) {
      if (!Number.isFinite(m.at) || phase === 'run' || met && phase === 'count' || m.id === id || !near(start, ALONG) || !free()) return;
      if (phase === 'count' && (at < m.at || at === m.at && id < m.id)) return; // two struck it at once: everybody follows the first
      let left = (m.at - common()) / 1000; if (!(left > COUNT - 1.6 && left < COUNT + 0.3)) left = COUNT - 0.15; // a phone whose clock is wrong, or a slow message: then simply from now
      begin(m.id, m.at, left); add(from); send({ in: 1, id }); return;
    }
    if (m.id !== id) return; const q = add(from); if (!q) return;
    if (m.done) { let v = Number(m.s); if (q.s != null || !(v >= 1 && v <= LONGEST)) return; if (met) { const e = (clock() - go) / 1000; if (e < 1) return; if (v > e + 3 || v < (q.seen != null ? q.seen - 3 : e - 12)) v = Math.max(1, e); } /* a time that cannot be: then the moment we heard it */ q.s = low(v); q.out = false; tell('mate', q); } else if (m.stop && q.s == null) { q.out = true; tell('mate', q); }
  }
  function stop(why = 'asked') { if (phase !== 'count' && phase !== 'run') return; send({ stop: 1, id }); phase = 'idle'; id = null; mates.clear(); tell('stop', why); }
  function there() { s = low(s); better = had == null || s < had; if (better && !met) keep(s); /* with friends a fall costs only a ledge: that is no time beside the ones you climbed alone */ phase = 'done'; const m = { done: 1, id, s }; send(m); again = [2, 6, ...(met ? Array.from({ length: 45 }, (_, i) => 10 + i * 4) : [])].map(t => ({ t: clock() + t * 1000, m })); /* a message can get lost, and with friends somebody's phone may sleep: said until everybody has his own time, three minutes at most */ tell('done', R); }
  const R = {
    get phase() { return phase; }, get s() { return s; }, get had() { return had; }, get better() { return better; }, get id() { return id; }, mates, start, finish,
    get near() { return near(start, REACH); }, get left() { return phase === 'count' ? Math.max(0, (go - clock()) / 1000) : 0; },
    press() { stop('again'); const i = newId(random), when = Math.round(common() + COUNT * 1000); begin(i, when, COUNT); send({ start: 1, id: i, at: when }); },
    get met() { return met; }, climbs(i) { const q = mates.get(i); if (q && q.s == null) q.seen = (clock() - go) / 1000; }, /* he was still under way then: his time cannot be before it */ lift() { last = null; }, lost(i, out = true) { const q = mates.get(i); if (!q || q.s != null || q.out === out) return; q.out = out; tell('mate', q); },
    meet(i, when, people) { if (!isId(i)) return false; stop('again'); let left = (when - common()) / 1000; if (!(left > 0.6 && left < COUNT + 0.3)) left = COUNT - 0.15; /* a phone whose clock is wrong counts from now: never without 3-2-1 */ begin(i, when, left); met = true; for (const q of people) add(q); return true; },
    stop, close() { if (phase === 'done') phase = 'idle'; }, // who comes later is still told
    list() { const l = [...mates.values()].map(q => ({ me: false, name: q.name, s: q.s, out: q.out })); l.push({ me: true, name: '', s: phase === 'done' ? s : null, out: false }); return l.sort((a, b) => (a.s ?? 1e9) - (b.s ?? 1e9) || a.out - b.out || b.me - a.me); },
    get place() { return phase === 'done' ? 1 + [...mates.values()].filter(q => q.s != null && q.s < s).length : 0; },
    join(m) { off?.(); off = null; M = m || null; if (M) off = M.hear(hear) || null; return () => { if (M === m) R.join(null); }; },
    update() {
      const t = clock(), gap = seen == null ? 0 : t - seen; seen = t; if (wait && gap > wait * 1000 && !mates.size && (phase === 'run' || phase === 'count')) go += gap;
      while (again.length && again[0].t <= t) { const a = again.shift(); if (again.length && again[0].t <= t) continue; /* I slept myself: once is enough */ if (met && again.length < 45 && [...mates.values()].every(q => q.s != null)) again = []; else send(a.m); }
      if (phase === 'count') { const n = Math.min(3, Math.ceil((go - t) / 1000 / BEAT)); if (n > 0) { if (n !== beat) tell('beat', beat = n); return; } phase = 'run'; last = null; tell('go'); }
      if (phase !== 'run') return; s = Math.max(s, (t - go) / 1000);
      const y = me.y; if (last != null && y - last > 6) return stop('carried'); last = y; // something took you up in one go: that is no climbing
      if (s > LONGEST) return stop('long'); if (me.ground && Math.hypot(me.x - finish.x, me.z - finish.z) < finish.r && Math.abs(y - finish.y) < 2) there();
    },
    dispose() { if (phase === 'run' || phase === 'count') send({ stop: 1, id }); phase = 'idle'; R.join(null); mates.clear(); again = []; },
  };
  return R;
}
