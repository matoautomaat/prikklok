// Whole fights with a giant, in its real place, with the real walking and the real rules, by players of different skill: who wins, how long, how much life is left.
//   node tests/sky/tools/hunt-giants.mjs [giants, or all] [--n fights each] [--above 0,10] [--gear rarity 0..6] [--rules <folder like web/sky/>] [--tell] [--live: with the ticket of the service] [--saved 0,1,3: ultimates you walk in with] [--great 57: which one] [--as 24: the giant is of this level] [--him 24: the same] [--story: in his story form, two levels above you unless --above says else]
// Programs, not people: they see a sign late, forget some of them, and walk or roll out of it. A comparison, never a promise.
import { pathToFileURL, fileURLToPath } from 'node:url';

export const WHO = {
  careless: { rate: 2.5, heed: .5, dodge: .35, react: .4, greedy: .65, spell: .5, ring: .5 },
  normal: { rate: 2.7, heed: .8, dodge: .45, react: .3, greedy: .35, spell: .8, ring: .85 },
  presser: { rate: 4, heed: 0, dodge: 0, react: .4, greedy: 1, spell: 1, ring: 0 },
  good: { rate: 3.3, heed: .9, dodge: .6, react: .25, greedy: .15, spell: 1, ring: 1 },
};
// rate: presses a second · heed: how often it does something about a sign · dodge: how much of that is the button · react: seconds before it sees one · greedy: goes on cutting although it saw it · ring: how often it minds what lies on the floor
const roll = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// THE DEMON CASTLE keeps what burns on the floor in lists of its own (F.horde): pools and fog, the edge, the stripes. Seen as places not to stand, like all that lies there.
const lane = (x, z, range, width) => ({ kind: 'lane', x, z, yaw: 0, range, width, lies: true, floor: true });
function floorOf(F, had) {
  const h = F.horde; if (!h) return []; const l = [...(h.pools || [])], m = h.at, keep = (o, k, make) => { let q = had.get(o); if (q?.k !== k) had.set(o, q = { k, l: make() }); l.push(...q.l); };
  if (h.edge) keep(h.edge, 0, () => { const w = h.half + 3 - h.edge.half, c = h.edge.half + w / 2, L = h.half + 3; return [lane(m.x - c, m.z - L, 2 * L, w), lane(m.x + c, m.z - L, 2 * L, w), { ...lane(m.x - L, m.z - c, 2 * L, w), yaw: Math.PI / 2 }, { ...lane(m.x - L, m.z + c, 2 * L, w), yaw: Math.PI / 2 }]; });
  if (h.stripes?.k > 0) keep(h.stripes, h.stripes.side, () => { const o = h.stripes, w = h.half * 2 / o.n; return Array.from({ length: o.n }, (_, i) => i).filter(i => i % 2 === o.side).map(i => lane(m.x - h.half + (i + .5) * w, m.z - h.half, h.half * 2, w)); });
  return l;
}
export async function load(from = new URL('../../../web/sky/', import.meta.url).href) {
  const at = p => import(new URL(p, from).href);
  const [peak, sim, rec, open, hero, spells, uses, evade, version, bell, sker, haunt, giants, hunt] = await Promise.all(['places/peak.js', 'sim.js', 'combat/profile_record.js', 'combat/profile_open.js', 'echo/rules/hero.js', 'echo/rules/spells.js', 'combat/rt_spells.js', 'combat/rt_evade.js', 'combat/profile_version.js', 'places/bellwater.js', 'places/skerry.js', 'places/haunt.js', 'echo/rules/giants.js', 'echo/rules/hunt.js'].map(at));
  const courses = {}, land = { bellhart: 'bellwater', croaker: 'bellwater', plough: 'bellwater', skerrok: 'skerry', sivarre: 'skerry', uninvited: 'haunt' }, mods = { peak, bellwater: bell, skerry: sker, haunt };
  const place = id => { const k = land[id] || 'peak'; if (!courses[k]) { const C = courses[k] = mods[k].makeCourse(); C.late?.(); } return { C: courses[k], land: k }; };
  const { reached } = evade;
  let great = 0; // --great 57: that ultimate in the place of the usual one
  function stats(level, gear) {
    const h = { ...hero.heroOf({}), level, skills: [] }, G = gear < 0 ? h.gear : { weapon: 'sword' + gear, ...Object.fromEntries(['offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact'].map(k => [k, k + gear])) };
    const pick = (...l) => l.find(id => hero.unlockAt(id) <= level && !h.skills.includes(id)); for (const l of [[21, 1, 16], [54, 29, 23, 19], [49, 23, 19], [1, 16, 23, 19]]) { const id = pick(...l, 1, 16, 19, 23); if (id) h.skills.push(id); }
    const s = hero.statsOf({ ...h, gear: G }); if (great) { const old = s.skills.find(spells.isUltimate); s.skills = [...s.skills.filter(id => id !== old), great]; s.ranks = { ...s.ranks, [great]: s.ranks?.[old] || 1 }; } return s; // whatever weapon it asks for: a comparison of the ultimates
  }
  // LIVE: what the service writes on a ticket for this giant (echo/rules/hunt.js): the same animal, and who fights alone has more strength and life
  const NOW = 1760000000000, ticket = id => hunt.giantFor({ lair: { id, at: NOW }, giants: Object.fromEntries(Object.keys(giants.GIANT).map(k => [k, { n: 1 }])) }, id, NOW, {});
  function fight(id, kind, { story = undefined, seed = 1, above = story ? -2 : 0 /* in his story form he stands two levels above you (STORY.up) */, gear = 2, watch = null, most = 18000, given = null, live = false, saved = 0, as = 0, him = 0 } = {}) { // given: a fight that was opened elsewhere (with a ticket of the service)
    const { C, land: l } = place(id), g = C.guards.find(q => q.id === id), level = as || him || g.team[0][1], s = open.lairSpot(g), d = Math.hypot(g.stand.x - s.x, g.stand.z - s.z), k = 9 / d;
    const p = given ? given.F.player : Object.assign(sim.newRunner('me'), { x: s.x + (g.stand.x - s.x) * k, z: s.z + (g.stand.z - s.z) * k, y: g.stand.y, yaw: g.stand.yaw, ground: true });
    const setup = { version: version.HUNT_VERSION, map: C.seed, land: l, seed: seed * 7919 + 11, stats: (live ? hunt.aloneStats : q => q)(stats(level + above, gear)), charge: {}, animals: [{ ...(live ? ticket(id) : { id, species: id, boss: id, family: undefined }), level, ...(story && { story }) }] };
    const D = given || rec.beginOpen({ do: async () => ({}) }, { C, player: p, ticket: { hunt: 'h', at: 1760000000000, setup }, animals: [{ id, ...s }], at: 1760000000000 }), F = D.F, q = WHO[kind], rand = roll(seed * 104729 + 7), r = (a, b) => a + (b - a) * rand();
    for (const id of saved ? F.stats.skills.filter(spells.isUltimate) : []) F.hero.charge[id] = saved * spells.needOf(id, F.stats.cdr, F.stats.up?.[id]); // SAVED: whole ultimates you walked in with
    const seen = new Map(), burns = new Map(), lies = w => w.lies || w.move === 'pool', out = { hits: {}, lost: 0, perfect: 0, phase: [0, 0, 0], two: 0, three: 0 }; let next = 0, grip = 0, way = null, till = 0, tried = 0, turnTo = rand() < .5 ? 1 : -1;
    const home = F.primary.home || { x: F.primary.x, z: F.primary.z }, ground = (x, z) => { const y = F.floor(x, z, p.y); return Number.isFinite(y) && Math.abs(y - p.y) < 1.2; };
    while (!F.result && F.frame < most) {
      const h = F.hero, e = F.target?.hp ? F.target : F.primary, dd = far(p, e), look = to(p, e), I = { x: 0, z: 0 }; let go = null, mind = [];
      for (const w of F.horde ? [...F.warnings, ...floorOf(F, burns)] : F.warnings) {
        if (w.done || w.tagged && !lies(w)) continue; const cue = w.source?.cue, key = lies(w) ? w : cue?.marks.includes(w) ? cue : w; let o = seen.get(key);
        if (!o) seen.set(key, o = { at: F.t + q.react * r(.8, 1.35), heed: rand() < (lies(w) || w.lasts ? q.ring : q.heed), roll: rand() < q.dodge, lead: r(.06, .24), greedy: rand() < q.greedy });
        if (F.t >= o.at && o.heed) mind.push([w, o]);
      }
      const inside = (at, m) => mind.some(([w]) => reached(w, at, m)), soon = ([w]) => (w.at ?? 0) - (w.source?.cue?.marks.includes(w) ? w.source.cue.t : w.t || 0);
      const near = mind.filter(([w]) => reached(w, p, .35)).sort((a, b) => soon(a) - soon(b))[0];
      if (near && F.t >= till) { // the nearest way out: twelve sides, up to seven metres
        let best = null, cost = 1e9; for (let i = 0; i < 14; i++) { const a = look + Math.PI + turnTo * (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 7; for (let n = .8; n < 9; n += .8) { const at = { x: p.x + Math.sin(a) * n, z: p.z + Math.cos(a) * n, y: p.y }; if (!ground(at.x, at.z)) break; if (!inside(at, .4)) { const c = n + r(0, .8) + (far(at, home) > 15 ? 4 : 0); if (c < cost) { cost = c; best = a; } break; } } }
        way = best; till = F.t + .16;
      }
      if (near) {
        const left = soon(near), run = near[0].move === 'charge' ? Math.max(0, far(p, near[0]) - .45) / 23 : near[0].move === 'wave' ? Math.max(0, dd - 1) / 8.5 : near[0].move === 'tide' ? 1 : 0;
        if (near[1].roll && !lies(near[0]) ? left + run < near[1].lead && !h.dodgeCd : !h.dodgeCd && left + run < .12 && rand() < .5) { I.dodge = true; if (way != null) I.move = way; }
        else if (way != null && (!near[1].greedy || left < .5) && !(near[1].roll && dd < 4 && left > .5)) go = way;
      }
      if (go == null && !h.dodge) { if (dd > 2.9) { const a = look, at = n => ({ x: p.x + Math.sin(a) * n, z: p.z + Math.cos(a) * n }); go = !inside(at(.9), .3) || inside(p, 0) ? a : null; if (go == null) { const side = look + turnTo * 1.4, s1 = { x: p.x + Math.sin(side), z: p.z + Math.cos(side) }; if (ground(s1.x, s1.z) && !inside(s1, .3)) go = side; else if (rand() < .05) turnTo *= -1; } if (go != null && !ground(p.x + Math.sin(go), p.z + Math.cos(go))) { go += turnTo * 1.2; } } }
      if (go != null) { I.x = Math.sin(go); I.z = Math.cos(go); }
      if (F.t >= next && !I.dodge && (!near || near[1].greedy)) {
        const id2 = dd < 5 && rand() < q.spell ? F.stats.skills.find(k => k !== tried && uses.usesNow(F, k) >= 1) : 0; next = F.t + r(.7, 1.4) / q.rate;
        if (id2 && !h.action) { I.skill = tried = id2; I.held = id2; next += .25; } else if (dd < 4) { I.attack = true; tried = 0; }
      }
      if (!F.primary.holds) grip = 0; else { grip ||= F.t + q.react * r(1, 2.2) + (rand() < q.heed ? 0 : 1.2); if (F.t >= grip) I.dodge = true; } // THE EMPRESS: held, you roll out of it
      const was = h.hp; D.advance(I); out.phase[F.primary.phase - 1]++; watch?.(F);
      const lying = new Set(F.warnings.filter(w => w.lies).map(w => w.group || w)).size, cues = F.enemies.filter(z => z.cue && z.hp).length; if (lying + cues > 2) out.three++;
      for (const v of F.events) { if (v.type === 'hurt') { const k = v.shape?.id || v.shape?.source?.cue?.id || v.shape?.move; out.hits[k] = (out.hits[k] || 0) + 1; out.lost += v.amount; } if (v.type === 'perfect') out.perfect++; }
      if (F.frame % 300 === 0) for (const k of seen.keys()) if (k.done || !k.floor && k.move !== 'pool' && !F.warnings.includes(k) && !(F.enemies.some(z => z.cue === k))) seen.delete(k);
    }
    return { ...out, result: F.result || 'open', seconds: F.frame / 60, left: Math.max(0, F.hero.hp) / F.hero.max, boss: F.primary.hp / F.primary.max };
  }
  // The same fight, moved by hand: step(yaw or null, metres a second, more of the input)
  function walk(id, seed = 1, above = 0) {
    const { C, land: l } = place(id), g = C.guards.find(q => q.id === id), s = open.lairSpot(g), p = Object.assign(sim.newRunner('me'), { x: g.stand.x, y: g.stand.y, z: g.stand.z, yaw: g.stand.yaw, ground: true }), level = g.team[0][1];
    const setup = { version: version.HUNT_VERSION, map: C.seed, land: l, seed: seed * 7919 + 11, stats: stats(level + above, 2), charge: {}, animals: [{ id, species: id, boss: id, level, family: undefined }] };
    const D = rec.beginOpen({ do: async () => ({}) }, { C, player: p, ticket: { hunt: 'h', at: 1760000000000, setup }, animals: [{ id, ...s }], at: 1760000000000 });
    return { D, C, step(yaw, speed = 5, more = {}) { const x = p.x, z = p.z; D.advance({ x: 0, z: 0, ...more }); if (yaw != null && !D.F.primary.holds) { const q = { x: x + Math.sin(yaw) * speed / 60, z: z + Math.cos(yaw) * speed / 60 }, y = D.F.floor(q.x, q.z, p.y); if (Number.isFinite(y) && Math.abs(y - p.y) < .6) Object.assign(p, { x: q.x, z: q.z, y }); } } };
  }
  return { fight, walk, stats, use: id => (great = +id || 0), GIANTS: giants.GIANTS, C: place };
}
export const ALL = ['nian', 'krakel', 'diepbek', 'donderwiek', 'holle', 'bellhart', 'croaker', 'plough', 'skerrok', 'empress', 'ashyoke', 'uninvited', 'sivarre'];
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; }, tell = args.includes('--tell'), live = args.includes('--live'), story = args.includes('--story'), saved = opt('--saved', '0').split(',').map(Number), great = opt('--great', '0'), as = +opt('--as', 0);
  const n = +opt('--n', 20), above = opt('--above', story ? '-2' : '0').split(',').map(Number), gear = +opt('--gear', 2), him = +opt('--him', 0), from = opt('--rules', null), R = await load(from ? pathToFileURL(from + '/').href : undefined), who = opt('--who', 'good,normal,careless').split(','), list = args.filter(a => !a.startsWith('-'));
  R.use(great);
  for (const id of !list.length || list[0] === 'all' ? ALL : list) for (const up of above) for (const kind of who) for (const sv of saved) {
    const l = Array.from({ length: n }, (_, i) => R.fight(id, kind, { seed: i + 1, above: up, gear, live, saved: sv, as, him, story })), w = l.filter(q => q.result === 'win'), s = w.map(q => q.seconds).sort((a, b) => a - b), mean = f => l.reduce((a, q) => a + f(q), 0) / n, by = {}; for (const q of l) for (const [k, v] of Object.entries(q.hits)) by[k] = (by[k] || 0) + v / n;
    console.log(id.padEnd(10), ('+' + up).padEnd(4), 'saved ' + sv, kind.padEnd(9), 'wins', String(Math.round(100 * w.length / n)).padStart(3) + '%', ' seconds', s.length ? `${s[0].toFixed(0)}..${s[s.length >> 1].toFixed(0)}..${s.at(-1).toFixed(0)}` : '-', ' life left when won', w.length ? Math.round(100 * w.reduce((a, q) => a + q.left, 0) / w.length) + '%' : '-', ' lost after', (l.filter(q => q.result === 'lose').reduce((a, q) => a + q.seconds, 0) / Math.max(1, l.filter(q => q.result === 'lose').length)).toFixed(0) + 's', ' giant left then', Math.round(100 * l.filter(q => q.result !== 'win').reduce((a, q) => a + q.boss, 0) / Math.max(1, n - w.length)) + '%', ' none', l.filter(q => !['win', 'lose'].includes(q.result)).length, ' phases', [0, 1, 2].map(i => mean(q => q.phase[i] / 60).toFixed(0)).join('/'), ' >2 dangers', mean(q => q.three / 60).toFixed(1) + 's', tell ? JSON.stringify(Object.fromEntries(Object.entries(by).map(([k, v]) => [k, +v.toFixed(1)]))) : '');
  }
}
