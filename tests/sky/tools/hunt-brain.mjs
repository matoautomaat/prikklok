// Whole fights by simple scripted players with different habits, against one animal with its Echo or a real group. Not people: numbers to compare.
//   node tests/sky/tools/hunt-brain.mjs habits [seeds]   every kind, every habit
//   node tests/sky/tools/hunt-brain.mjs groups [seeds]   groups of 2, 3 and 4
//   node tests/sky/tools/hunt-brain.mjs giants [seeds]   the five giants, hero two levels higher
//   node tests/sky/tools/hunt-brain.mjs kinds  [seeds]   the owner's way, one line per kind
//   options: --rules <folder with combat/ and echo/>
import { pathToFileURL, fileURLToPath } from 'node:url';
import { rules, HERE } from './hunt-grid.mjs';

const DT = 1 / 60, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const roll = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const TEAM = [{ id: 'a', species: 'theepo', family: 'ember', level: 7 }, { id: 'b', species: 'vliero', family: 'storm', level: 7 }, { id: 'c', species: 'porsela', family: 'tide', level: 9 }];
const PLACES = [[0, 4], [2, 6], [-2.2, 5.6], [1, 8]];
export const SETS = { last: [9, 16, 1, 8], first: [21, 6, 9, 3] };
// cast: spells when they are ready · blade: cuts · dodge: chance to roll away from a blow · keep: metres it stays away · rolls: rolls all the time
export const HABITS = {
  owner: {}, 'owner, first set': { skills: SETS.first }, 'owner, dodges half': { dodge: .5 }, 'owner alone': { team: false }, 'owner v 4 lower': { foe: 4 },
  'only rolls and cuts': { cast: false, team: false, rolls: true }, 'only spells': { blade: false, team: false, skills: [38, 39, 8, 1] }, 'one spell only': { blade: false, team: false, skills: [8, 8, 8, 8] },
  'far away, spells': { blade: false, keep: 8 }, 'sword, dodges half': { cast: false, team: false, dodge: .5 },
  'only spells, 3 v 3': { blade: false, team: false, hero: 3, foe: 3, skills: [1, 16, 38, 23] }, 'only spells, 9 v 4, team': { blade: false, foe: 4 },
  'only presses, 3 v 3': { cast: false, team: false, hero: 3, foe: 3, beat: .45 }, 'only presses, 1 v 2': { cast: false, team: false, hero: 1, foe: 2, beat: .45, echo: false },
};
export const GIANTS = { nian: 20, krakel: 23, diepbek: 26, donderwiek: 28, holle: 30 };
export const GROUPS = { 2: [['vonkel', 'porsela'], ['bambas', 'lotil'], ['kwaki', 'theepo'], ['geodor', 'vliero']], 3: [['bambas', 'kwaki', 'lotil'], ['mosso', 'zegella', 'oeli'], ['dakko', 'snippo', 'theepo'], ['geodor', 'vliero', 'tingel']], 4: [['geodor', 'trommo', 'vliero', 'tingel'], ['mosso', 'inkra', 'lumi', 'oeli']] };

// How many uses of a spell wait, when these rules count them.
export async function rulesOf(from = HERE) { const R = await rules(from); try { R.usesNow = (await import(new URL('combat/rt_spells.js', from).href)).usesNow; } catch { /* older rules: a waiting time for each */ } return R; }

export function play(R, kinds, seed, o = {}) {
  const { team = true, cast = true, blade = true, hero = 9, foe = 8, skills = SETS.last, beat = .25, dodge = 0, keep = 0, rolls = false, group = false, boss = null } = o;
  const rand = roll(seed * 7919 + 13), p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true };
  const F = R.createCombat({ player: p, stats: { ...R.stats(hero, skills), crit: .05 }, seed: seed * 31 + 7, floor: () => 0, companions: team ? structuredClone(TEAM) : [],
    enemies: kinds.map((species, i) => ({ id: i && !group ? 'echo' : 'w' + i, species, boss: boss || undefined, level: foe, temper: 'calm', x: PLACES[i][0], y: 0, z: PLACES[i][1], yaw: Math.PI, ...(group ? { pack: kinds.length } : {}) })) });
  const first = F.primary, fresh = first.max, out = { hurts: 0, lost: 0, blows: 0, light: 0, strings: new Set(), kinds: {}, most: 0, near: Infinity, idle: 0, calm: 0, top: 0, falls: [], calls: 0, tape: 0 };
  const own = F.stats.skills, ready = k => R.usesNow ? R.usesNow(F, k) > 0 && !F.hero.prime[k] && !(k === 1 && F.hero.storm) && !(k === 19 && F.hero.cloud) && !(k === 23 && F.hero.ward) && !(k === 40 && F.hero.rage) && !(k === 44 && F.hero.still) : !F.hero.cd[k];
  const done = new Set(), marks = new Map(), one = {}; let next = 0, held = 0, holds = 0, quiet = 0, lastBlow = -9;
  while (!F.result && F.frame < 7200) {
    const e = F.target?.hp ? F.target : F.enemies.find(q => q.hp), d = far(p, e), I = {}; p.yaw = to(p, e);
    const way = keep ? d < keep ? p.yaw + Math.PI : d > keep + 1.5 ? p.yaw : null : d > (e.boss ? 2.8 : 2.1) ? p.yaw : null;
    if (way !== null && !F.hero.dodge) { p.x += Math.sin(way) * 7 * DT; p.z += Math.cos(way) * 7 * DT; }
    if (dodge) for (const w of F.warnings) {
      if (!marks.has(w)) marks.set(w, rand() < dodge);
      if (marks.get(w) && !w.started && w.at - w.source.cue.t < .1 && far(w, p) < (w.range || 3) + 1) { I.dodge = true; I.move = to(w.source, p) + (rand() < .5 ? 1.2 : -1.2); marks.set(w, false); }
    }
    if (rolls && !F.hero.dodgeCd) { I.dodge = true; I.move = p.yaw + (rand() < .5 ? 1.57 : -1.57); }
    if (F.t >= next) {
      next = F.t + beat * (.7 + .7 * rand()); const k = cast && !F.hero.action?.skill && own.find(ready); // during a strike too, as somebody at a screen does: the spell waits for the end of it
      if (k && d < (keep ? 11 : 6)) { I.skill = holds = k; held = F.t + 1.6; } else if (blade && d < (e.boss ? 3.7 : 3.6)) I.attack = true;
    }
    if (F.t < held) I.held = holds;
    const cues = new Map(F.enemies.map(q => [q, q.cue])); F.step(I);
    for (const v of F.events) {
      const s = v.shape?.source, c = s?.max && (v.type === 'impact' || v.type === 'dash') ? cues.get(s) || s.cue : null;
      if (c && !done.has(c)) { done.add(c); out.blows++; out.light += !!c.light; out.kinds[c.id] = (out.kinds[c.id] || 0) + 1; quiet = 0; if (F.t - lastBlow < .399 && F.t - lastBlow > 0) out.near = Math.min(out.near, F.t - lastBlow); lastBlow = F.t; }
      if (v.type === 'cast') one[v.skill] = 0;
      if (v.type === 'death' && v.to !== p) out.falls.push(F.t);
      if (v.type === 'call') out.calls++;
      if (v.type === 'hit' && v.to === first && v.skill && !v.by && v.skill in one) out.top = Math.max(out.top, (one[v.skill] += v.amount) / fresh);
      if (v.type === 'hurt') { out.hurts++; out.lost += v.amount; }
    }
    for (const q of F.enemies) if (q.string) out.strings.add(q.string);
    const live = new Set(F.warnings.map(w => w.source)); out.most = Math.max(out.most, live.size);
    if (!live.size) out.calm++; quiet += DT; out.idle = Math.max(out.idle, quiet);
  }
  return { ...out, t: F.frame / 60, result: F.result, left: F.hero.hp / F.hero.max, strings: out.strings.size, calm: out.calm / F.frame, boss: first.hp / fresh, end: [p.x, p.z, F.hero.hp, ...F.enemies.flatMap(q => [q.x, q.z, q.hp])] };
}
export const mid = (l, k = .5) => { const s = [...l].sort((a, b) => a - b); return s[Math.floor(k * (s.length - 1))]; }, mean = l => l.reduce((a, b) => a + b, 0) / l.length;
export const line = (name, l) => `${name.padEnd(26)} ${mid(l.map(r => r.t)).toFixed(1)} s (${mid(l.map(r => r.t), .1).toFixed(0)}-${mid(l.map(r => r.t), .9).toFixed(0)}) wins ${Math.round(100 * l.filter(r => r.result === 'win').length / l.length)}% left ${mean(l.map(r => r.left)).toFixed(2)} blows ${mean(l.map(r => r.blows)).toFixed(1)} (least ${Math.min(...l.map(r => r.blows))}) strings ${mean(l.map(r => r.strings)).toFixed(1)} hurt ${mean(l.map(r => r.hurts)).toFixed(1)} top spell ${mean(l.map(r => r.top)).toFixed(2)}/${Math.max(...l.map(r => r.top)).toFixed(2)} calm ${mean(l.map(r => r.calm)).toFixed(2)} longest rest ${mid(l.map(r => r.idle), .9).toFixed(1)} s together ${Math.max(...l.map(r => r.most))}`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), i = args.indexOf('--rules'), from = i < 0 ? HERE : pathToFileURL(args.splice(i, 2)[1] + '/').href;
  const R = await rulesOf(from), [what = 'habits', n = 3, only] = args, seeds = Array.from({ length: +n }, (_, k) => k + 1);
  if (what === 'habits') for (const [name, o] of Object.entries(HABITS)) { if (only && !name.includes(only)) continue; console.log(line(name, R.species.flatMap(s => seeds.map(k => play(R, o.echo === false ? [s] : [s, s], k, o))))); }
  if (what === 'kinds') for (const s of R.species) console.log(line(s, seeds.map(k => play(R, [s, s], k, HABITS[only] || {}))));
  if (what === 'giants') for (const [name, o] of [['owner', {}], ['owner, dodges half', { dodge: .5 }], ['only spells', { blade: false }], ['alone, sword, dodges 8/10', { team: false, cast: false, dodge: .8 }]]) for (const id in GIANTS) {
    const l = seeds.map(k => play(R, [id], k, { ...o, boss: id, hero: Math.min(30, GIANTS[id] + 2), foe: GIANTS[id] })); console.log(line(id + ' ' + name, l), 'giant left', mean(l.map(r => r.boss)).toFixed(2)); }
  if (what === 'groups') for (const g of [2, 3, 4]) for (const [name, o] of [['owner', {}], ['owner, dodges half', { dodge: .5 }], ['owner alone', { team: false }], ['only rolls and cuts', HABITS['only rolls and cuts']], ['only spells', HABITS['only spells']], ['far away', HABITS['far away, spells']], ['only presses, 3 v 3', HABITS['only presses, 3 v 3']], ['only presses, 5 v 3', { ...HABITS['only presses, 3 v 3'], hero: 5 }]]) {
    const l = GROUPS[g].flatMap(k => seeds.map(q => play(R, k, q, { ...o, group: true }))); console.log(line(g + ' ' + name, l), 'between falls', (mean(l.flatMap(r => r.falls.slice(1).map((x, j) => x - r.falls[j]))) || 0).toFixed(1), 'calls', mean(l.map(r => r.calls)).toFixed(1)); }
}
