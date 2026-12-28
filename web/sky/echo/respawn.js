// When a beaten animal is back (the owner, 27-12-2026: "they can spawn fast, but not too fast"). The clock of the service (rules/wilds.js: a new life every 90 seconds)
// stays as it is; the page only shows nobody at a place until its time is over, counted from the moment it fell. So one that fell at the very end of its life
// is not back after a few seconds. Kept in the browser, so opening the page again brings nobody back sooner.
//   const R = createRespawn({ now, memory })     now() -> the clock of the service, ms
//   R.fell(wild, already)       it was beaten, by you or by a friend you see; already: so many seconds of its time are over (one that nobody beat, but whose place is taken)
//   R.undo(wild)                it did not count after all: its place is free at once
//   R.left(wild) -> seconds     until somebody may stand there, or null: nobody fell there lately. Below zero: it may, and waits only because you stand on its place
// THE DEMON CASTLE (the owner, 28-12-2026: "in the demon level the monsters respawn too fast"): a yard you cleared stays empty for six minutes after the last one that fell, so you can walk the
// whole castle and back. createYards keeps that, per yard and also after opening the page again. Who still stood when you ran away stands there again as always; the places of who fell stay empty.
//   const Y = createYards({ now, memory })     Y.fell(foe, up)  up: the places of its yard where somebody still stands    Y.undo(foe)
//   Y.left(foe) -> seconds, below zero: it may, as soon as `unseen` says so; null: nothing fell there      Y.back(foe)  they are there again
//   unseen(rest, d, seen) -> may they come now?  d: metres to the middle of the yard   seen: you look at it
import { isFoe } from './rules/species.js';
export const AWAY = 120, POLITE = 30, KEEP_OFF = 12; // seconds; so much longer while you stand within KEEP_OFF metres
const NAME = 'echo.fell', LONG = (AWAY + POLITE) * 1000, windowOf = id => String(id).split('.').pop();

export function createRespawn({ now, memory = null }) {
  const homes = new Map(); // home -> { slot: [when, window, a pack?] }
  const old = t => { for (const [h, l] of homes) { for (const k in l) if (t - l[k][0] > LONG || l[k][0] > t + 5000 /* another clock */) delete l[k]; if (!Object.keys(l).length) homes.delete(h); } };
  const keep = () => { try { memory?.setItem(NAME, JSON.stringify([...homes])); } catch { /* full or closed */ } };
  try { for (const [h, l] of JSON.parse(memory?.getItem(NAME) || '[]')) for (const k in l) if (Array.isArray(l[k]) && Number.isFinite(l[k][0])) { if (!homes.has(h)) homes.set(h, {}); homes.get(h)[k] = l[k]; } } catch { /* nothing kept */ }
  const together = w => w.herd > 1 || isFoe(w.species) /* THE HERD */;
  return {
    fell(w, already = 0) { const t = now(); old(t); const l = homes.get(w.home) || {}; homes.set(w.home, l); l[w.slot] = [t - already * 1000, windowOf(w.id), together(w) ? 1 : 0]; keep(); },
    undo(w) { const l = homes.get(w.home); if (l) { delete l[w.slot]; if (!Object.keys(l).length) homes.delete(w.home); keep(); } },
    // One of a pack waits for the last that fell of all of them, and so does whoever comes there after a pack; who lives alone waits for his own place, and for the whole
    // home when the next six minutes have begun: they are dealt anew then, and a new one in the place beside it is no other thing than the same one back at once.
    left(w) {
      const l = homes.get(w.home); if (!l) return null; const t = now(), n = windowOf(w.id); let at = -Infinity;
      for (const k in l) if (+k === w.slot || together(w) || l[k][2] || l[k][1] !== n) at = Math.max(at, l[k][0]);
      return t - at > LONG || at > t + 5000 ? null : AWAY - (t - at) / 1000;
    },
  };
}

export const YARD = { away: 360, clear: 25, polite: 120, near: 12, keep: 1800 }; // seconds; metres; so much longer it waits for you to look away; never nearer than this; after so long it is forgotten
export const unseen = (rest, d, seen) => rest <= 0 && (rest > -YARD.polite ? d > YARD.clear && !seen : d > YARD.clear || d > YARD.near && !seen);
export function createYards({ now, memory = null }) {
  const NAME = 'echo.yards', yards = new Map(); // yard -> { at: when the last one fell, out: places of who fell, up: places of who still stood }
  const good = e => e && Number.isFinite(e.at) && Array.isArray(e.out) && Array.isArray(e.up), stale = (e, t) => t - e.at > YARD.keep * 1000 || e.at > t + 5000; /* another clock */
  const keep = () => { try { memory?.setItem(NAME, JSON.stringify([...yards])); } catch { /* full or closed */ } };
  try { for (const [h, e] of JSON.parse(memory?.getItem(NAME) || '[]')) if (good(e)) yards.set(h, e); } catch { /* nothing kept */ }
  return {
    fell(w, up = []) { const t = now(); for (const [h, e] of yards) if (stale(e, t)) yards.delete(h); const e = yards.get(w.home) || { out: [] }; yards.set(w.home, { at: t, out: [...new Set([...e.out, w.slot])], up: up.filter(k => k !== w.slot) }); keep(); },
    undo(w) { const e = yards.get(w.home); if (!e) return; e.out = e.out.filter(k => k !== w.slot); if (!e.up.includes(w.slot)) e.up.push(w.slot); if (!e.out.length) yards.delete(w.home); keep(); },
    left(w) { const e = yards.get(w.home), t = now(); return !e || stale(e, t) || e.up.includes(w.slot) ? null : YARD.away - (t - e.at) / 1000; },
    back(w) { if (yards.delete(w.home)) keep(); },
  };
}
