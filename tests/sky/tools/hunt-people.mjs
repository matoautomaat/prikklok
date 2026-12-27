// Whole hunts by players of different skill, with the real rules on a flat floor. Answers: does somebody who plays normally see the
// first attack, how long does it take, who wins, and with how much strength left?
//   node tests/sky/tools/hunt-people.mjs [fights for each kind of animal] [--levels hero:animal:equipment,..] [--rules folder] [--per]     --per: a line for every animal
// Simple programs, not people: they press at a human pace, see a warning late and forget things. A comparison, never a promise.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { rules, HERE } from './hunt-grid.mjs';

const DT = 1 / 60, RUN = 7, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const roll = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// rate: presses a second · heed: how often it does something about a warning · dodge: how much of that is the dodge button ·
// react: seconds before it sees one · patient: does not cut into a warning · spell: how gladly it holds Arc Lightning
export const PEOPLE = {
  press: { rate: 5, heed: 0, dodge: 0, react: .4, patient: 0, spell: 0 },
  beginner: { rate: 3.5, heed: .3, dodge: .3, react: .42, patient: .1, spell: .15 },
  normal: { rate: 4, heed: .7, dodge: .5, react: .3, patient: .4, spell: .35 },
  good: { rate: 5, heed: .95, dodge: .75, react: .22, patient: .85, spell: .5 },
  spells: { rate: 4, heed: .5, dodge: .5, react: .3, patient: .2, spell: 1 },
};
// Somebody at the buttons: gives the step of the feet (yaw, speed) and the input.
export function person(kind, rand) {
  const q = { ...PEOPLE[kind] }, r = (a, b) => a + (b - a) * rand(), side = () => (rand() < .5 ? -1 : 1);
  let next = 0, mark = null, plan = null, until = 0, dodged = false, turn = side(), held = 0;
  return F => {
    const p = F.player, h = F.hero, e = F.target || F.primary, d = far(p, e), look = to(p, e), I = {}, go = { yaw: look, speed: 0, look };
    const w = F.warnings.find(s => s.source.hp > 0);
    if (w?.source.cue !== mark) {
      mark = w?.source.cue; dodged = false; turn = side();
      plan = mark && { from: F.t + q.react * r(.8, 1.3), heed: rand() < q.heed, dodge: rand() < q.dodge, wait: rand() < q.patient, lead: r(.05, .2) };
    }
    if (d > 2.1 && !h.dodge) go.speed = RUN * Math.min(1, (d - 1.7) / .8);
    let busy = false;
    if (w && F.t >= plan.from) {
      const s = w.source, off = to(p, s), left = w.at - mark.t + (w.move === 'charge' ? Math.max(0, far(p, s) - .45) / 23 : 0);
      if (plan.wait) { busy = true; go.speed = 0; }
      if (plan.heed) {
        const inside = !w.started && ['meteor', 'pool', 'dive'].includes(w.move) ? far(p, w) < w.range + .4 : w.locked && w.move !== 'wave';
        if (plan.dodge) { if (!dodged && left < plan.lead && !h.dodgeCd) { dodged = true; Object.assign(I, { dodge: true, move: off + turn * 1.5708 }); } }
        else if (inside) { go.yaw = off + turn * (w.move === 'blast' || w.move === 'slam' ? 3.1416 : 1.5708); go.speed = RUN; busy = true; }
        else if (w.move === 'wave' && w.started && w.range > d - 1.6 && p.y === 0) I.hop = true;
      }
    }
    if (F.t >= next && !busy) {
      next = F.t + r(.7, 1.4) / q.rate;
      if (d < 9 && !F.stats.skills.some(id => id === 1 && h.cd[1]) && rand() < q.spell * .5) { I.skill = 1; held = F.t + r(.4, 1.2); }
      else if (d < 3.6) I.attack = true;
    }
    if (h.action?.kind === 'channel' || I.skill) { if (F.t < held) I.held = 1; go.speed = 0; }
    return { I, go };
  };
}
// A full set of one rarity (0 to 6), sword in hand. -1: what everybody begins with.
const wear = n => n < 0 ? null : { weapon: 'sword' + n, ...Object.fromEntries(['offhand', 'helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact'].map(k => [k, k + n])) };
export function hunt(R, { species, kind = 'normal', hero = 8, foe = hero, seed = 1, echo = true, limit = 7200, gear = -1, temper = 'calm', companions = [], group = 0, log = null }) {
  const rand = roll(seed * 7919 + 13), a = rand() * 6.283, distance = 3.4 + rand() * 3, z = distance;
  const p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, enemies = [{ id: 'one', species, level: foe, temper, x: 0, y: 0, z, yaw: Math.PI }];
  if (group) { enemies.length = 0; for (let i = 0; i < group; i++) enemies.push({ id: 'w' + i, species, level: foe, temper, pack: group, leads: !i, job: i ? i > 1 ? 'far' : 'ring' : 'close', x: [0, 2, -2.2, 1][i], y: 0, z: 4 + (i ? 1.8 : 0), yaw: Math.PI }); }
  else if (echo) enemies.push({ id: 'echo', species, level: foe, temper, x: Math.sin(a) * 2.7, y: 0, z: z + Math.abs(Math.cos(a)) * 2.7, yaw: Math.PI });
  const F = R.createCombat({ player: p, stats: { ...R.stats(hero, [1, 7, 6, 19], wear(gear)), crit: .05 + (gear < 0 ? 0 : .01 * gear) }, seed: seed * 31 + 7, floor: () => 0, enemies, companions });
  const who = person(kind, rand), out = { species, kind, seen: 0, own: 0, all: 0, warned: 0, hits: 0, perfect: 0, broke: 0, down: 0, first: null, kinds: new Set(), pause: Infinity };
  let ended = 0; const cues = new Map(); let air = 0;
  while (!F.result && F.frame < limit) {
    const { I, go } = who(F);
    if (go.speed && !F.hero.dodge) { p.x += Math.sin(go.yaw) * go.speed * DT; p.z += Math.cos(go.yaw) * go.speed * DT; }
    if (I.hop) { if (!air) air = 40; delete I.hop; }
    if (air) { air--; p.y = Math.sin(air / 40 * Math.PI) * 1.3; p.ground = !air || null; if (!air) { p.y = 0; p.ground = true; } }
    p.yaw = go.look; F.step(I); log?.(F);
    for (const v of F.events) {
      if (v.type === 'hurt') out.hits++;
      if (v.type === 'perfect') out.perfect++;
      if (v.type === 'interrupt') out.broke++;
      if (v.type === 'stagger') out.down++;
    }
    for (const e of F.enemies) if (e.cue && !cues.has(e.cue)) { cues.set(e.cue, { e }); if (e === F.primary) out.warned++; if (ended) out.pause = Math.min(out.pause, F.frame - ended); ended = 0; }
    for (const [c, k] of cues) {
      if (!k.out && c.marks.some(m => m.started)) { k.out = true; out.all++; out.kinds.add(c.id); if (k.e === F.primary) { out.seen++; if (c.own) out.own++; out.first ??= F.frame; } }
      if (k.e.cue !== c) { if (k.out) ended = F.frame; cues.delete(c); }
    }
  }
  return { ...out, kinds: out.kinds.size, result: F.result || 'open', seconds: F.frame / 60, left: F.hero.hp / F.hero.max };
}
export function sums(l) {
  const s = l.map(r => r.seconds).sort((a, b) => a - b), at = k => +s[Math.min(s.length - 1, Math.floor(k * s.length))].toFixed(1), pc = f => Math.round(100 * l.filter(f).length / l.length), mean = f => +(l.reduce((n, r) => n + f(r), 0) / l.length).toFixed(2);
  return { fights: l.length, 'sees first %': pc(r => r.seen), 'own %': pc(r => r.own), 'win %': pc(r => r.result === 'win'), 'lose %': pc(r => r.result === 'lose'), p10: at(.1), median: at(.5), p90: at(.9), '8-20 s %': pc(r => r.seconds >= 8 && r.seconds <= 20),
    'life left': mean(r => r.left), attacks: mean(r => r.all), kinds: mean(r => r.kinds), hits: mean(r => r.hits), perfect: mean(r => r.perfect), broke: mean(r => r.broke), down: mean(r => r.down) };
}
function show(t) {
  const keys = Object.keys(Object.values(t)[0]), wide = keys.map(k => Math.max(6, k.length));
  console.log(''.padEnd(9), keys.map((k, i) => k.padStart(wide[i])).join(' '));
  for (const [name, r] of Object.entries(t)) console.log(name.padEnd(9), keys.map((k, i) => String(r[k]).padStart(wide[i])).join(' '));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), option = k => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; };
  const from = option('--rules'), levels = option('--levels') || '1:3,8:8,15:15,25:25', per = args.includes('--per'), n = +args.find(a => +a) || 20, R = await rules(from ? pathToFileURL(from + '/').href : HERE);
  for (const pair of levels.split(',')) {
    const [hero, foe, gear = -1] = pair.split(':').map(Number), table = {}, by = {};
    for (const kind in PEOPLE) { const l = R.species.flatMap(species => Array.from({ length: n }, (_, i) => hunt(R, { species, kind, hero, foe, gear, seed: i + 1 }))); table[kind] = sums(l); by[kind] = l; }
    console.log(`hero ${hero}, animal ${foe} with its Echo, equipment ${gear}`); show(table);
    if (per) for (const kind of ['press', 'normal', 'spells']) { console.log(kind); show(Object.fromEntries(R.species.map(s => [s, sums(by[kind].filter(r => r.species === s))]))); }
  }
}
