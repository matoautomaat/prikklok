// What share of a giant's life does each ultimate take, with one saved and with three, cast on a giant that is still whole?
//   node tests/sky/tools/ult-share.mjs [giant nian] [--level 45] [--as 0: the giant's level, 0 = its own] [--gear 0..6, -1 = what you start with] [--free: no borders, the whole strength] [--rules <folder like web/sky/>] [--n 6 dice] [--at .75: the life it still has]
// 40 and 55 work through your own blows: there you strike for as long as it lasts, and what the same blows do without it is taken off. Nobody is hit meanwhile: a comparison, never a promise.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { load } from './hunt-giants.mjs';
export const ULTS = [8, 37, 40, 47, 48, 49, 53, 55, 57, 58, 59, 60, 61, 64, 65, 66, 67];
export async function share(base = new URL('../../../web/sky/', import.meta.url).href) {
  const R = await load(base), at = p => import(new URL(p, base).href), [sim, rec, open, hunt, version, spells, uses] = await Promise.all(['sim.js', 'combat/profile_record.js', 'combat/profile_open.js', 'echo/rules/hunt.js', 'combat/profile_version.js', 'echo/rules/spells.js', 'combat/rt_spells.js'].map(at));
  const NOW = 1760000000000;
  function one(giant, id, n, { level = 45, as = 0, gear = -1, free = false, seed = 1, life = 1 } = {}) {
    const { C, land } = R.C(giant), g = C.guards.find(q => q.id === giant), s = open.lairSpot(g), d = Math.hypot(g.stand.x - s.x, g.stand.z - s.z), k = 4.2 / d, p = Object.assign(sim.newRunner('me'), { x: s.x + (g.stand.x - s.x) * k, z: s.z + (g.stand.z - s.z) * k, y: g.stand.y, yaw: g.stand.yaw, ground: true });
    R.use(id || 8); const stats = { ...hunt.aloneStats(R.stats(level, gear)), crit: 0 }, lairs = Object.fromEntries(C.guards.map(q => [q.id, { n: 1 }]));
    const D = rec.beginOpen({ do: async () => ({}) }, { C, player: p, ticket: { hunt: 'h', at: NOW, setup: { version: version.HUNT_VERSION, map: C.seed, land, seed: seed * 7919 + 11, stats, charge: {}, animals: [{ ...hunt.giantFor({ lair: { id: giant, at: NOW }, giants: lairs }, giant, NOW, {}), level: as || g.team[0][1] }] } }, animals: [{ id: giant, ...s }], at: NOW }), F = D.F, e = F.primary;
    if (free) e.hp = e.max * 20; else if (life < 1) { e.hp = Math.round(e.max * life); for (let i = 0; i < 300 && (e.phase < 2) !== (life > .7); i++) D.advance({ x: 0, z: 0 }); } const from = e.hp, strikes = id === 40 || id === 55 || !id; if (id) F.hero.charge[id] = n * spells.needOf(id, F.stats.cdr, F.stats.up?.[id]); let low = 0, parts = e.phase, skipped = false;
    for (let i = 0, t = 0; i < (strikes ? 900 : 600) && !F.result; i++) {
      F.hero.hp = F.hero.max; F.hero.safe = Math.max(F.hero.safe || 0, .5); e.cue = null; e.string = null; e.rest = 9; e.stun = 0; const I = { x: 0, z: 0 }; p.yaw = Math.atan2(e.x - p.x, e.z - p.z);
      if (id && i < 4) { I.skill = i ? 0 : id; I.held = id; } else if (strikes && i > 60 && i % 20 === 0) I.attack = true;
      D.advance(I); if (e.phase > parts + 1) skipped = true; parts = e.phase; low = from - e.hp;
    }
    return { share: low / e.max, phase: e.phase, skipped };
  }
  const mean = (giant, id, n, o = {}) => { let sum = 0; const N = o.n || 6; for (let s = 1; s <= N; s++) { const l = one(giant, id, n, { ...o, seed: s }).share; sum += id === 40 || id === 55 ? l - one(giant, 0, 0, { ...o, seed: s }).share : l; } return sum / N; };
  return { one, mean };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a.splice(i, 2)[1]; }, from = opt('--rules', null), o = { level: +opt('--level', 45), as: +opt('--as', 0), gear: +opt('--gear', -1), n: +opt('--n', 6), life: +opt('--at', 1), free: a.includes('--free') }, giant = a.find(q => !q.startsWith('-')) || 'nian', S = await share(from ? pathToFileURL(from + '/').href : undefined), pc = v => (100 * v).toFixed(1).padStart(6);
  console.log(giant, JSON.stringify(o), '\n  id   one  three'); for (const id of ULTS) console.log(String(id).padStart(4), pc(S.mean(giant, id, 1, o)), pc(S.mean(giant, id, 3, o)));
}
