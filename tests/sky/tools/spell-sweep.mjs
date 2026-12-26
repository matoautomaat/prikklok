// Every spell in the rules alone, by every kind of weapon and in every situation that spoils things: does it begin, end, give the hands back, leave nothing, hit something?
//   node tests/sky/tools/spell-sweep.mjs [ids…]      lines with ? are worth a look in the real page (bug-robot.cjs spells)
import { createCombat } from '../../../web/sky/combat/rules.js';
import { SPELLS } from '../../../web/sky/echo/rules/spells.js';

const only = process.argv.slice(2).map(Number), FAMILY = ['sword', 'staff', 'bow', 'book', 'axe', 'dagger', 'spear', 'wand', 'greatsword', 'fists'].filter(Boolean), DT = 1 / 60;
const wall = (x, z) => x < 1.2 && Math.abs(z) < 40 && Math.abs(x) < 40 ? 0 : -Infinity, open = (x, z) => Math.abs(x) < 40 && Math.abs(z) < 40 ? 0 : -Infinity;
const CASES = {
  near: { d: 2.4 }, three: { d: 2.4, n: 3 }, middle: { d: 5.5 }, far: { d: 9 }, away: { d: 26 }, feet: { d: .2 },
  moving: { d: 5, step: (F, i) => ({ move: Math.PI / 2 }), walk: true }, air: { d: 3, air: true }, wall: { d: 3, floor: wall }, twice: { d: 3, step: (F, i, id) => i === 8 ? { skill: id } : {} }, 
  dodge: { d: 3, step: (F, i) => i === 14 ? { dodge: true, move: 1 } : {} }, taps: { d: 3, step: (F, i) => ({ attack: i % 12 === 0 }) }, dies: { d: 3, kill: 20 }, dieslate: { d: 3, kill: 100 }, lost: { d: 3, gone: 30 }, high: { d: 3, up: 3 },
};
function play(id, fam, name, rank) {
  const c = CASES[name], s = SPELLS[id], p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, n = c.n || 1;
  const F = createCombat({ player: p, floor: c.floor || open, enemies: Array.from({ length: n }, (_, i) => ({ species: 'dakko', id: 'e' + i, level: 24, x: (i - (n - 1) / 2) * 1.4, y: c.up || 0, z: c.d, yaw: Math.PI, stationary: true })), stats: { hp: 1000, crit: 0, level: 24, skills: [id], ranks: { [id]: rank }, shield: fam === 'sword', family: fam }, seed: 3 });
  for (const e of F.enemies) { e.hp = e.max = 90000; e.rest = 1e6; } F.hero.charge[id] = 99; const max = F.hero.max;
  const M = { id, begin: null, free: null, harm: 0, blows: 0, short: null, bad: '', fall: 0, end: '', moved: 0, twice: 0 }; let cast = false;
  for (let i = 0; i < 60 * 34; i++) {
    if (c.air) { const t = i * DT; if (t < 1.1) { p.y = Math.max(0, 1.2 + 4 * t - 6 * t * t); p.ground = p.y <= 0; } }
    const input = c.step?.(F, i, id) || {}; if (!i) input.skill = id; if (c.walk && !F.hero.action?.skill) p.x = Math.min(30, p.x + 3 * DT);
    if (c.kill === i) for (const e of F.enemies) e.hp = 1; if (c.gone === i) for (const e of F.enemies) { e.z = 34; }
    const was = F.enemies.map(e => e.hp); F.step(input); const a = F.hero.action;
    if (a?.skill === id && !cast) { cast = true; M.begin ??= i; if (M.begin !== i) M.twice++; } if (cast && a?.skill !== id) { cast = false; M.free ??= i; }
    for (const e of F.events) { if (e.type === 'short') M.short ??= e.why; }
    F.enemies.forEach((e, k) => { if (e.hp < was[k]) { M.harm += was[k] - e.hp; M.blows++; } });
    for (const v of [p.x, p.y, p.z, F.hero.hp, ...F.enemies.flatMap(e => [e.x, e.y, e.z, e.hp])]) if (!Number.isFinite(v)) M.bad ||= `NaN at ${i}`;
    if (!c.air && !Number.isFinite((c.floor || open)(p.x, p.z, p.y))) M.fall++; M.y = p.y; if (F.result) { M.end = F.result + '@' + i; if (F.result === 'win' && i > 260) break; if (F.result !== 'win') break; }
  }
  M.left = [F.fields.length && 'fields ' + F.fields.length, F.hero.hidden && 'hidden', F.hero.action && 'action', F.aids?.length && 'aids ' + F.aids.length, p.y > .05 && !c.up && 'height ' + p.y.toFixed(1), F.warnings.length && 'marks ' + F.warnings.length].filter(Boolean); return M;
}
const families = only.length ? FAMILY : FAMILY.slice(0, 5);
for (const id of Object.keys(SPELLS).map(Number)) { if (only.length && !only.includes(id)) continue; const s = SPELLS[id], rows = {};
  for (const fam of families) for (const rank of [1, 4]) for (const name of Object.keys(CASES)) {
    let M; try { M = play(id, fam, name, rank); } catch (x) { M = { throws: x.stack.split('\n').slice(0, 3).join(' | ').slice(0, 260) }; }
    const no = name === 'away' || name === 'feet', odd = M.throws ? ['THROWS ' + M.throws] : [M.bad, M.begin === null && `no start (${M.short})`, M.begin > 2 && `starts late ${M.begin}`, M.begin !== null && M.free === null && !M.end && 'never gives back', M.free - M.begin > s.busy + 12 && name !== 'air' && `held ${M.free - M.begin} (${s.busy})`, M.left.length && `left: ${M.left}`, s.power && M.begin !== null && !M.harm && !no && !['dodge', 'lost', 'high', 'taps'].includes(name) && s.how === 'press' && 'no harm', M.fall && `off the floor ${M.fall}`, M.twice && name !== 'twice' && 'began twice', M.end && !['dies', 'dieslate'].includes(name) && 'end ' + M.end].filter(Boolean);
    if (odd.length) { const k = name + ': ' + odd.join(', '); (rows[k] ||= []).push(fam + rank); }
  }
  console.log(`spell ${id}${Object.keys(rows).length ? '' : '  ok'}`); for (const [k, l] of Object.entries(rows)) console.log(`   ? ${k}   [${l.length === families.length * 2 ? 'all' : l.join(' ')}]`);
}
