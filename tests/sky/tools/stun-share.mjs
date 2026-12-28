// How much of a fight does a monster stand still, for every kind of weapon? (the owner, 28-12: "I dont like stun weapons its too powerful you can have small stun")
//   node tests/sky/tools/stun-share.mjs [--rules <folder like web/sky/>] [--at 15] [--n 3] [--size 1,3] [--who normal] [--spell: with spells too] [--weapons sword,hammer,...]
// still: share of the time an animal lives in which it is stunned. longest: the longest one without a break. a minute: how often each of them is stopped in a minute. all: share of the time in which every living one of a group is stopped at once.
// Your level, the players of wild-lands.mjs, flat ground. Programs, not people: a comparison, never a promise.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { load } from './wild-lands.mjs';
export const KINDS = ['bambas', 'vonkel', 'snippo', 'vliero', 'porsela', 'kwaki', 'trommo', 'oeli', 'mosso', 'lotil', 'mooguard'];
export const WEAPONS = ['sword', 'greatsword', 'dual', 'katana', 'spear', 'staff', 'bow', 'hammer', 'gauntlets', 'book', 'wand', 'thunder', 'winter', 'moon', 'storm', 'comet'];
export function share(R, weapon, { level = 15, size = 1, who = 'normal', n = 3, spell = 0, kinds = KINDS } = {}) {
  const o = { still: 0, life: 0, stops: 0, longest: 0, all: 0, time: 0, wins: 0, sec: 0, n: 0, left: 0, soon: 99 };
  for (const k of kinds) for (let i = 0; i < n; i++) {
    const run = new Map(), last = new Map();
    const f = R.fight(k, who, { level, group: size, echo: false, herd: size > 1, weapon, spell, set: 'best', fixed: true, seed: i * 31 + size, each: F => {
      let up = 0, held = 0; for (const e of F.enemies) { if (!(e.hp > 0)) continue; up++; o.life++; const was = run.get(e) || 0;
        if (e.stun > 0) { held++; o.still++; if (!was) { o.stops++; if (last.has(e)) o.soon = Math.min(o.soon, F.t - last.get(e)); } run.set(e, was + 1); o.longest = Math.max(o.longest, was + 1); last.set(e, F.t); } else run.set(e, 0); }
      if (up) { o.time++; if (held === up) o.all++; } } });
    o.n++; o.sec += f.seconds; if (f.result === 'win') { o.wins++; o.left += f.left; }
  }
  return { still: 100 * o.still / o.life, longest: o.longest / 60, minute: 3600 * o.stops / o.life, soon: o.soon, all: 100 * o.all / o.time, wins: 100 * o.wins / o.n, sec: o.sec / o.n, left: 100 * o.left / Math.max(1, o.wins) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A[i + 1]; }, from = opt('rules', null), R = await load(from ? pathToFileURL(path.resolve(from) + '/').href : undefined), spell = A.includes('--spell') ? undefined : 0;
  for (const level of opt('at', '15').split(',').map(Number)) for (const size of opt('size', '1,3').split(',').map(Number)) { console.log(`level ${level}, ${size} of them, ${opt('who', 'normal')}, ${spell === 0 ? 'only the weapon' : 'with spells'}`);
    for (const w of opt('weapons', WEAPONS.join(',')).split(',')) { const s = share(R, w, { level, size, who: opt('who', 'normal'), n: +opt('n', 3), spell });
      console.log(`  ${w.padEnd(10)} still ${s.still.toFixed(1).padStart(5)}%  longest ${s.longest.toFixed(2)}s  ${s.minute.toFixed(1).padStart(4)} a minute  again after ${s.soon.toFixed(1).padStart(4)}s  all ${s.all.toFixed(1).padStart(5)}%  | wins ${s.wins.toFixed(0).padStart(3)}% ${s.sec.toFixed(1)}s ${s.left.toFixed(0)}% left`); } }
}
