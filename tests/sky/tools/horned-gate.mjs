// The Horned Gate: how often do scripted players (programs, not people; those of wild-lands.mjs) beat the camp of two and the three before the gate, and how many of the three lie down when it goes wrong?
//   node tests/sky/tools/horned-gate.mjs [--n 40] [--at 36,37,38,41] [--story]
// tries: how many tries it takes until all three have fallen within KEEP (whoever fell stays fallen for the gate, also when you go down yourself; echo/peak_gate.js), 25 s to walk back each time.
import { fileURLToPath } from 'node:url';
import { load } from './wild-lands.mjs';
export async function gate({ n = 40, at = [36, 37, 38, 41], who = ['good', 'normal', 'careless', 'clumsy'], keep = 600, story = false } = {}) { // story: in the story form, two levels above you (echo/rules/story_form.js)
  const R = await load(), out = [];
  for (const level of at) for (const kind of who) {
    const run = (group, a, b, low = story ? level + 2 : a, high = story ? level + 2 : b) => Array.from({ length: n }, (_, i) => { const f = R.fight('mooguard', kind, { level, above: low + i % (high - low + 1) - level, group, echo: false, seed: i + 1, story }); return { ...f, down: f.result === 'win' ? group : Math.min(group - 1, f.dead) }; });
    const wins = l => Math.round(100 * l.filter(f => f.result === 'win').length / l.length), camp = run(2, 37, 39), three = run(3, 39, 41);
    // tries in a row: whoever fell stays away for KEEP seconds, so the next time there are fewer of them (peak_gate.js); 25 s to walk back.
    const some = [, run(1, 39, 41), run(2, 39, 41), three]; let sum = 0, stuck = 0;
    for (let s = 0; s < n; s++) { let fell = [], T = 0, k = 0; for (; k < 20; k++) { fell = fell.filter(t => T - t < keep); const left = 3 - fell.length, f = some[left][(s * 7 + k) % n]; T += f.seconds; if (f.result === 'win') break; for (let d = 0; d < f.down; d++) fell.push(T); T += 25; } sum += k + 1; if (k === 20) stuck++; }
    out.push({ level, kind, camp: wins(camp), gate: wins(three), two: wins(some[2]), one: wins(some[1]), sec: Math.round(three.reduce((a, f) => a + f.seconds, 0) / n), down: +(three.reduce((a, f) => a + f.down, 0) / n).toFixed(1), tries: +(sum / n).toFixed(1), stuck });
  }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const o = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }; for (const r of await gate({ story: process.argv.includes('--story'), n: +o('--n', 40), at: o('--at', '36,37,38,41').split(',').map(Number) })) console.log(`you ${r.level} ${r.kind.padEnd(9)} camp ${String(r.camp).padStart(3)} %  gate ${String(r.gate).padStart(3)} % (two left ${r.two} %, one left ${r.one} %) in ${r.sec} s, ${r.down} of 3 down, open after ${r.tries} tries${r.stuck ? `, ${r.stuck} never` : ''}`); }
