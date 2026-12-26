// What spells, cuts and equipment are worth: chains of real fights in which the charge goes along, played by simple players who see a warning late.
//   node tests/sky/tools/spell-force.mjs [chains for each kind of animal] [--rules <folder like web/sky/>] [--hero 10,20] [--gap -5,0,3,5,10] [--gear 0,6] [--who beginner,normal,good]
//        [--kind sword,bow] [--skills 1,54,8] [--group 3] [--long]     --long: against one giant that never falls, for the seconds between two charges
// Programs, not people: a comparison, never a promise.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { PEOPLE } from './hunt-people.mjs';
const DT = 1 / 60, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), roll = s => () => (s = s * 16807 % 2147483647) / 2147483647;
export const RANGED = { bow: 8, staff: 6.5, book: 5.5, wand: 5 }, KIN = ['vonkel', 'geodor', 'lumi', 'snippo', 'porsela', 'oeli', 'mosso', 'theepo'];
const PARTS = ['offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact'], SEE = { beginner: .6, normal: .85, good: 1 }; // how gladly it uses a spell that is ready
export async function load(from = new URL('../../../web/sky/', import.meta.url).href) {
  const at = p => import(new URL(p, from).href), [rules, hero, hunt, sp, uses, carry] = await Promise.all(['combat/rules.js', 'echo/rules/hero.js', 'echo/rules/hunt.js', 'echo/rules/spells.js', 'combat/rt_spells.js', 'combat/rt_carry.js'].map(at));
  const setFor = level => { const l = []; for (const q of [[1, 16], [54, 29, 23, 19], [8, 23, 19], [16, 23, 19]]) l.push([...q, 1, 16, 23, 19].find(id => hero.unlockAt(id) <= level && !l.includes(id))); return l; };
  const statsAt = (level, gear = 0, kind = 'sword', skills = setFor(level), weapon = null) => { const three = skills.length < 4 ? [...skills, [16, 23, 19, 1].find(id => !skills.includes(id))] : skills; return hunt.aloneStats(hero.statsOf({ ...hero.heroOf({}), level, skills: three, open: true, gear: { weapon: weapon || kind + Math.max(0, gear), ...(gear < 0 ? {} : Object.fromEntries(PARTS.map(k => [k, k + gear]))) } })); };
  function fight(stats, enemies, who, seed, { charge = null, limit = 180, endless = false } = {}) {
    const p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, F = rules.createCombat({ player: p, floor: () => 0, seed: seed * 31 + 7, stats, enemies, charge }), rand = roll(seed * 7919 + 13), r = (a, b) => a + (b - a) * rand(), q = PEOPLE[who];
    const keep = RANGED[stats.family], reach = keep ? keep + 1 : 3.4, out = { spell: 0, cut: 0, casts: {}, points: 0, lost: 0, most: 0, first: null }, one = {}; let mark = null, plan = null, next = 0, side = 1, dodged = false, tried = 0;
    const top = stats.skills.map(id => uses.needOf(id, stats.cdr, stats.up?.[id]));
    while (!F.result && F.t < limit) {
      const h = F.hero, live = F.enemies.filter(e => e.hp > 0), e = F.target?.hp > 0 ? F.target : live[0]; if (!e) break; const d = far(p, e), look = to(p, e), I = {}; let go = null, busy = false;
      const w = F.warnings.find(s => s.source.hp > 0); if (w?.source.cue !== mark) { mark = w?.source.cue; dodged = false; side = rand() < .5 ? -1 : 1; plan = mark && { from: F.t + q.react * r(.8, 1.3), heed: rand() < q.heed, dodge: rand() < q.dodge, wait: rand() < q.patient, lead: r(.05, .2) }; }
      if (d > (keep || 2.1)) go = look; else if (keep && d < 2.5) go = look + Math.PI;
      if (w && plan && F.t >= plan.from) { const off = to(p, w.source), left = w.at - mark.t + (w.move === 'charge' ? Math.max(0, far(p, w.source) - .45) / 23 : 0); if (plan.wait) { busy = true; go = null; }
        if (plan.heed) if (plan.dodge) { if (!dodged && left < plan.lead && !h.dodgeCd) { dodged = true; I.dodge = true; I.move = off + side * 1.5708; } } else if (w.locked && w.move !== 'wave') { go = off + side * 1.5708; busy = true; } }
      p.yaw = look; if (go !== null && !h.dodge) { const n = Math.min(7, go === look ? (d - (keep ? keep - .5 : 1.7)) / .8 * 7 : 7); p.x += Math.sin(go) * n * DT; p.z += Math.cos(go) * n * DT; }
      if (F.t >= next && !busy) { next = F.t + r(.7, 1.4) / q.rate; const id = !h.action && !h.rage && d < (keep ? 9 : 5) && stats.skills.slice(0, 3).reverse().find(id => id !== tried && uses.usesNow(F, id) >= 1 && !h.prime[id] && !(id === 1 && h.storm) && !(id === 19 && h.cloud) && !(id === 23 && h.ward) && (id !== 25 || h.hp < h.max * .8));
        if (id && rand() < SEE[who]) { I.skill = tried = id; next = F.t + .3; } else if (d < reach) { I.attack = true; tried = 0; } }
      const before = stats.skills.map(id => h.charge[id] || 0); if (!h.flight) p.ground = true; F.step(I); if (h.flight) p.y = 0;
      const k = stats.skills.findIndex((id, i) => before[i] < top[i] * .9 && (h.charge[id] || 0) > before[i]); if (k >= 0) out.points += (h.charge[stats.skills[k]] || 0) - before[k];
      for (const v of F.events) { if (v.type === 'hit') { out.first ??= F.t; const s = v.skill || h.rage && v.combo ? 'spell' : 'cut'; out[s] += v.amount; if (v.skill) { one[v.skill] = (one[v.skill] || 0) + v.amount; } } if (v.type === 'cast') out.casts[v.skill] = (out.casts[v.skill] || 0) + 1; if (v.type === 'hurt') out.lost += v.amount; }
      if (endless) { for (const x of F.enemies) x.hp = x.max; h.hp = h.max; }
    }
    return { ...out, one, t: F.t, win: F.result === 'win', left: h_(F), carry: carry.carryOut(F) };
  }
  const h_ = F => F.hero.hp / F.hero.max, foes = (species, level, group, seed) => group ? Array.from({ length: group }, (_, i) => ({ id: 'w' + i, species: KIN[(KIN.indexOf(species) + i * 3) % KIN.length], level, pack: group, x: [0, 2, -2.2, 1][i], y: 0, z: [4, 6, 5.6, 8][i], yaw: Math.PI })) : [{ id: 'one', species, level, x: 0, y: 0, z: 4, yaw: Math.PI }, { id: 'echo', species, level, x: seed % 2 ? 2 : -2, y: 0, z: 5.5, yaw: Math.PI }];
  function mean(stats, level, who, { n = 2, group = 0, chain = 3 } = {}) {
    const l = []; for (const s of KIN) for (let i = 1; i <= n; i++) { let c = null; for (let k = 0; k < chain; k++) { const f = fight(stats, foes(s, level, group, i + k), who, i * 97 + k * 13, { charge: c }); c = f.carry; if (k) l.push(f); } }
    const m = f => l.reduce((a, q) => a + f(q), 0) / l.length, won = l.filter(q => q.win), t = won.map(q => q.t).sort((a, b) => a - b); return { win: m(q => q.win), t: t[t.length >> 1] ?? NaN, left: won.reduce((a, q) => a + q.left, 0) / Math.max(1, won.length), share: l.reduce((a, q) => a + q.spell, 0) / Math.max(1, l.reduce((a, q) => a + q.spell + q.cut, 0)) };
  }
  // against one giant that never falls and never beats you: damage a second, share of the spells, seconds for one use of every class, what one cast does (share of its life)
  function long(stats, level, who = 'normal', seeds = 3, sec = 150) {
    let a = { points: 0, t: 0, spell: 0, cut: 0, casts: {}, one: {} }, max = 0; for (let s = 1; s <= seeds; s++) { const E = [{ id: 'nian', species: 'nian', boss: 'nian', level, x: 0, y: 0, z: 5 }], f = fight(stats, E, who, s * 11, { limit: sec, endless: true }); max = rules.createCombat({ player: { x: 0, y: 0, z: 0 }, enemies: E, stats, seed: 1 }).primary.max; for (const k of ['points', 't', 'spell', 'cut']) a[k] += f[k]; for (const k of ['casts', 'one']) for (const id in f[k]) a[k][id] = (a[k][id] || 0) + f[k][id]; }
    return { dps: (a.spell + a.cut) / a.t, share: a.spell / (a.spell + a.cut), need: Object.fromEntries(stats.skills.slice(0, 3).map(id => [id, uses.needOf(id, stats.cdr, stats.up?.[id]) / (a.points / a.t)])), every: Object.fromEntries(Object.entries(a.casts).map(([id, n]) => [id, a.t / n])), cast: Object.fromEntries(Object.entries(a.one).filter(([id]) => a.casts[id]).map(([id, n]) => [id, n / a.casts[id] / max])) };
  }
  return { statsAt, setFor, fight, mean, long, SPELLS: sp.SPELLS };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a.splice(i, 2)[1]; }, from = opt('--rules', null), R = await load(from ? pathToFileURL(from + '/').href : undefined), N = s => s.split(',').map(Number);
  const H = N(opt('--hero', '3,10,20,37')), G = N(opt('--gap', '0')), W = N(opt('--gear', '0,6')), who = opt('--who', 'beginner,normal').split(','), kinds = opt('--kind', 'sword').split(','), sk = opt('--skills', null), group = +opt('--group', 0), n = +a.find(q => +q) || 1, f = x => x.toFixed(1), pc = x => (100 * x).toFixed(0).padStart(4), ob = o => Object.entries(o).map(([k, v]) => k + ':' + (v < 1 ? v.toFixed(3) : v.toFixed(1))).join(' ');
  for (const k of kinds) for (const h of H) for (const g of W) { const s = R.statsAt(h, g, k, sk ? N(sk) : undefined);
    if (a.includes('--long')) { const q = R.long(s, h); console.log(`${k} hero ${h} gear ${g} atk ${s.attack.toFixed(2)} hp ${s.hp}  dps ${f(q.dps)} spells ${pc(q.share)} %  seconds to fill ${ob(q.need)}  one every ${ob(q.every)}  share of a giant ${ob(q.cast)}`); }
    else for (const gap of G) if (h + gap > 0) console.log(`${k} hero ${h} gap ${gap} gear ${g} ` + who.map(w => { const q = R.mean(s, h + gap, w, { n, group }); return `| ${w} win${pc(q.win)} ${f(q.t)} s left${pc(q.left)} spells${pc(q.share)}`; }).join(' ')); }
}
