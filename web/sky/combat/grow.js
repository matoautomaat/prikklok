// Your level and the points towards the next one, and the moment you go up. Only the rules of when; what it looks like: grow_bar.js.
// tell(r)      r: what came in, from between(). The hero in it is how you stand AFTER it.
// step(dt, s)  s: { fight, danger, away } -> what to show now. A new level waits until the danger has passed.
import { nextXP, unlockAt } from '../echo/rules/hero.js';
import { reachOf } from '../echo/rules/mood.js';
import { SKILLS } from './rt_skills.js';

export const FILL = .26, STAY = 3.4, SHOW = .9, FADE = .35, CALM = .45;
const part = (level, xp) => { const n = nextXP(level); return n ? Math.max(0, Math.min(1, xp / n)) : 1; };

// Where the bar runs from and to. Up a level: it runs full first, and then stands at what is left over.
export function run(h, xp = 0, levels = 0) {
  const to = part(h.level, h.xp), was = levels > 0 ? part(h.level - levels, Math.max(0, startOf(h, xp, levels))) : part(h.level, h.xp - xp);
  return { level: h.level, full: !nextXP(h.level), xp: h.xp, next: nextXP(h.level), from: levels > 0 ? was : Math.min(was, to), to: levels > 0 ? 1 : to, rest: to };
}
// How many points you had in the old level: what you have now, plus what the levels in between took, less what came in.
function startOf(h, xp, levels) { let n = h.xp - xp; for (let l = h.level - levels; l < h.level; l++) n += nextXP(l); return n; }

// All points of a hero together, and what came in between two looks at the same hero: from a win, a scan, a task, anything.
export const total = h => { let n = h.xp || 0; for (let l = 1; l < h.level; l++) n += nextXP(l); return n; };
export function between(a, b) {
  if (!a || !b) return null;
  const xp = total(b) - total(a), levels = b.level - a.level; if (xp <= 0 || levels < 0) return null;
  return { xp, levels, hero: b, opened: levels && !b.sovereign ? Object.keys(SKILLS).map(Number).filter(id => unlockAt(id) > reachOf(a) && unlockAt(id) <= b.level) : [] };
}

export function createGrowth() {
  let bar = null, age = 0, wait = null, calm = 0, up = null, since = 0;
  return {
    tell(r) {
      if (!r?.hero || !(r.xp > 0 || r.levels > 0)) return;
      bar = run(r.hero, r.xp, r.levels); age = 0;
      if (r.levels > 0) { wait = { level: r.hero.level, full: !nextXP(r.hero.level), opened: [...new Set([...(wait?.opened || []), ...(r.opened || [])])] }; }
    },
    step(dt, { fight = false, danger = false, away = false } = {}) {
      let rang = false;
      if (away) return { bar: null, up: null, rang }; // behind a page: it waits
      if (bar) { age = fight ? Math.max(age, Math.min(FILL * 2, age + dt)) : age + dt; if (age > STAY && !wait && !up) bar = null; }
      calm = fight || danger ? 0 : calm + dt;
      if (up) { since += dt; if (since > SHOW + FADE || fight) up = null; }
      if (wait) { if (calm >= CALM && !up) { up = wait; wait = null; since = 0; rang = true; age = Math.min(age, FILL); } }
      const k = bar ? Math.min(1, age / FILL) : 0, e = 1 - (1 - k) ** 3;
      return { rang, up: up && { ...up, age: since, fade: Math.max(0, Math.min(1, (SHOW + FADE - since) / FADE)) },
        bar: bar && { ...bar, k: age >= FILL * 1.6 ? bar.rest : bar.from + (bar.to - bar.from) * e, fade: Math.min(1, age / .12, Math.max(0, (STAY - age) / .3 + (wait || up ? 9 : 0))) } };
    },
    get waiting() { return !!wait; },
  };
}
