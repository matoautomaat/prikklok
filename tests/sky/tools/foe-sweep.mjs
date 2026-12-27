// Every giant and every wild kind in the rules alone, seconds instead of minutes: does it come, does it strike, does it stay on the floor and in its ground, whatever you do?
//   node tests/sky/tools/foe-sweep.mjs [ids…]      lines with ? are worth a look in the real page (bug-robot.cjs)
import { createCombat } from '../../../web/sky/combat/rules.js';
import { GIANTS, KITS } from '../../../web/sky/combat/rt_kits.js';

const only = process.argv.slice(2), L = 24, floor = (x, z) => Math.abs(x) < 40 && Math.abs(z) < 40 ? 0 : -Infinity;
const PLAYS = {
  still2: p => {}, still6: (p, t, e, a) => { p.x = a.x; p.z = a.z; },
  jumps: (p, t) => { const u = t % .8; p.y = 6.5 * u - 8.1 * u * u; p.ground = u < .02; },
  circles: (p, t, e) => { p.x = e.home.x + 5 * Math.sin(t * .9); p.z = e.home.z + 5 * Math.cos(t * .9); },
  behind: (p, t, e) => { p.x = e.x - 1.8 * Math.sin(e.yaw); p.z = e.z - 1.8 * Math.cos(e.yaw); },
  feet: (p, t, e) => { p.x = e.x; p.z = e.z; },
  edge: (p, t, e) => { p.x = e.home.x + 9; p.z = e.home.z; },
};
function play(id, boss, name, act, part) {
  const p = { x: 0, y: 0, z: name === 'still6' ? 6 : name === 'edge' ? 9 : 2.5, yaw: Math.PI, ground: true, vx: 0, vz: 0 };
  const F = createCombat({ player: p, enemies: [{ id, species: id, ...(boss ? { boss: id, stage: 1 } : {}), level: L, x: 0, y: 0, z: 0, yaw: 0 }], stats: { hp: 1e6, level: L, crit: 0 }, seed: 7, floor, visible: () => true }), e = F.primary, M = { quiet: 0, first: 0, blows: {}, hurt: 0, off: 0, y: 0, bad: 0, end: '' };
  if (part < 1) e.hp = Math.round(e.max * part); let since = 0, was = null; const at = { x: p.x, z: p.z };
  for (let i = 1; i <= 50 * 60; i++) {
    F.hero.hp = F.hero.max; act(p, i / 60, e, at); if (name !== 'jumps') { p.y = 0; p.ground = true; } p.vx = p.vz = 0;
    F.step({}); const id = e.cue?.id || null; since += 1 / 60; if (e.cue || F.warnings.length) since = 0; if (id && id !== was) { M.blows[id] = (M.blows[id] || 0) + 1; M.first ||= +(i / 60).toFixed(1); } was = id; M.quiet = Math.max(M.quiet, since);
    if (F.events.some(v => v.type === 'hurt')) M.hurt++; M.off = Math.max(M.off, Math.hypot(e.x - (e.home?.x || 0), e.z - (e.home?.z || 0))); M.y = Math.max(M.y, Math.abs(e.y)); if (![e.x, e.y, e.z, e.yaw, e.hp, p.x, p.z].every(Number.isFinite)) { M.bad = i; break; } if (F.result) { M.end = F.result + ' ' + (i / 60).toFixed(0); break; }
  }
  return M;
}
for (const [boss, list] of [[true, Object.keys(GIANTS)], [false, Object.keys(KITS)]]) for (const id of list) { if (only.length && !only.includes(id)) continue; let out = [];
  for (const part of boss ? [1, .55, .2] : [1]) for (const [name, act] of Object.entries(PLAYS)) {
    let M; try { M = play(id, boss, name, act, part); } catch (x) { out.push(`   ? ${name} ${part} THROWS ${x.message.slice(0, 120)}`); continue; }
    const odd = [M.bad && 'NOT A NUMBER', M.quiet > 6 && `quiet ${M.quiet.toFixed(1)}`, !Object.keys(M.blows).length && 'never strikes', !M.hurt && !['circles', 'behind'].includes(name) && 'never hits', M.y > .6 && `height ${M.y.toFixed(1)}`, M.off > 24 && `off ${M.off.toFixed(1)}`, M.end && `ends ${M.end}`].filter(Boolean);
    if (odd.length) out.push(`   ? ${name} ${part}: ${odd.join(', ')}  ${JSON.stringify(M.blows)} hurt ${M.hurt}`);
  }
  console.log((boss ? 'giant ' : 'wild  ') + id + (out.length ? '' : '  ok')); for (const l of out) console.log(l);
}
