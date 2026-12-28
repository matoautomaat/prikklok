// WOLKENTUIN, the sky castle: somebody with human hands climbs all of it. He presses up to 150 ms too late, aims up to 0.4 m beside the place he means,
// thinks a moment before every jump. Two kinds: `careful` takes the way of jumping that forgives most (somebody who did it a few times);
// `new` takes any way that could just work, also the tight ones (somebody who never saw it). A fall is a fall: he starts at the bottom again.
//   node tests/sky/castle_human.mjs [climbs] [first number] [--new] [--legs]      a table: seconds and falls for every part
import { C, W, p, I, step, keep, back, place, run, mid, leap, along, fly, shaft, DT } from './castle_walker.mjs';

const rng = seed => () => { let t = (seed = (seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const LATE = 0.15, OFF = 0.4, THINK = 0.3;
export const partOf = (i, WAY = C.way) => { let k = WAY[i].part; for (let j = i; !k && j >= 0; j--) k = WAY[j].part; return k || ''; };

// what he plans: the first way that works and that also works when it goes a little wrong (that is what somebody who has done it a few times does)
function plan(goal, S) {
  const g = p.ground, still = !(g?.move || g?.spin || g?.swivel || g?.blink || goal.timed || [].concat(goal.s).some(s => s?.move || s?.spin || s?.blink)), vine = !!S.p.vine, wind = !!S.p.lift, l = [];
  if (goal.along) return [{ late: 0, off: 0 }]; if (goal.walls) return [{ first: 0, j2: 0.06 }, { first: 1, j2: 0.06 }];
  const waits = vine ? Array.from({ length: 45 }, (_, i) => 0.3 + i * 0.12) : wind || still && !goal.vine ? [0] : Array.from({ length: 48 }, (_, i) => i * 0.25);
  for (const wait of waits) for (const [j2, glide] of vine ? [[0, false], [0.3, false], [0.3, true]] : wind ? [[0.05, false], [0.25, true]] : [[0, false], [0.32, false], [0.45, false], [0.45, true]]) l.push({ wait, j2, glide, edge: wind ? 0.8 : 0.75, off: 0 });
  return l;
}
export function climb(seed, fresh = false, WAY = C.way, start = null) { // start: another place to begin than the boat (demon_human.test.mjs)
  const R = rng(seed), parts = {}, slip = () => { const a = R() * Math.PI * 2, r = OFF * Math.sqrt(R()); return { late: 0.02 + R() * (LATE - 0.02), ax: r * Math.sin(a), az: r * Math.cos(a) }; };
  W.t = 1 + R() * 600; place(...(start || [0, 0, 63])); for (let i = 0; !start && i < 60 * 14 && p.z > 9; i++) { run(0 - p.x, 6 - p.z); step(); }
  const legs = [], from = []; let slipped = 0;
  for (let n = 0; n < WAY.length; n++) {
    const goal = WAY[n]; if (!p.vine && !p.lift && p.ground) for (let i = 0; i < THINK / DT; i++) { const g = p.ground; if (!g) break; const c = g.turns || g.kind === 'land' ? null : [g.cx - p.x, g.cz - p.z]; if (c && Math.hypot(...c) > 0.5) run(c[0], c[1], 0.4); else I.x = I.z = 0; I.jump = false; step(); }
    if (!p.vine && !p.lift && !p.ground && n && slipped++ < 30) { back(from[n - 1]); (parts[partOf(n - 1, WAY)] ||= { t: 0, falls: 0 }).falls++; legs.at(-1).falls++; legs.at(-1).again = true; n -= 2; continue; } // it went away under him while he stood there
    if (goal.lift && p.lift === goal.s) { from[n] = keep(); legs.push({ n, part: partOf(n, WAY), falls: 0, t: 0 }); continue; } // the steam took him along while he stood and thought: then he is there
    const S = from[n] = keep(), t0 = W.t, play = q => { back(S); return goal.along ? along(goal, q) : goal.walls ? shaft(goal, q) : S.p.vine || S.p.lift ? fly(goal, q) : leap(goal, q); };
    let best = null, seen = 0; const hits = []; for (const q of plan(goal, S)) { if (!play(q)) continue; if (fresh && !goal.along && !goal.walls) { hits.push(q); if (hits.length > 9) break; continue; } let ok = 0; if (!goal.along && !goal.walls) for (const v of [{ late: 0.15 }, { late: 0.08, ax: 0.3 }, { late: 0.08, ax: -0.3 }, { late: 0.08, az: 0.3 }, { late: 0.08, az: -0.3 }]) if (play({ ...q, ...v })) ok++; if (!best || ok > best.ok) best = { q, ok }; if (ok === 5 || goal.along || goal.walls || ++seen > 7) break; }
    if (hits.length) best = { q: hits[Math.floor(R() * hits.length)] };
    const part = partOf(n, WAY), row = parts[part] ||= { t: 0, falls: 0 }, leg = { n, part, falls: 0, t: 0 }; legs.push(leg); if (!best) { leg.stuck = true; row.falls++; return { parts, legs, stuck: n }; }
    let ok = false; for (let k = 0; k < 12 && !ok; k++) { const s = slip(); ok = play(goal.along ? { late: s.late, off: s.ax * 0.6 } : goal.walls ? { ...best.q, j2: best.q.j2 + s.late * 0.6 } : { ...best.q, ...s }); if (!ok) { row.falls++; leg.falls++; } }
    if (!ok) { leg.stuck = true; return { parts, legs, stuck: n }; } leg.t = W.t - t0 + (p.vine || p.lift ? 0 : THINK); row.t += leg.t;
  }
  return { parts, legs, stuck: null };
}
// many climbs together: seconds and falls for every part, how many go up without one fall, and how long it takes when every fall means the bottom again
export function many(n, first = 1, fresh = false) {
  const all = Array.from({ length: n }, (_, i) => climb(first + i, fresh)), sum = {}, legs = {}; let clean = 0;
  for (const r of all) { if (r.stuck == null && !r.legs.some(l => l.falls)) clean++; for (const k in r.parts) { const s = sum[k] ||= { t: 0, falls: 0 }; s.t += r.parts[k].t / n; s.falls += r.parts[k].falls / n; } for (const l of r.legs) { const s = legs[l.n] ||= { falls: 0, t: 0, stuck: 0 }; s.falls += l.falls / n; s.t += l.t / n; if (l.stuck) s.stuck++; } }
  let e = 0; for (const k of Object.keys(legs).map(Number).sort((a, b) => a - b)) { const f = legs[k].falls, ok = 1 / (1 + f); e = (e + legs[k].t + (1 - ok) * 5) / ok; } // f falls for one good jump; e: seconds to get here when every fall sends you to the start (5 s to fall and walk back)
  return { n, sum, legs, clean, stuck: all.filter(r => r.stuck != null).length, whole: Object.values(sum).reduce((a, s) => a + s.t, 0), real: e };
}
if (process.argv[1]?.endsWith('castle_human.mjs')) {
  const r = many(+process.argv[2] || 6, +process.argv[3] || 1, process.argv.includes('--new')); for (const k in r.sum) console.log(k.padEnd(18), r.sum[k].t.toFixed(1).padStart(6), 's', r.sum[k].falls.toFixed(2).padStart(6), 'falls'); console.log('all of it'.padEnd(18), r.whole.toFixed(1).padStart(6), 's; without one fall', r.clean, 'of', r.n, '; stuck', r.stuck, '; with starting again after every fall', (r.real / 60).toFixed(1), 'minutes');
  if (process.argv.includes('--legs')) for (const k in r.legs) console.log(k.padStart(3), ([].concat(C.way[k].s)[0]?.look || 'rope').padEnd(9), r.legs[k].t.toFixed(1), 's', r.legs[k].falls.toFixed(2), r.legs[k].stuck ? 'STUCK ' + r.legs[k].stuck : '');
}
