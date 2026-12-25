// What makes one kind different from another, and what they do about how you play. Scripted players on a flat floor, not people.
//   node tests/sky/tools/hunt-habits.mjs kinds [seeds]    one line per kind: distance, going round, coming and going, standing, open, habit
//   node tests/sky/tools/hunt-habits.mjs tell  [seeds]    can a blind judge name the kind from how it moves alone, without its blows?
//   node tests/sky/tools/hunt-habits.mjs ways  [seeds]    what they do when you hammer, run away, roll all the time or wait
//   node tests/sky/tools/hunt-habits.mjs list <kind> [way] [seed]     the list of events of one fight
//   option: --rules <folder with combat/ and echo/>
import { pathToFileURL, fileURLToPath } from 'node:url';
import { rulesOf } from './hunt-brain.mjs';
import { HERE } from './hunt-grid.mjs';

const DT = 1 / 60, { sin, cos, atan2, hypot, abs, PI } = Math, turn = a => atan2(sin(a), cos(a)), to = (a, b) => atan2(b.x - a.x, b.z - a.z), far = (a, b) => hypot(a.x - b.x, a.z - b.z);
export const WAYS = ['cut', 'hammer', 'straight', 'circle', 'roll', 'wait'];
// cut: comes near, a cut now and then · hammer: never stops · straight / circle: only runs away · roll: rolls all the time · wait: stands and looks
export function watch(R, species, way, seed, o = {}) {
  const { ticks = 1500, boss, part = 1, see } = o, p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true };
  const F = R.createCombat({ player: p, floor: o.floor || (() => 0), visible: o.visible || (() => true), seed: seed * 101 + 7, stats: { ...R.stats(9, [38, 16, 1, 8]), hp: 9e5, crit: 0 }, enemies: [{ id: 'a', species, boss, level: 8, temper: 'calm', x: 0, y: 0, z: 4.5, yaw: PI }] });
  const e = F.primary; e.max = 9e6; e.hp = Math.round(e.max * [1, .6, .3][part - 1]); e.phase = part;
  const out = { F, e, n: 0, near: 0, round: 0, inout: 0, still: 0, open: 0, habit: 0, habits: {}, strings: [], events: [], hurts: 0, falls: 0, gap: [], front: 0, share: [0, 0, 0, 0] }; let last = 0, bearing = 0;
  for (let i = 0; i < ticks && !F.result; i++) {
    const d = far(p, e), yaw = to(p, e), I = {}; let go = null;
    if (way === 'cut' || way === 'hammer' || way === 'roll') { if (d > 2) go = yaw; }
    if (way === 'straight' && i > 60) go = bearing; if (way === 'circle' && i > 60) go = i / 95;
    if (way !== 'straight' || i <= 60) bearing = yaw + PI;
    if (go !== null && !F.hero.dodge) { const v = way === 'cut' ? 5 : 7; p.x += sin(go) * v * DT; p.z += cos(go) * v * DT; }
    p.yaw = go ?? yaw; if (way === 'cut') I.attack = i % 80 < 24 && i % 8 === 0; if (way === 'hammer') I.attack = i % 6 === 0; if (way === 'roll') { I.dodge = !F.hero.dodgeCd; I.move = yaw + (i % 100 < 50 ? 1.57 : -1.57); }
    const was = { x: e.x, z: e.z }, a = to(p, e); F.step(I); out.n++;
    const r = turn(to(p, e) - a) * far(p, e), k = far(p, e) - hypot(was.x - p.x, was.z - p.z); out.near += far(p, e);
    if (!e.cue) { out.round += abs(r); out.inout += abs(k); if (far(e, was) < .004) out.still++; } if (e.open > 0) out.open++; if (e.habit) out.habit++;
    out.share[far(p, e) < 2.6 ? 0 : far(p, e) < 4.2 ? 1 : far(p, e) < 6.5 ? 2 : 3]++;
    if (e.string && e.string !== last) out.strings.push(e.string.line || ''); last = e.string;
    for (const v of F.events) {
      if (v.type === 'hurt') out.hurts++;
      if (v.type === 'impact' && v.shape?.source === e || v.type === 'dash') { out.falls++; out.gap.push(i); }
      if (v.type === 'habit') { const key = v.id + (v.k === 'broken' ? ':broken' : ''); if (v.k === 'broken' || v.n === 1 && v.k !== 'end' && !(out.key === v.id && e.habit?.i)) out.habits[key] = (out.habits[key] || 0) + 1; out.key = v.id; }
      if (v.type === 'habit' && v.id === 'cut' && v.k === 'block') { const s = hypot(F.read.vx, F.read.vz) || 1; out.front += ((e.x - p.x) * F.read.vx + (e.z - p.z) * F.read.vz) / s > 0; }
      if (['habit', 'warn', 'impact', 'dash', 'spring', 'guard', 'stagger', 'interrupt', 'phase', 'call'].includes(v.type) && (v.from === e || v.to === e || v.shape?.source === e)) out.events.push([i, v.type, v.id || v.shape?.source?.cue?.id || '', v.k || '', v.n || '', far(p, e).toFixed(1)]);
    }
    see?.(F, e, i);
  }
  return out;
}
// How it moves, as numbers. No names of blows in it.
export const shape = r => { const n = r.n, g = r.gap.slice(1).map((x, i) => x - r.gap[i]).filter(x => x > 6), m = g.length ? g.reduce((a, b) => a + b, 0) / g.length : 200; return [r.near / n, r.round / n * 60, r.inout / n * 60, r.still / n * 6, r.open / n * 8, r.falls / n * 60 * 2, m / 30, r.habit / n * 6, ...r.share.map(x => x / n * 4)]; };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), i = args.indexOf('--rules'), from = i < 0 ? HERE : pathToFileURL(args.splice(i, 2)[1] + '/').href, R = await rulesOf(from), [what = 'kinds', a, b, c] = args;
  const seeds = n => Array.from({ length: +n || 4 }, (_, k) => k + 1), mean = l => l.reduce((x, y) => x + y, 0) / l.length;
  if (what === 'kinds') for (const s of R.species) {
    const l = seeds(a).map(k => watch(R, s, 'cut', k)), v = l.map(shape), h = {}; for (const r of l) for (const k in r.habits) h[k] = (h[k] || 0) + r.habits[k];
    console.log(s.padEnd(9), 'metres', mean(v.map(x => x[0])).toFixed(1), ' round m/s', mean(v.map(x => x[1])).toFixed(1), ' to and fro m/s', mean(v.map(x => x[2])).toFixed(1), ' still', Math.round(100 * mean(v.map(x => x[3] / 6))) + '%', ' open', Math.round(100 * mean(v.map(x => x[4] / 8))) + '%', ' blows/min', Math.round(mean(v.map(x => x[5])) * 30), ' habit', JSON.stringify(h));
  }
  if (what === 'tell') { // the middle of half of the fights; then each of the other half goes to the nearest middle
    const all = R.species.map(s => seeds(a || 8).map(k => shape(watch(R, s, 'cut', k)))), flat = all.flat(), w = flat[0].map((_, j) => { const m = mean(flat.map(v => v[j])); return Math.sqrt(mean(flat.map(v => (v[j] - m) ** 2))) || 1; });
    const half = all[0].length >> 1, mids = all.map(l => l[0].map((_, j) => mean(l.slice(0, half).map(v => v[j])))); let ok = 0, n = 0; const wrong = {};
    all.forEach((l, s) => l.slice(half).forEach(v => { const d = mids.map(m => m.reduce((q, x, j) => q + ((x - v[j]) / w[j]) ** 2, 0)), g = d.indexOf(Math.min(...d)); n++; if (g === s) ok++; else { const k = R.species[s] + '>' + R.species[g]; wrong[k] = (wrong[k] || 0) + 1; } }));
    console.log(`${ok} of ${n} named right (by chance ${(n / 19).toFixed(1)})`, JSON.stringify(wrong));
  }
  if (what === 'ways') for (const way of WAYS) { const l = R.species.flatMap(s => seeds(a || 3).map(k => watch(R, s, way, k))), h = {}; let spring = 0, guard = 0; for (const r of l) { for (const k in r.habits) h[k] = (h[k] || 0) + r.habits[k]; for (const v of r.events) { spring += v[1] === 'spring'; guard += v[1] === 'guard'; } }
    console.log(way.padEnd(9), 'fights', l.length, 'seconds', (mean(l.map(r => r.n)) / 60).toFixed(1), 'blows/min', Math.round(mean(l.map(r => r.falls / r.n * 3600))), 'hurts/min', Math.round(mean(l.map(r => r.hurts / r.n * 3600))), 'springs', spring, 'closed cuts', guard, 'through', h.through || 0, 'cuts off', h.cut || 0, 'in front', l.reduce((x, r) => x + r.front, 0), 'away', l.filter(r => r.F.result === 'escape').length); }
  if (what === 'list') { const r = watch(R, a, b || 'cut', +c || 1); console.log(r.events.map(v => (v[0] / 60).toFixed(2).padStart(6) + ' s  ' + v.slice(1).join(' ')).join('\n')); }
}
