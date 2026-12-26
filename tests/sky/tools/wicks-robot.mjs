// A robot that plays halls of the Hundred Wicks without a picture, for tests and measuring.
//   node tests/sky/tools/wicks-robot.mjs [runs] [halls] [safe|planned]
import { fileURLToPath } from 'node:url';
import { newRun } from '../../../web/sky/echo/rules/wicks.js';
import { after, courseOf, endHall, setupOf, ticketOf } from '../../../web/sky/combat/profile_wicks.js';
import { fightPath } from '../../../web/sky/combat/profile_path.js';
import { createTape } from '../../../web/sky/combat/profile_codec.js';
import { usesNow } from '../../../web/sky/combat/rt_spells.js';

// Fights fairly well: to the nearest one, strikes, casts what is full, steps out of a large circle.
export function hand(F) {
  const p = F.player, d = e => Math.hypot(e.x - p.x, e.z - p.z), e = F.enemies.filter(e => e.hp > 0 && !(e.born > 0)).sort((a, b) => d(a) - d(b))[0]; if (!e) return {};
  const w = F.warnings.find(w => w.source.role !== 'small' && w.progress > .5 && d(w.source) < w.range + .4), yaw = w ? Math.atan2(p.x - w.source.x, p.z - w.source.z) : Math.atan2(e.x - p.x, e.z - p.z), go = w || d(e) > 1.9;
  const skill = F.frame % 20 === 0 ? F.stats.skills.find(id => usesNow(F, id)) || 0 : 0;
  return { x: go ? Math.sin(yaw) : 0, z: go ? Math.cos(yaw) : 0, attack: !w && d(e) < 3 && F.frame % 6 === 0, dodge: !!w && F.frame % 30 === 0, skill };
}
export function playHall(run, { act = hand, load, choose = () => 0, look } = {}) {
  const T = structuredClone(ticketOf(run, load)), { F, advance } = fightPath(courseOf(T.plan), setupOf(T)), tape = createTape(); let steps = 0;
  while (!F.result && F.frame < 7199) { advance(tape.push(act(F))); steps++; look?.(F); while (F.wait) F.pick(choose(F.wait, F)); }
  return { T, F, tape: tape.encode(), picks: F.picks, steps };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [runs = 5, halls = 3, load = 'safe'] = process.argv.slice(2);
  for (let s = 1; s <= +runs; s++) {
    let run = newRun(s);
    for (let i = 0; i < +halls; i++) {
      let most = 0, hits = 0, big = 0, fell = [], hurt = 0;
      const t0 = performance.now(), { T, F, tape, picks } = playHall(run, { load, choose: (w, F) => (F.frame + s) % w.cards.length, look: F => { most = Math.max(most, F.horde.alive); for (const v of F.events) { if (v.type === 'hit') { hits++; big = Math.max(big, v.amount); } if (v.type === 'death' && v.to !== F.player) fell.push(F.t); if (v.type === 'hurt') hurt += v.amount; } } }), ms = performance.now() - t0;
      const t1 = performance.now(), R = endHall(T, tape, picks, 7200), again = performance.now() - t1, same = R.result === F.result && R.hp === F.hero.hp && JSON.stringify(R.run) === JSON.stringify(after(F));
      console.log(`run ${s} stage ${run.stage}.${run.hall} plan ${T.plan} ${F.result} ${F.t.toFixed(1)}s hp ${F.hero.hp}/${F.hero.max} hurt ${hurt} fell ${fell.length} most ${most} level ${F.run.level} hits ${hits} biggest ${big} gifts ${JSON.stringify(F.run.gifts)} spells ${F.run.skills} | 10th at ${fell[9]?.toFixed(1)} | tape ${tape.length} replay ${again.toFixed(0)}ms ${same ? 'same' : 'DIFFERENT'}`);
      if (F.result !== 'win') break;
      run = after(F); run.hp = Math.min(F.hero.max, run.hp + Math.round(F.hero.max * .05)); if (run.weapon.k === 1) run.weapon = { family: 'sword', k: 1.6 }; if (++run.hall > 3) { run.hall = 1; run.stage++; run.weapon.k *= 1.16; }
    }
  }
}
