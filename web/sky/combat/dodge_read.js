// How your last dodge went, read from the events of the rules. Nothing here is ever read back by them.
//   spent    pressed while the last one still counts: nothing happens, and you hear that it did not
//   clear    you were gone before it landed: good
//   perfect  it met you in the first .16 s: the next blow is an answer
//   early    you had already come out of it when the blow landed
//   late     you pressed just after the blow had landed
import { contains } from './rt_space.js';

export const READ = { clear: .75, early: .45, late: .22 }; // seconds in which the two still belong together
export const SAY = { early: ['Just too early', '躲早了'], late: ['Just too late', '躲晚了'] };
const PAUSE = 6; // seconds between two such words: a hint, not a teacher who talks all the time

export function createReader() {
  let t = 0, from = null, began = -9, struck = -9, used = true, said = -9;
  function reset() { t = 0; from = null; began = struck = said = -9; used = true; }
  // One picture later: what there is to tell, at most one thing.
  function read(F, events, dt = 0) {
    t += dt; let out = null;
    const p = F.player;
    for (const e of events) {
      if (e.plain) continue; // a normal attack (rt_plain.js) has nothing to do with your dodge
      if (e.type === 'dodge' && e.to === p) {
        if (t - struck < READ.late) { out = 'late'; used = true; } else used = false;
        began = t; const at = F.hero.left || p; from = { x: at.x, y: at.y, z: at.z };
      } else if (e.type === 'perfect') { out = 'perfect'; used = true; }
      else if (e.type === 'hurt' && e.from) {
        struck = t;
        if (!used && t - began < READ.early) out = 'early';
        used = true;
      } else if ((e.type === 'impact' || e.type === 'dash') && e.from && e.from !== p && e.shape && !used && t - began < READ.clear && contains(e.shape, from) && !contains(e.shape, p)) { out ||= 'clear'; used = true; }
      else if (e.type === 'spent') out ||= 'spent';
    }
    return out;
  }
  // The words, seldom. Only for what you can do better.
  function word(verdict) { if (!SAY[verdict] || t - said < PAUSE) return null; said = t; return SAY[verdict]; }
  return { read, word, reset };
}
