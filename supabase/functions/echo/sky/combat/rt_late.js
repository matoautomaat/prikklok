// THE DEMON CASTLE: who comes in the middle of a fight (echo/rules/keep_groups.js says who and how). Part of rt_keep.js; the service plays it again:
// dice only from F.rand, no clock but F.t. A newcomer has e.born > 0: it cannot hit or be hit, and it stands already where it will fight.
// The climb out of the lava, the fall and the run through the door are only a picture of those seconds (e.entry, view_entry.js).
//   const L = createLate(F, { at, half, late, add })     add(raw, { x, z, born, entry }) -> the enemy, or null when there is no floor
//   L.open()  L.waiting: so many still come   L.step()   once a step, after the others
//   events: late { how, list: [{ id, x, z }], time }  the first sign · wake { to }  a statue breaks open
import { Math } from './rt_exact.js';
import { clamp, dist, emit, yawTo } from './rt_space.js';

export const LATE = { room: 6, wake: 1, sleep: 9, stone: 999, born: { lava: 1.15, drop: .95, gate: 1.05 }, apart: 2.6, next: .3 }; // room: so many on their feet at once · sleep: a statue wakes at last after so many seconds
const HOW = { lava: 'lava', drop: 'drop', gate: 'gate' };
export function createLate(F, { at, half, late, add }) {
  const list = (late?.who || []).map(q => (Array.isArray(q) ? { species: q[0], props: q[1] || null } : { species: q, props: null })), how = HOW[late?.how] || 'drop', all = list.length; let on = false, next = 0, n = 0;
  const up = () => { let k = 0; for (const e of F.enemies) if (e.hp > 0 && !e.called && !e.stone) k++; return k; };
  // where the k-th of them stands, never on top of you
  const places = [];
  function lay() {
    const p = F.player, side = late.door || [0, 1], most = half - .9, back = dist(p, at) > 1 ? yawTo(p, at) : F.rand() * 6.2832, turned = F.rand() < .5 ? -1 : 1;
    for (let k = 0; k < all; k++) {
      const mid = k - (all - 1) / 2; let x, z;
      if (how === 'gate') { x = at.x + side[0] * most + side[1] * mid * 1.3; z = at.z + side[1] * most + side[0] * mid * 1.3; }
      else { // lava: over the edge on the far side of you and beside it, one after the other · drop: round the middle
        const a = back + turned * (how === 'lava' ? mid * .85 + .3 : k * 2.4 + 1), s = Math.sin(a), c = Math.cos(a), far = how === 'lava' ? most / Math.max(Math.abs(s), Math.abs(c)) : half * .5; x = at.x + s * far; z = at.z + c * far;
      }
      x = clamp(x, at.x - most, at.x + most); z = clamp(z, at.z - most, at.z + most);
      const q = { x, z }, d = dist(q, p); if (d < LATE.apart) { const a = yawTo(p, at) + turned * .7 * (k + 1), l = LATE.apart + .4; q.x = clamp(p.x + Math.sin(a) * l, at.x - most, at.x + most); q.z = clamp(p.z + Math.cos(a) * l, at.z - most, at.z + most); }
      const ax = Math.abs(q.x - at.x) >= Math.abs(q.z - at.z); q.out = how === 'gate' ? [side[0], side[1]] : ax ? [q.x < at.x ? -1 : 1, 0] : [0, q.z < at.z ? -1 : 1]; places.push(q); // out: the way over the edge
    }
  }
  const wake = e => { e.stone = false; e.born = LATE.wake; e.near = dist(e, F.player); emit(F, 'wake', e, { from: e, time: LATE.wake }); };
  return {
    get waiting() { return list.length; },
    open() { for (const e of F.enemies) if (e.statue) { e.stone = true; e.born = LATE.stone; } if (F.primary?.stone) wake(F.primary); }, // you struck the statue itself: it wakes at once
    step() {
      let others = up(); // the ones on their feet
      for (const e of F.enemies) if (e.stone && e.hp > 0) { if (others <= 1 && !(on && list.length) || F.t > LATE.sleep) { wake(e); others++; } else e.born = LATE.stone; }
      if (!list.length) return;
      if (!on) { if (others > late.left && F.t < late.after) return; on = true; lay(); next = F.t + (how === 'gate' ? .5 : .2); emit(F, 'late', { x: at.x, y: at.y, z: at.z }, { how, door: late.door || [0, 1], list: places.map((q, k) => ({ id: list[k].species, x: q.x, z: q.z, out: q.out })), time: LATE.born[how] }); }
      if (F.t < next || others >= LATE.room) return;
      const q = list.shift(), o = places[n++]; next = F.t + LATE.next;
      add(q, { x: o.x, z: o.z, born: LATE.born[how], entry: { how, out: o.out, time: LATE.born[how] } });
    },
  };
}
