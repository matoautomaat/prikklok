// The ordinary animals of every land: how hard is a fight at your own level, and five levels above it (the red number on its name)?
//   node tests/sky/tools/wild-lands.mjs [lands, or all] [--n fights for each kind] [--at 6,12,20,30] [--above 0,5] [--group 1|2|3] [--gear rarity] [--set best|plain] [--kinds] [--no-echo] [--leave part of your life at which you walk away (2: at once)] [--rules <folder like web/sky/>] [--keen '{"force":[1,1]}': try other numbers of rt_keen.js, --ease the same for EASE]
// The players are those of hunt-giants.mjs (careless, normal, good) and a clumsy one with weak gear. Programs, not people: a comparison, never a promise. Flat ground, the real rules, the real animals of the service and the strength it gives you.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { WHO as THREE } from './hunt-giants.mjs';

// The fourth one: hardly casts, sees late, presses the dodge button late, taps on, and wears what was found some levels ago.
export const WHO = { ...THREE, clumsy: { rate: 2.2, heed: .5, dodge: .4, react: .5, greedy: .6, spell: .12, ring: .5, late: .1, poor: 1 }, press: { rate: 5, heed: 0, dodge: 0, react: .4, greedy: 1, spell: 0, ring: 0 } }; // press: only the blow button, sees nothing

const DT = 1 / 60, roll = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const GEAR = level => level < 6 ? 0 : level < 14 ? 1 : level < 26 ? 2 : 3; // what somebody of that level has found by then: a careful guess
export async function load(from = new URL('../../../web/sky/', import.meta.url).href) {
  const at = p => import(new URL(p, from).href), [rules, hero, spells, uses, evade, lands, wilds, hunt, open] = await Promise.all(['combat/rules.js', 'echo/rules/hero.js', 'echo/rules/spells.js', 'combat/rt_spells.js', 'combat/rt_evade.js', 'echo/rules/lands.js', 'echo/rules/wilds.js', 'echo/rules/hunt.js', 'combat/profile_open.js'].map(at));
  // who lives where, and at which level
  const LIVES = {}, REAL = {}; for (const k in lands.LANDS) { const H = lands.LANDS[k].HOMES; if (!H?.length) continue; const l = LIVES[k] = {}; for (let i = 0; i < 80; i++) for (const w of wilds.wildsAt(1.8e12 + i * 97000, H)) { const a = l[w.species] ||= [99, 0]; a[0] = Math.min(a[0], w.level); a[1] = Math.max(a[1], w.level); (REAL[w.species] ||= []).push(w); } }
  // the animals themselves, as the service gives them (wildsAt) and as a fight takes them (fighter): the nearest level of that kind there is, put on the level asked for
  const real = (species, level, i) => { const l = REAL[species], best = l.filter(w => w.level === level), from = best.length ? best : l; return open.fighter({ ...from[(i * 7919) % from.length], level, capturable: false }); };
  // the same animals whoever lives in the lands: every temper in turn, a seed of its own. For a bar that a new land may not move
  const TEMPERS = ['calm', 'playful', 'shy', 'proud', 'brave'], still = (species, level, i) => open.fighter({ id: 'fixed', home: 'fixed', slot: 0, area: 'meadow', species, stage: 0, level, temper: TEMPERS[i % 5], hue: 'plain', seed: (i * 104729 + 7919) * 48271 % 2147483647, capturable: false });
  function stats(level, gear, set, weapon = 'sword') {
    const h = { ...hero.heroOf({}), level, skills: [] }, G = gear < 1 ? h.gear : { weapon: hero.ITEMS[weapon] ? weapon : weapon + gear, ...Object.fromEntries(['offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact'].map(k => [k, k + gear])) };
    const rows = set === 'plain' ? [[21, 1, 16], [54, 29, 23, 19], [49, 23, 19], [1, 16, 23, 19]] : [[38], [39, 23], [37, 8, 1], [1, 16, 23, 19]]; // best: near the top at every level (own-force.mjs best), and it goes with every weapon
    for (const l of rows) h.skills.push([...l, 1, 16, 19, 23].find(id => hero.unlockAt(id) <= level && !h.skills.includes(id)));
    return hunt.aloneStats(hero.statsOf({ ...h, gear: G })); // as readyHunt gives them to somebody who fights alone
  }
  function fight(species, kind, { level, above = 0, seed = 1, group = 1, story = false, gear = Math.max(0, GEAR(level) - (WHO[kind].poor || 0)), set = WHO[kind].poor ? 'plain' : 'best', most = 10800, leave = 0, echo = group === 1, herd = false /* PACKS: one kind with its leader, a level higher (packs.mjs) */, mates = false, each = null, fixed = false /* not the animals of the lands: always the same ones */, saved = 0 /* so many whole ultimates you walk in with */, weapon = 'sword' /* a kind, or one with a name of its own */, spell = WHO[kind].spell, great = 0 /* which one: in the place of your last skill, whatever weapon it asks for */ } = {}) {
    const q = { ...WHO[kind], spell }, rand = roll(seed * 104729 + 7), r = (a, b) => a + (b - a) * rand(), p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true };
    const st = stats(level, gear, set, weapon); if (great) { const old = st.skills.find(spells.isUltimate) ?? st.skills.at(-1); st.skills = [...st.skills.filter(id => id !== old), great]; st.ranks = { ...st.ranks, [great]: st.ranks?.[old] || 1 }; }
    const F = rules.createCombat({ player: p, stats: st, seed: seed * 7919 + 11, floor: () => 0, enemies: Array.from({ length: group }, (_, i) => ({ ...(fixed ? still : real)(species, level + above, seed + i), id: 'w' + i, ...(story && { story }), x: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 2.4, y: 0, z: 5 + i, yaw: Math.PI, ...(group > 1 ? { pack: group } : {}), herd: herd ? group : undefined, chief: herd && !i || undefined, ...(herd && { species, stage: i ? 0 : 1, level: level + above + (i ? 0 : 1), mates: mates || undefined }) })).concat(echo ? [{ id: 'echo', species, level: level + above, x: 2.08, y: 0, z: 6.72, yaw: Math.PI, capturable: false }] : []) }); // echo: whoever is alone brings one, as in the open world (integration.js second)
    for (const id of saved ? F.stats.skills.filter(spells.isUltimate) : []) F.hero.charge[id] = saved * spells.needOf(id, F.stats.cdr, F.stats.up?.[id]);
    const seen = new Map(), out = { hits: {}, lost: 0, blows: 0, most: 0 }; let next = 0, way = null, till = 0, tried = 0, off = null, turnTo = rand() < .5 ? 1 : -1;
    while (!F.result && F.frame < most) {
      if (!F.enemies.some(z => z.hp > 0)) { F.step({}); continue; } /* all down, the fight not yet over (older rules) */ const h = F.hero, e = F.target?.hp > 0 ? F.target : F.enemies.find(z => z.hp > 0), dd = far(p, e), look = to(p, e), I = {}; let go = null; const mind = [];
      for (const w of F.warnings) {
        if (w.done || w.tagged && !w.lies) continue; const cue = w.source.cue, key = w.lies ? w : cue?.marks.includes(w) ? cue : w; let o = seen.get(key);
        if (!o) seen.set(key, o = { at: F.t + q.react * r(.8, 1.35), heed: rand() < (w.lies || w.lasts ? q.ring : q.heed), roll: rand() < q.dodge, lead: r(.06, .24) - (q.late || 0), greedy: rand() < q.greedy });
        if (F.t >= o.at && o.heed) mind.push([w, o]);
      }
      const inside = (at, m) => mind.some(([w]) => evade.reached(w, at, m)), soon = ([w]) => (w.at ?? 0) - (w.source.cue?.marks.includes(w) ? w.source.cue.t : w.t || 0);
      const near = mind.filter(([w]) => evade.reached(w, p, .35)).sort((a, b) => soon(a) - soon(b))[0];
      if (near && F.t >= till) {
        let best = null, cost = 1e9; for (let i = 0; i < 14; i++) { const a = look + Math.PI + turnTo * (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 7; for (let n = .8; n < 9; n += .8) { const at = { x: p.x + Math.sin(a) * n, z: p.z + Math.cos(a) * n, y: p.y }; if (!inside(at, .4)) { const c = n + r(0, .8); if (c < cost) { cost = c; best = a; } break; } } }
        way = best; till = F.t + .16;
      }
      if (near) {
        const left = soon(near), run = near[0].move === 'charge' ? Math.max(0, far(p, near[0]) - .45) / 23 : near[0].move === 'wave' ? Math.max(0, dd - 1) / 8.5 : 0;
        if (near[1].roll && !near[0].lies ? left + run < near[1].lead && !h.dodgeCd : !h.dodgeCd && left + run < .12 && rand() < .5) { I.dodge = true; if (way != null) I.move = way; }
        else if (way != null && (!near[1].greedy || left < .5) && !(near[1].roll && dd < 4 && left > .5)) go = way;
      }
      if (off == null && h.hp / h.max < leave) { off = look + Math.PI + r(-.4, .4); out.left0 = h.hp / h.max; out.at = F.t; } // enough: straight away from it, not a blow more
      if (off != null) { go = near && way != null && near[1].roll ? go ?? off : off; next = Infinity; }
      if (go == null && !h.dodge && dd > 2.4) { go = !inside({ x: p.x + Math.sin(look) * .9, z: p.z + Math.cos(look) * .9, y: 0 }, .3) || inside(p, 0) ? look : null; if (go == null && rand() < .05) turnTo *= -1; }
      if (go != null && !h.dodge) { p.x += Math.sin(go) * 7 * DT; p.z += Math.cos(go) * 7 * DT; } p.yaw = off != null ? go ?? off : look;
      if (F.t >= next && !I.dodge && (!near || near[1].greedy)) {
        const id = dd < 5 && rand() < q.spell ? F.stats.skills.find(k => k !== tried && uses.usesNow(F, k) >= 1) : 0; next = F.t + r(.7, 1.4) / q.rate;
        if (id && !h.action && !h.rage) { I.skill = tried = id; I.held = id; next += .25; } else if (dd < 3.8) { I.attack = true; tried = 0; }
      }
      if (go != null) { I.x = Math.sin(go); I.z = Math.cos(go); } // the stick, for who walks away
      F.step(I); each?.(F); if (!h.flight && !h.dodge) p.ground = true;
      for (const v of F.events) if (v.type === 'hurt') { const k = v.shape?.source?.cue?.id || v.shape?.id || v.shape?.move; out.hits[k] = (out.hits[k] || 0) + 1; out.lost += v.amount; out.blows++; out.most = Math.max(out.most, v.amount / F.hero.max); }
      if (F.frame % 300 === 0) for (const k of seen.keys()) if (k.done || !F.warnings.includes(k) && !F.enemies.some(z => z.cue === k)) seen.delete(k);
    }
    return { ...out, result: F.result || 'open', seconds: F.frame / 60, left: Math.max(0, F.hero.hp) / F.hero.max, dead: F.enemies.filter(z => z.hp <= 0).length, foe: F.enemies.reduce((n, z) => n + Math.max(0, z.hp) / z.max, 0) / group };
  }
  return { fight, LIVES, REAL, real, stats: (level, gear = Math.max(0, GEAR(level)), set = 'best') => stats(level, gear, set), keen: await at('combat/rt_keen.js').catch(() => null) };
}
export const sum = l => { const w = l.filter(q => q.result === 'win'), t = w.map(q => q.seconds).sort((a, b) => a - b), n = l.length; return { wins: Math.round(100 * w.length / n), sec: +(t[t.length >> 1] || 0).toFixed(0), left: Math.round(100 * w.reduce((a, q) => a + q.left, 0) / Math.max(1, w.length)), hits: +(l.reduce((a, q) => a + q.blows, 0) / n).toFixed(1), foe: Math.round(100 * l.reduce((a, q) => a + q.foe, 0) / n), most: Math.round(100 * Math.max(...l.map(q => q.most))), n }; };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; }, nums = s => s.split(',').map(Number), kinds = args.includes('--kinds');
  const n = +opt('--n', 6), at = nums(opt('--at', '6,12,20,30')), above = nums(opt('--above', '0,5')), group = +opt('--group', 1), gear = opt('--gear', null), set = opt('--set', null), from = opt('--rules', null), who = opt('--who', 'good,normal,careless,clumsy').split(','), other = opt('--keen', null), ease = opt('--ease', null), leave = +opt('--leave', 0), noEcho = args.includes('--no-echo');
  const R = await load(from ? pathToFileURL(from + '/').href : undefined), change = other && Object.assign(R.keen.KEEN, JSON.parse(other)), soft = ease && Object.assign(R.keen.EASE, JSON.parse(ease)), lands = args.filter(a => !a.startsWith('-') && a !== 'all'), o = { group, leave, ...(noEcho && { echo: false }), ...(set && { set }), ...(gear != null && { gear: +gear }) }, say = s => who.map(k => `${k} ${String(s[k].wins).padStart(3)}% ${String(s[k].sec).padStart(2)}s ${String(s[k].left).padStart(2)}% left`).join(' | ') + ` | one blow at most ${Math.max(...who.map(k => s[k].most))}% of your life`, all = {};
  for (const up of above) for (const land of lands.length ? lands : Object.keys(R.LIVES)) for (const level of at) {
    const here = Object.entries(R.LIVES[land]).filter(([, [a, b]]) => a <= level + up && b >= level + up).map(q => q[0]); if (!here.length) continue;
    const s = {}, by = {}; for (const k of who) { const l = here.flatMap(sp => Array.from({ length: n }, (_, i) => { const f = R.fight(sp, k, { ...o, level, above: up, seed: i + 1 }); (by[sp] ||= {})[k] ||= []; by[sp][k].push(f); return f; })); s[k] = sum(l); (all[up + ' ' + k] ||= []).push(...l); }
    console.log(`${land.padEnd(9)} you ${String(level).padStart(2)}, animal +${up} (${String(here.length).padStart(2)} kinds): ${say(s)}`);
    if (kinds) for (const sp in by) console.log('    ' + sp.padEnd(9), say(Object.fromEntries(who.map(k => [k, sum(by[sp][k])]))));
  }
  for (const up of above) console.log(`ALL +${up}: ${say(Object.fromEntries(who.map(k => [k, sum(all[up + ' ' + k])])))}`);
}
