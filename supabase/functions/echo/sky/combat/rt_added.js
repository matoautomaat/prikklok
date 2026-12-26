// An element that you ADD to a spell (echo/rules/spells.js: '38e'). The spell itself stays as it is; whom it hits also burns for a while,
// or the lightning jumps to a second one. Never more than once in BEAT seconds for one animal, so a spell of many small blows gets no more of it.
//   also(F, e, skill, added)   after a blow of that spell      answer(F, from)   who strikes the shield of light gets it back
// Picture and sound: added.js, by `added` on the hit.
import { hit } from './rt_hits.js';
import { dist, emit } from './rt_space.js';

export const BEAT = .5, FAR = 5.5, POWER = { fire: 6, lightning: 14, alone: 6 };
const near = (F, e) => { let q = null, best = FAR; for (const o of F.enemies) { if (o === e || !o.hp || o.peaceful) continue; const d = dist(e, o); if (d < best && F.visible(e, o)) { q = o; best = d; } } return q; };
function put(F, e, skill, added) {
  if (added === 'fire') { // it burns: rt_hits.js, tickStatuses
    if (!e.hp) return; if (!e.burn) e.ember = .55; e.burn = 3; e.burnSkill = skill;
    hit(F, e, POWER.fire, 'fire', skill, { secondary: true, added });
  } else {
    const q = near(F, e); if (!q && !e.hp) return;
    if (q) emit(F, 'arc', q, { from: e, skill, element: 'lightning' });
    hit(F, q || e, q ? POWER.lightning : POWER.alone, 'lightning', skill, { secondary: true, added, from: q ? e : F.player });
  }
}
export function also(F, e, skill, added) {
  if (e.also > F.t) return; e.also = F.t + BEAT; put(F, e, skill, added);
}
export function answer(F, from) {
  const added = F.stats.up?.[23]?.added; if (added && from?.hp && F.enemies.includes(from)) also(F, from, 23, added);
}
