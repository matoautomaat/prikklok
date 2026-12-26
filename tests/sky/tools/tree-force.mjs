// What points, ranks, weapon kinds and the shield do to the strength of a traveller: whole fights with the real rules on a flat floor,
// played by the simple players of hunt-brain.mjs. Programs, not people: numbers to compare, never a promise.
//   node tests/sky/tools/tree-force.mjs begin|owner|kinds|ranks|high|branches|giants [fights for each kind of animal] [--only <word>] [--rules <folder>]
//   high also takes --level 30 (or 60, 23, ...). With --rules on an older version points do nothing: the same traveller as he is there.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { HERE } from './hunt-grid.mjs';
import { rulesOf, play, mid, mean, GIANTS } from './hunt-brain.mjs';
import { BRANCHES, more, judge } from '../../../web/sky/echo/rules/spells.js';

const PARTS = ['helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact'];
export const FOUR = { sword: [41, 40, 1, 16], dual: [41, 40, 1, 16], katana: [41, 40, 1, 16], greatsword: [40, 38, 1, 16], spear: [40, 38, 1, 16], hammer: [40, 38, 1, 16], gauntlets: [40, 38, 1, 16], staff: [39, 38, 1, 16], book: [39, 38, 1, 16], bow: [42, 8, 1, 16], wand: [39, 38, 1, 16] };
const OWN = { sword: ['wrist'], dual: ['wrist'], gauntlets: ['wrist'], greatsword: ['swing'], katana: ['wrist'], spear: ['swing'], hammer: ['swing'], staff: ['staff'], book: ['staff'], bow: ['string'], wand: ['staff'] };
// Everything on force: first the gifts of this weapon, then the ranks of the four, then what else makes a blow harder or a spell cheaper.
export const force = (kind, four) => [...['staff', 'book', 'wand'].includes(kind) ? ['spark'] : kind === 'bow' ? ['eye'] : ['hand'], ...OWN[kind], ...four.map(String), 'eye', 'gap', 'spark', 'skin', 'long', 'feet', 'start', 'tough', 'calm', 'stand', 'drink'];
export function learn(h, keys) { // as far as the points go, in this order
  let t = {};
  for (const k of keys) for (let i = 0; i < 4; i++) { const n = more({ ...h, tree: t }, k); if (judge({ ...h, tree: t }, n)) break; t = n; }
  return t;
}
const make = (H, { level, weapon = 'sword0', four, set = -1, shield = '', tree = null, uses = 0, spec = 0 }) => {
  const h = H.heroOf({}); h.level = level; h.spec = spec; h.gear = { weapon, ...(shield ? { offhand: shield } : {}), ...(set < 0 ? {} : Object.fromEntries(PARTS.map(k => [k, k + set]))) };
  h.skills = four; for (const id of four) h.uses[id] = uses; if (tree) h.tree = learn(h, tree); return h;
};
const result = (R, h, kinds, seeds, o) => {
  const stats = R.H.statsOf(h), Q = { ...R, stats: () => stats, createCombat: a => R.createCombat({ ...a, stats }) }; // play() puts its own critical chance in; here the real one counts
  return { stats, l: kinds.flatMap(s => seeds.map(k => play(Q, o.boss ? [s] : o.echo === false ? [s] : [s, s], k, { hero: h.level, foe: h.level, ...o }))) };
};
const say = (name, { stats, l }) => console.log(`${name.padEnd(40)} ${mid(l.map(r => r.t)).toFixed(1).padStart(5)} s (${mid(l.map(r => r.t), .1).toFixed(0)}-${mid(l.map(r => r.t), .9).toFixed(0)}) wins ${String(Math.round(100 * l.filter(r => r.result === 'win').length / l.length)).padStart(3)}% left ${mean(l.map(r => r.left)).toFixed(2)} blows ${mean(l.map(r => r.blows)).toFixed(1)} calm ${mean(l.map(r => r.calm)).toFixed(2)} top spell ${mean(l.map(r => r.top)).toFixed(2)}/${Math.max(...l.map(r => r.top)).toFixed(2)}  ${stats.skills.join(' ')}`);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), take = k => { const i = args.indexOf(k); return i < 0 ? '' : args.splice(i, 2)[1]; };
  const from = take('--rules'), only = take('--only'), level = +take('--level') || 30, at = from ? pathToFileURL(from + '/').href : HERE;
  const R = await rulesOf(at), [what = 'owner', n = 3] = args, seeds = Array.from({ length: +n }, (_, k) => k + 1), old = !!from; R.H = await import(new URL('echo/rules/hero.js', at).href);
  const run = (name, hero, o = {}) => { if (only && !name.includes(only)) return; const h = make(R.H, hero); say(name, result(R, h, o.boss ? [o.boss] : R.species, seeds, o)); };
  if (what === 'begin') for (const w of ['sword0', 'staff0', 'bow0']) for (const t of old ? [null] : [null, force(w.slice(0, -1), [1, 16, 38, 23])])
    run(`1 ${w} only presses${t ? ', one point' : ''}`, { level: 1, weapon: w, four: [1, 16, 38, 23], tree: t }, { cast: false, team: false, foe: 2, beat: .45, echo: false });
  if (what === 'owner') for (const w of ['sword0', 'staff0', 'bow0']) for (const [say, uses, t] of [['new', 0, 0], ['won 20x', 20, 0], ['points', 0, 1], ['won 20x, points', 20, 1]]) { if (old && t) continue;
    const kind = w.slice(0, -1), four = kind === 'sword' ? [9, 16, 1, 8] : kind === 'staff' ? [39, 38, 1, 16] : [42, 8, 1, 16]; run(`9 ${w} ${say}`, { level: 9, weapon: w, four, uses, tree: t ? force(kind, four) : null }, { foe: 8 }); }
  if (what === 'kinds' || what === 'high') { const L = what === 'high' ? level : 11, g = what === 'high' ? Math.min(6, Math.floor(L / 10)) : 1;
    for (const k in FOUR) for (const t of old ? [null] : [null, force(k, FOUR[k])]) run(`${L} ${k}${t ? ', points' : ''}`, { level: L, weapon: k + g, shield: 'offhand' + g, set: what === 'high' ? g : -1, four: FOUR[k], uses: what === 'high' ? 20 : 4, tree: t }); }
  if (what === 'ranks') for (const k in FOUR) for (const [i, uses] of [0, 4, 10, 20].entries()) run(`15 ${k} rank ${i + 1}`, { level: 15, weapon: k + 1, shield: 'offhand1', set: 1, four: FOUR[k], uses });
  if (what === 'branches') for (const k of ['sword', 'staff']) for (const b of [null, ...old ? [] : BRANCHES]) run(`${level} ${k} branch ${b?.id || 'none'}`, { level, weapon: k + 2, shield: 'offhand2', set: 2, four: FOUR[k], uses: 10, tree: b && [...b.gifts, ...b.spells.map(String)] });
  if (what === 'giants') for (const k of ['sword', 'staff', 'bow', 'hammer']) for (const t of old ? [null] : [null, 1]) for (const id in GIANTS) { const L = Math.min(30, GIANTS[id] + 2);
    run(`${id} ${k}${t ? ', points' : ''}`, { level: L, weapon: k + 2, shield: 'offhand2', set: 2, four: FOUR[k], uses: 10, tree: t && force(k, FOUR[k]) }, { boss: id, foe: GIANTS[id], dodge: .5 }); }
}
