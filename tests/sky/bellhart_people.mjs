// Not a test: a model of an ordinary phone player for the balance of a hunt. Sees a warning late, sometimes not at all, walks out of it or presses dodge
// (which has its pause), otherwise cuts, now and then a spell. react, spread: seconds; miss: share of the warnings never seen; tap, skill: ticks.
import { contains as C } from '../../web/sky/combat/rt_space.js';
export const PEOPLE = { good: { react: .28, miss: .08, tap: 20 }, normal: {}, slow: { react: .5, miss: .28, tap: 30, skill: 700 }, beginner: { react: .6, miss: .4, tap: 36, skill: 0 } };
export function human(d, { seed = 1, react = .38, spread = .16, miss = .18, tap = 24, skill = 420, max = 14400, see = () => {} } = {}) {
  let r = seed * 7919 + 13; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
  const seen = new Map(); let n = 0;
  for (let i = 0; i < max && !d.F.result; i++) {
    const F = d.F, { player: p, primary: e, hero } = F, to = Math.atan2(e.x - p.x, e.z - p.z);
    for (const w of F.warnings) if (!seen.has(w)) seen.set(w, { at: F.t + react + (rnd() - .5) * 2 * spread, miss: rnd() < miss });
    const known = F.warnings.filter(w => !w.started && F.t >= seen.get(w).at && !seen.get(w).miss), near = known.filter(w => C(w, p));
    let way = to, go = Math.hypot(p.x - e.x, p.z - e.z) > 3, dodge = false;
    if (near.length) {
      const free = [1.57, -1.57, 3.14, 2.3, -2.3].map(a => to + a).find(a => { const q = { x: p.x + Math.sin(a) * 4, y: p.y, z: p.z + Math.cos(a) * 4 }; return Number.isFinite(F.floor(q.x, q.z, p.y)) && !near.some(w => C(w, q)) && Math.hypot(q.x - e.home.x, q.z - e.home.z) < 16; }) ?? to + 1.57;
      way = free; go = true; dodge = !hero.dodgeCd && near.some(w => w.progress > .55);
    }
    if (!Number.isFinite(F.floor(p.x + Math.sin(way), p.z + Math.cos(way), p.y))) go = false;
    const S = F.stats.skills || [];
    d.advance({ x: go ? Math.sin(way) : 0, z: go ? Math.cos(way) : 0, dodge, move: way, attack: !near.length && i % tap === 0, ...(skill && !near.length && i % skill === 60 && S.length ? { skill: S[n++ % S.length] } : {}) }); see(F);
  }
  return d.F;
}
