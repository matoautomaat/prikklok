// Measures the wild fights with the real rules, on a flat floor, always the same way: seed 17, no critical hits.
//   node tests/sky/tools/hunt-grid.mjs grid    [species,...]   every move alone at 2, 4 and 7 m: standing still, then one dodge at every tick
//   node tests/sky/tools/hunt-grid.mjs fights  [species,...]   whole fights with a second animal, by several simple ways to play
//   node tests/sky/tools/hunt-grid.mjs health  [species,...]   the same with 1, 1.5, 2 and 3 times the health
//   options: --rules <folder with combat/ and echo/>   --out <file.json>
// A tick is 1/60 s. Ticks of a move count from its warning. Simple scripts, not people: a baseline, never a promise about players.
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';

export const HERE = new URL('../../../web/sky/', import.meta.url).href;
export const DISTANCES = [2, 4, 7], WAYS = { side: Math.PI / 2, back: Math.PI, toward: 0 };
const RUN = 7, REACT = 15, LIMIT = 30 * 60; // walking speed of the game; a quarter of a second to see it; a fight stops here
const DT = 1 / 60, flat = () => 0, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const median = l => { const s = [...l].filter(Number.isFinite).sort((a, b) => a - b), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : null; };

export async function rules(from = HERE) {
  const at = p => import(new URL(p, from).href);
  const [{ createCombat, contains }, { SPECIES }, { heroOf, statsOf }] = await Promise.all([at('combat/rules.js'), at('echo/rules/species.js'), at('echo/rules/hero.js')]);
  const stats = (level = 8, skills = [1, 7, 6, 23], gear = null) => { const h = heroOf({}); return { ...statsOf({ ...h, level, skills, gear: gear || h.gear }), crit: 0 }; };
  return { createCombat, contains, stats, species: SPECIES.map(s => s.id) };
}
const hero = () => ({ x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true });
function step(p, yaw, speed) { p.x += Math.sin(yaw) * speed * DT; p.z += Math.cos(yaw) * speed * DT; }

// One move, alone. press: the tick of one dodge; way: its direction from where you look; walk: walk that way from this tick on.
export function move(R, { species, slot, distance, press = 0, way = 0, walk = 0, level = 8, until = 0 }) {
  const player = hero(), F = R.createCombat({ player, stats: R.stats(level), seed: 17, floor: flat,
    enemies: [{ id: 'one', species, level: 8, temper: 'calm', x: 0, y: 0, z: distance, yaw: Math.PI, drill: true }] }); // drill: its long moves in a fixed order
  const e = F.primary, out = { release: [], hurts: [], perfects: [], lost: 0, far: 0 };
  e.rest = 0; e.sequence = 12 + slot; // 12: a later round, so it does not first walk up to you
  let q = null, start = 0;
  for (let i = 0; i < 700; i++) {
    const tick = q ? F.frame + 1 - start : -1;
    if (q && walk && tick >= walk && !F.hero.dodge) step(player, way, RUN);
    F.step(q && press === tick ? { dodge: true, move: way } : {});
    if (!q && e.cue) { q = e.cue; start = F.frame; Object.assign(out, { id: q.id, move: q.move, own: !!q.own, low: !!q.marks[0].low, rest: q.rest, marks: q.marks.length }); }
    if (!q) continue;
    const now = F.frame - start;
    if (out.lock === undefined && q.marks[0].locked) out.lock = now;
    q.marks.forEach((s, n) => { if (s.started && !out.release[n]) out.release[n] = now; });
    for (const ev of F.events) {
      if (ev.type === 'hurt') { out.hurts.push([now, q.marks.indexOf(ev.shape), ev.amount]); out.lost += ev.amount; }
      if (ev.type === 'perfect') out.perfects.push([now, q.marks.indexOf(ev.shape)]);
    }
    if (e.cue !== q) { out.end = now; break; }
    if (until && now >= until) break;
  }
  out.apart = far(player, e);
  return out;
}
// 'both': the same mark was called perfect and hurt you. 'later': perfect, and another part of the move hurt you afterwards.
export const verdict = r => !r.perfects.length ? r.lost ? 'hit' : 'clear' :
  !r.lost ? 'perfect' : r.hurts.some(h => r.perfects.some(p => p[1] === h[1] && p[0] === h[0])) ? 'both' : 'later';

export function grid(R, only = R.species) {
  const rows = [];
  for (const species of only) for (let slot = 0, first = null; slot < 6; slot++) for (const distance of DISTANCES) {
    const still = move(R, { species, slot, distance });
    if (!slot) first ||= still.id; else if (still.id === first) { slot = 9; break; } // round again
    const row = { species, slot: slot + 1, id: still.id, move: still.move, own: still.own, distance, low: still.low, lock: still.lock, release: still.release,
      hurt: still.hurts.map(h => h[0]), lost: still.lost, end: still.end, rest: still.rest, ways: {}, marks: null };
    if (row.release.length > 1) row.marks = row.release.map((_, n) => ({ still: still.hurts.filter(h => h[1] === n).reduce((s, h) => s + h[2], 0) }));
    for (const [name, way] of Object.entries(WAYS)) {
      const line = [], one = [];
      for (let press = 1; press <= still.end; press++) { const r = move(R, { species, slot, distance, press, way }); line.push({ hit: 'x', clear: '.', perfect: 'P', later: 'L', both: '!' }[verdict(r)]); one.push(r); }
      const at = one[still.lock + 11]; // two tenths of a second after the line stands still
      row.ways[name] = { line: line.join(''), at200: at ? at.lost : null, walk: move(R, { species, slot, distance, walk: still.lock + REACT, way }).lost };
      row.marks?.forEach((m, n) => { m[name] = at ? at.hurts.filter(h => h[1] === n).reduce((s, h) => s + h[2], 0) : null; });
    }
    rows.push(row);
  }
  return rows;
}

// Ways to play. All of them walk up to the target and cut every nine ticks; what differs is what they do about a warning.
export const POLICIES = ['press', 'timed', 'contact', 'flank', 'spell', 'pet'];
export function fight(R, { species, policy = 'press', times = 1, echo = true, level = 8, foe = 8, seed = 17, distance = 4.8, limit = LIMIT, log = null, temper = 'calm' }) {
  const player = hero(), enemies = [{ id: 'one', species, level: foe, temper, x: 0, y: 0, z: distance, yaw: Math.PI }];
  if (echo) enemies.push({ id: 'echo', species, level: foe, temper, x: Math.sin(2.26) * 2.7, y: 0, z: distance + Math.cos(2.26) * 2.7, yaw: Math.PI });
  const F = R.createCombat({ player, stats: R.stats(level), seed, floor: flat, enemies, companions: policy === 'pet' ? [{ id: 'p', species: 'porsela', family: 'tide', level: 5 }] : [] });
  if (times !== 1) F.primary.hp = F.primary.max = Math.round(F.primary.max * times);
  const [e, b] = F.enemies, out = { species, policy, times, first: null, warnings: 0, releases: 0, echoReleases: 0, hits: 0, lost: 0, interrupts: 0, told: 0, breaks: 0, perfects: 0, later: 0, cuts: 0, reward: 0 };
  let cue = null, perfectOn = null, ended = 0; const cues = new Map(), dodged = new Set(), later = new Set(), gaps = [];
  for (let i = 0; i < limit && !F.result; i++) {
    const t = F.target?.hp ? F.target : F.enemies.find(q => q.hp), s = F.warnings[0], input = {}, d = t ? far(player, t) : 9, look = t ? to(player, t) : 0;
    // A sideways dodge, once for each mark: 0.1 s before its release, or before the shoulder is there.
    const c = s?.source.cue, left = s && c ? (s.at - c.t) * 60 + (policy !== 'timed' && s.move === 'charge' ? Math.max(0, far(player, s.source) - .45) / 23 * 60 : 0) : 99;
    if (['timed', 'contact', 'flank'].includes(policy) && s && left <= 7 && !dodged.has(s) && !F.hero.dodgeCd && R.contains(s.route || s, player)) { dodged.add(s); Object.assign(input, { dodge: true, move: to(player, s.source) + Math.PI / 2 }); }
    // flank: no cutting into a warning, but as soon as it is over, from the side it left open
    const wait = policy === 'flank' && s && !s.started;
    if (policy === 'spell' && !F.hero.cd[1] && d < 9 || F.hero.action?.kind === 'channel') Object.assign(input, { held: 1, ...(F.hero.action ? {} : { skill: 1 }) });
    else if (d < 3.14 && !wait && i % 9 === 0) input.attack = true;
    if (t && d > 1.82 && !F.hero.dodge && !wait) step(player, look, 3.3);
    player.yaw = look;
    F.step(input);
    if (F.primary.cue && F.primary.cue !== cue) out.warnings++;
    if (cue && F.primary.cue !== cue && cue.t < cue.duration && F.primary.hp && F.primary.stun) out.interrupts++; // whatever the reason
    cue = F.primary.cue;
    for (const ev of F.events) {
      log?.push({ t: F.frame, type: ev.type, from: ev.from?.id || (ev.from === player ? 'me' : ''), to: ev.to?.id || (ev.to === player ? 'me' : ''), n: ev.amount, move: ev.shape?.move, name: ev.name, hp: [e.hp, b?.hp, F.hero.hp] });
      if (ev.type === 'interrupt' && ev.to === e) out.told++;
      if (ev.type === 'stagger' && ev.to === e) out.breaks++;
      if (ev.type === 'swing') out.cuts++;
      if (ev.type === 'hurt') { out.hits++; out.lost += ev.amount; if (perfectOn && ev.shape.source.cue === perfectOn) later.add(perfectOn); }
      if (ev.type === 'perfect') { out.perfects++; perfectOn = ev.shape.source.cue; }
      if (ev.type === 'death' && ev.to === e) out.reward++;
    }
    // Every warning, also one that begins and ends between two looks: three circles are one release.
    for (const q of [e, b]) if (q?.cue && !cues.has(q.cue)) { cues.set(q.cue, { q, out: false }); if (ended) gaps.push(F.frame - ended); ended = 0; }
    for (const [c, k] of cues) {
      if (!k.out && c.marks.some(m => m.started)) { k.out = true; k.q === e ? out.releases++ : out.echoReleases++; if (k.q === e) out.first ??= F.frame; }
      if (k.q.cue !== c) { if (k.out) ended = F.frame; cues.delete(c); }
    }
  }
  return { ...out, later: later.size, gap: gaps.length ? Math.min(...gaps) : null, result: F.result || 'open', seconds: +(F.frame / 60).toFixed(3), hero: F.hero.hp, left: e.hp, echo: b?.hp ?? null };
}
export function fights(R, only = R.species, times = [1], policies = POLICIES) {
  return times.flatMap(k => policies.flatMap(policy => only.map(species => fight(R, { species, policy, times: k }))));
}
export function summary(rows) {
  const by = {};
  for (const r of rows) (by[r.policy + ' x' + r.times] ||= []).push(r);
  return Object.fromEntries(Object.entries(by).map(([k, l]) => [k, { fights: l.length, wins: l.filter(r => r.result === 'win').length, seconds: median(l.map(r => r.seconds)), first: median(l.map(r => r.first)),
    releases: median(l.map(r => r.releases)), hits: median(l.map(r => r.hits)), lost: median(l.map(r => r.lost)), unhurt: l.filter(r => !r.lost).length, interrupts: l.reduce((n, r) => n + r.interrupts, 0),
    breaks: l.reduce((n, r) => n + r.breaks, 0), later: l.reduce((n, r) => n + r.later, 0), gap: Math.min(...l.map(r => r.gap ?? Infinity)), echoLeft: l.filter(r => r.echo > 0).length }]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), option = k => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; };
  const from = option('--rules'), file = option('--out'), [what = 'fights', list] = args;
  const R = await rules(from ? pathToFileURL(from + '/').href : HERE), only = list ? list.split(',') : R.species;
  const rows = what === 'grid' ? grid(R, only) : fights(R, only, what === 'health' ? [1, 1.5, 2, 3] : [1], what === 'health' ? ['press', 'contact', 'flank', 'spell'] : POLICIES);
  if (what === 'grid') for (const r of rows) console.log(`${r.species} ${r.slot} ${r.id} ${r.distance} m  lock ${r.lock} release ${r.release} hurt ${r.hurt} lost ${r.lost}\n` + Object.entries(r.ways).map(([k, w]) => `   ${k.padEnd(6)} ${w.line}  walk ${w.walk}`).join('\n'));
  else { console.table(rows.map(({ told, reward, cuts, left, ...r }) => r)); console.table(summary(rows)); }
  if (file) writeFileSync(file, JSON.stringify(rows));
}
