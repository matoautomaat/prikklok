// WOLKENTUIN, playing together: one clock for everything that goes by itself, so that two phones in one land see the same stone, boat and dragon in the
// same place. The service says what time it is in its answer to `together`; half of the time the question took is the most this can be off.
//   const S = createSame({ store, T })     store(): ms, the clock of store.js (up to 1.5 s off, and the race and the fights stay on that one)
//   S.measure(server, sent, got, fresh)    an answer: what the service said, and when it was asked and heard on T.now(). fresh: forget the one before
//   S.now()                                ms, the same on every phone; without an answer the clock of the store
//   S.steer(W, { hold, ride, C })          before every step of the rules: brings W.t to it, a little faster or slower, never with a jump you could see.
//                                          hold: a fight or a race runs, that clock is written down, nothing is touched; ride: you stand on something that moves
//   S.skip()                               nothing that moves is in the picture now (you step into a dream): the next steer may jump
//   S.beat(dt)                            s, for what only sways (the great turtles, the boat, wind): the same on every phone, never back and never a jump; once in two hours it begins again
//   S.on = true                            only while you play together
//   S.with                                somebody else is here: then the animals keep to their turns (same_wild.js)
//   S.folk                                 where your friends are, for who looks round at people (friends.js fills it, same_wild.js reads it)
export const DAY = 1440, BACK = 600, MOST = 0.25; // s in a day of the isles, after which W.t begins again (combat/profile_open.js: clockOf); ms we stay behind, so that a fight never begins in the future; how much faster or slower at most
const SWAY = 7200; // s: short enough that a shader still counts it finely
const near = (a, n) => a - n * Math.round(a / n);

// what remembers a moment of W.t goes along when that is put somewhere else: old planks, broken stones, puddles
function put(W, C, t) { const d = t - W.t; W.t = t; for (const s of C?.crumbles || []) if (s.trod != null) s.trod += d; for (const s of C?.cracks || []) if (s.broke != null) s.broke += d; for (const u of W.puddles || []) u.until += d; }

export function createSame({ store = Date.now, T = { now: () => performance.now() } } = {}) {
  let at = null, off = 0, last = null, sway = null;
  return {
    on: false, with: false, folk: [], get known() { return at != null; }, get about() { return at; }, // about: at most so many ms off
    measure(server, sent, got, fresh = true) {
      const wide = (got - sent) / 2; if (!(server > 0) || !(wide >= 0) || !Number.isFinite(server + sent + got) || wide > 5000 || !fresh && at != null && wide >= at) return false;
      const o = server - (sent + got) / 2; if (Math.abs(o + got - store()) > 60000) return false; // nonsense: then rather the clock of before
      at = wide; off = o; return true;
    },
    now: () => (at == null ? store() : T.now() + off),
    beat(dt) { const want = (this.now() / 1000 % SWAY + SWAY) % SWAY; if (sway == null) return sway = want; const d = near(want - sway - dt, SWAY); sway = Math.abs(d) > 5 ? want : ((sway + dt + Math.max(-dt * MOST, Math.min(dt * MOST, d * 0.5))) % SWAY + SWAY) % SWAY; return sway; },
    want() { return ((this.now() - BACK) / 1000 % DAY + DAY) % DAY; }, // what W.t should be
    skip() { last = null; }, // you are being put elsewhere and see nothing move: the next step may go to the right time at once
    steer(W, { hold = false, ride = false, C = null } = {}, step = 1 / 60) { // -> how much faster it goes now (0: as always)
      const t = T.now(), gone = last == null || t - last > 1000; last = t; if (!this.on || hold) return 0; // gone: no step for a second, a book was open or the phone was away. Nobody saw anything move
      const want = this.want(), d = near(want - W.t, DAY); if (!ride && (gone && Math.abs(d) > 0.3 || W.t - want > DAY / 2)) { put(W, C, want); return 0; }
      if (Math.abs(d) < 0.015) return 0; const k = Math.max(-MOST, Math.min(MOST, d * 0.25)); W.t += step * k; return k;
    },
  };
}
