// How much a level matters: one wild animal, plain blows only, ordinary things on. For every hero level and animal level: blows until it falls, seconds,
// and how much of your life its blows take in ten seconds when you never dodge.
//   node tests/sky/tools/power.mjs [--rules <folder like web/sky/>] [--hero 10,20,37] [--foe 4,12,20,30,37] [--elder]
// A program that stands there and cuts: a comparison, never a promise.
import { pathToFileURL, fileURLToPath } from 'node:url';
export async function load(from = new URL('../../../web/sky/', import.meta.url).href) {
  const at = p => import(new URL(p, from).href), [rules, hero, hunt] = await Promise.all(['combat/rules.js', 'echo/rules/hero.js', 'echo/rules/hunt.js'].map(at));
  const gearOf = l => (l < 5 ? 0 : l < 15 ? 1 : l < 30 ? 2 : 3); // what somebody of that level wears
  const statsAt = (level, gear = gearOf(level), family = 'sword') => hunt.aloneStats(hero.statsOf({ ...hero.heroOf({}), level, gear: { weapon: family + gear, ...Object.fromEntries(['offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact'].map(k => [k, k + gear])) } }));
  function one(level, foe, species, seed, { elder = false, tale, gear, family, echo = false } = {}) {
    const stats = statsAt(level, gear, family), p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true };
    const F = rules.createCombat({ player: p, floor: () => 0, seed, stats, enemies: [{ id: 'a', species, level: foe, x: 0, y: 0, z: 2.2, yaw: Math.PI, elder, tale }, ...(echo ? [{ id: 'echo', species, level: foe, x: 1, y: 0, z: 3, yaw: Math.PI }] : [])] });
    let first = null, hits = 0, lost = 0, big = 0, i = 0;
    for (; i < 60 * 180 && !F.result; i++) {
      const e = F.primary, d = Math.hypot(e.x - p.x, e.z - p.z); if (d > 1.9 && !F.hero.dodge) { p.x += (e.x - p.x) / d * .09; p.z += (e.z - p.z) / d * .09; } p.yaw = Math.atan2(e.x - p.x, e.z - p.z);
      F.step({ attack: i % 20 === 0 });
      for (const v of F.events) { if (v.type === 'hit' && v.combo && v.to === F.primary) { hits++; first ??= i; } if (v.type === 'hurt') { lost += v.amount; big = Math.max(big, v.amount); } } F.hero.hp = F.hero.max;
    }
    const s = (i - (first ?? i)) / 60; return { hits, s, lost: lost / F.hero.max / Math.max(1, i / 60) * 10, big: big / F.hero.max };
  }
  const KIN = ['vonkel', 'geodor', 'lumi', 'snippo', 'porsela', 'oeli'];
  return { statsAt, one, mean(level, foe, o) { const l = KIN.flatMap(k => [1, 2, 3].map(s => one(level, foe, k, s * 31, o))), m = f => l.reduce((n, q) => n + f(q), 0) / l.length; return { hits: m(q => q.hits), s: m(q => q.s), lost: m(q => q.lost), big: Math.max(...l.map(q => q.big)), most: Math.max(...l.map(q => q.hits)) }; } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a[i + 1]; }, from = opt('--rules', null), R = await load(from ? pathToFileURL(from + '/').href : undefined);
  console.log('hero foe   gap  blows  seconds  life lost in 10 s  biggest blow');
  for (const h of opt('--hero', '10,20,37').split(',').map(Number)) for (const f of opt('--foe', '4,12,20,30,37').split(',').map(Number)) { const q = R.mean(h, f, { elder: a.includes('--elder') }); console.log(`${String(h).padStart(4)} ${String(f).padStart(3)} ${String(f - h).padStart(5)} ${q.hits.toFixed(1).padStart(6)} ${q.s.toFixed(1).padStart(8)} ${(q.lost * 100).toFixed(0).padStart(12)} % ${(q.big * 100).toFixed(0).padStart(12)} %`); }
}
