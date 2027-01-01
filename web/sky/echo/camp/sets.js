// WOLKENTUIN: in a training camp you may try every spell you own. The drill master hands them out three at a time: first your own three, then all the others
// that go with the weapon in your hand, each once, never two great ones together. Only for the camp: nothing of it is saved. Pure, so it can be checked.
import { SPELLS, PLACES, classOf, fits, holds, isUltimate, ownsSpell, playKit } from '../rules/spells.js';
import { ITEMS, statsOf } from '../rules/hero.js';
const ORDER = ['basic', 'medium', 'ultimate'], rank = id => ORDER.indexOf(classOf(id));
export function setsOf(h) {
  const held = holds(h, ITEMS), own = playKit(h.skills, h, held), all = Object.keys(SPELLS).map(Number).filter(id => ownsSpell(h, id) && fits(id, held) && !own.includes(id));
  const great = all.filter(isUltimate), rest = all.filter(id => !isUltimate(id)).sort((a, b) => rank(a) - rank(b) || a - b), out = [own];
  const fast = rest.filter(id => classOf(id) === 'basic'), slow = rest.filter(id => classOf(id) !== 'basic');
  while (great.length || fast.length || slow.length) {
    const u = great.shift(), set = []; while (set.length < PLACES - (u ? 1 : 0) && (fast.length || slow.length)) set.push((set.length && slow.length ? slow : fast.length ? fast : slow).shift());
    for (const id of own) if (set.length < PLACES - (u ? 1 : 0) && !isUltimate(id)) set.push(id); // a place is left over: one of your own
    if (u) set.push(u); out.push(set.sort((a, b) => rank(a) - rank(b)));
  }
  return out;
}
export const statsWith = (h, set) => statsOf({ ...h, skills: set.slice() });
