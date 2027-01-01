// WOLKENTUIN, the Hundred-Year Night, a part: THE DREAM CLIMB. Owner: the dream session. Where everything hangs: dream_plan.js; the climb itself: dream_climb.js; night, moon, stars and petals: dream_sky.js; how it looks: dream_shapes.js.
//   create(K) -> { start(finished, left), stop(), update(dt), late(), near, dispose(), hide(yes), climb }
//   start(finished, left): you are put on PLACES.foot. finished() when you stand on PLACES.arena, up at the top: a promise that says whether the service knows it (else it asks again after a while); left(): you woke up or went elsewhere. Falling = back where you last stood, nothing lost
//   guest(stay): a friend dreams and you are not: the same pieces for you too, or you fall through what carries him. Nothing is counted. They stay while stay() says so, and you see them only up there
//   hide(true): the fight draws a floor of its own
//   From create() until dispose() there is the round floor at the top (PLACES.arena), and the night around whoever is up there; also when the game was opened again just now. Who walks off the edge is back on it
//   K.X.w.dreaming: { key, text, icon } while you are in the dream, for the line at the top (../haunt.js), else null
import { createDream } from './dream_climb.js';
import { createNight } from './dream_sky.js';
export function create(K) {
  const D = createDream(K.X), N = createNight(K), w = K.w, { arena, bed } = K.places; let done = null, left = null, stay = null, busy = false, wait = 0, away = 0, lit = false, song = -1, T = 0; const same = K.X.same;
  const up = () => K.me.y > arena.y - 45 && Math.hypot(K.me.x - arena.x, K.me.z - arena.z) < 80, W = K.X.W, clock = () => W?.t ?? T;
  const over = () => { const f = left; done = left = stay = null; D.close(); f?.(); }, leave = () => { over(); K.hop({ x: bed.x, y: K.ground(bed.x, bed.z) + .05, z: bed.z + 2, yaw: Math.PI }); }; D.onLeave = leave;
  let dim = false; function fog(yes) { if (dim === yes) return; dim = yes; const e = globalThis.document?.querySelector?.('.sky-cloud'); if (e) e.style.background = yes ? 'radial-gradient(ellipse at 50% 46%, rgba(58,40,92,.97) 20%, rgba(22,16,48,.98) 75%)' : ''; } // the cloud at a fall is of the night here, not white
  function light(yes) { if (lit === yes) return; lit = yes; K.look.tint?.(yes ? 'moon' : null, .85); w.dreaming = null; } // the light of a moonlit night, in place of the grey of the haunted garden
  return {
    climb: D, hide(yes) { D.arena.visible = !yes; },
    get guest_() { return !!stay; },
    guest(f) { if (stay || done || D.on) return; stay = f; done = () => true; left = null; busy = false; wait = away = 0; D.open({ guest: true }); },
    start(f, g) { if (stay) { stay = null; D.close(); } done = f; left = g; busy = false; wait = away = 0; D.open(); K.hop({ ...D.foot, y: D.foot.y + .05, yaw: D.plan[0].h }); },
    stop() { done = left = stay = null; D.close(); },
    update(dt) {
      T += dt; const here = up(); if (done && D.at <= 0 && same?.on && same.known && Math.abs(same.want() - W.t) > .3) same.skip(); /* still on the first garden: the clock that all of us share comes at once, then the chandelier swings the same for everybody */ if (stay && D.at <= 0 && here && same?.on && same.known && Math.abs(same.want() - W.t) > .3) same.skip(); D.update(dt); if (stay && D.group) D.group.visible = here; light(here && !K.fight()); N.update(dt, here); w.dreaming = here && done ? D.wish : null; fog(!!w.dreaming);
      if (here) { const b = Math.floor(clock() / BEAT); if (b !== song) { if (song >= 0 && !K.fight()) D.chime(b); song = b; } } // her lullaby on a music box: by the clock of the isles, so friends hear and see the same note
      if (done && D.top) { if (!busy && (wait -= dt) <= 0) { const f = done; busy = true; Promise.resolve(f()).catch(() => false).then(ok => { busy = false; wait = 8; if (ok !== false && done === f) done = left = null; }); } } else if (stay ? !here && !stay() : done && !here && !(K.X.p.dead > 0) && (away += dt) > 1.5) over(); else if (here) away = 0; // the map took you elsewhere: the dream lets go of you
    },
    late() { N.late(); },
    get near() { return done ? D.near : null; },
    dispose() { done = null; light(false); fog(false); w.dreaming = null; D.dispose(); N.dispose(); },
  };
}
export const BEAT = .75; // 1440 s of the clock are a whole number of these
