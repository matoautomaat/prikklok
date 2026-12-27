// Coral Beach, the match with friends: who stands where, and the few words between the phones. Who touches the ball decides his own stroke; who misses decides the miss;
// the figures are played by the phone that is longest on the court. Six seconds of silence, or a goodbye: a figure takes the place again.
//   const N = createRoster({ V, id, send, now })    N.sit(i) N.stand()    N.hear(from, word)    N.update(dt)    N.claims: who -> { i, since }    N.live: somebody plays
//   seen(): a friend stands near and looks on. Then the one who plays alone says it too, as seldom as still looks right; who looks on only listens: no place, no say (V.host)
export const QUIET = 6000, BEAT = .7, STEP = .2, TURN = .07, STATE = 1.5, SLOW = .4, REST = 3, LOOK = .5, ID = 'volleyac';
export function createRoster({ V, id = () => 'me', send = () => {}, now = () => Date.now(), moved = () => {}, seen = () => false }) {
  const claims = new Map(); let mine = null, beat = 0, state = 0, moving = false, told = [0, 0], look = 0, watched = false; const say = o => send({ k: 'v', id: ID, w: { ...o, at: Math.round(now()) } }), r2 = v => Math.round(v * 100) / 100;
  const older = (a, x, b, y) => a.since - b.since || (x < y ? -1 : 1), hi = () => { const s = V.seats[mine.i]; say({ w: 'i', i: mine.i, s: mine.since, x: r2(s.x), z: r2(s.z), u: r2(s.vx), v: r2(s.vz) }); beat = 0; moving = Math.hypot(s.vx, s.vz) > .3; told = [s.vx, s.vz]; };
  function lead() { let first = 'me', c = mine; for (const [k, q] of claims) if (!c || older(q, k, c, first === 'me' ? id() || '' : first) < 0) { c = q; first = k; } V.host = first === 'me'; }
  const free = side => { const l = V.seats.filter(s => s.who === 'bot'); return (l.find(s => s.side === side) || l[0])?.i ?? -1; };
  function gone(k) { const c = claims.get(k); if (!c) return; claims.delete(k); if (V.seats[c.i].who === k) V.stand(c.i); lead(); }
  V.on.tell = o => { if (claims.size ? mine || V.host : mine && watched) say(o); };
  return {
    claims, get mine() { return mine?.i ?? -1; }, get live() { return !!mine || claims.size > 0; }, free, lead,
    sit(i) { mine = { i, since: Math.round(now()) }; V.sit(i, 'me'); lead(); hi(); return i; },
    stand() { if (!mine) return; V.stand(mine.i); mine = null; say({ w: 'o' }); lead(); },
    hear(from, m) {
      const late = Math.max(0, Math.min(1.5, (now() - m.at) / 1000));
      if (m.w === 'o') return gone(from);
      if (m.w === 'i') {
        let c = claims.get(from); const fresh = !c; if (c && c.i !== m.i) { if (V.seats[c.i].who === from) V.stand(c.i); c = null; } if (!c) { c = { i: m.i, since: m.s }; claims.set(from, c); } c.heard = now(); const s = V.seats[c.i];
        if (s.who === 'me') { if (older(c, from, mine, id() || '') < 0) { V.stand(mine.i); V.sit(c.i, from); const to = free(s.side); if (to < 0) { mine = null; moved(-1); } else { mine.i = to; V.sit(to, 'me'); moved(to); hi(); } } } else if (s.who === 'bot' || !claims.has(s.who)) V.sit(c.i, from);
        if (s.who === from) V.place(c.i, m.x, m.z, m.u, m.v, Math.min(late, .3)); lead(); if (fresh) { if (mine) hi(); if (V.host) say(V.state()); } return;
      }
      if (!claims.has(from)) return; claims.get(from).heard = now(); V.hear(m, late);
    },
    update(dt) { for (const [k, c] of [...claims]) if (now() - c.heard > QUIET) gone(k); if (!mine) { watched = false; return; } if ((look -= dt) <= 0) { look = LOOK; const w = !claims.size && !!seen(); if (w && !watched) { hi(); state = 0; say(V.state()); } watched = w; } { const s = V.seats[mine.i]; if ((beat += dt) > ((claims.size || watched) && (moving || Math.hypot(s.vx, s.vz) > .3) ? (claims.size ? STEP : SLOW) : BEAT) || (claims.size || watched) && beat > (claims.size ? TURN : STEP) && Math.hypot(s.vx - told[0], s.vz - told[1]) > 1.6) hi(); } /* five times a second while you run, at once when you stop or turn: your friend sees you where you are */ if ((claims.size || watched) && V.host && (state += dt) > (claims.size ? STATE : REST)) { state = 0; say(V.state()); } },
    clear() { for (const k of [...claims.keys()]) gone(k); },
  };
}
