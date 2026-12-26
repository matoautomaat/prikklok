// The best of what is in your bag, for the green arrows round you and the one button that puts it all on (you.js). Only a picture of what
// could be: every piece goes on by the same request as before and the service decides.
//   bestOf(h)  -> [{ id, slot, d }]  what is better than what you wear, in the order it goes on; d: how much
// Your kind of weapon stays yours: only a better one of the same kind. A named weapon with a power of its own is never changed for numbers.
import { ITEMS } from './rules/hero.js';
import { canShield } from './rules/spells.js';

const ONE = ['weapon', 'offhand', 'helmet', 'chest', 'cloak', 'gloves', 'boots', 'necklace', 'artifact'], LEAST = 1e-6;
export function bestOf(h, better) { // better(h, a, b): you.js; a and b of one place
  const out = [], bag = [...new Set(h.bag)].filter(id => Object.hasOwn(ITEMS, id)), top = L => L.reduce((a, b) => (!a || better(h, b, a) > LEAST ? b : a), null), kind = ITEMS[h.gear.weapon]?.family;
  const want = (slot, L) => { const now = h.gear[slot], id = top(now ? [now, ...L] : L); if (id && id !== now) out.push({ id, slot, d: now ? better(h, id, now) : 1 }); };
  for (const slot of ONE) {
    if (slot === 'offhand' && !canShield(kind || 'sword')) continue; if (slot === 'weapon' && ITEMS[h.gear.weapon]?.perk) continue;
    want(slot, bag.filter(id => ITEMS[id].slot === slot && (slot !== 'weapon' || ITEMS[id].family === (kind || 'sword'))));
  }
  // two rings: the two best, and the one that stays keeps its finger
  const rings = bag.filter(id => ITEMS[id].slot === 'ring'), on = { ring: h.gear.ring, ring2: h.gear.ring2 }, two = []; for (let n = 0; n < 2; n++) { const id = top([on.ring, on.ring2, ...rings].filter(q => q && !two.includes(q))); if (id) two.push(id); }
  const come = two.filter(id => id !== on.ring && id !== on.ring2), free = ['ring', 'ring2'].filter(k => !two.includes(on[k])); // the better one on the empty finger first
  free.sort((a, b) => !!on[a] - !!on[b]); come.forEach((id, n) => { const slot = free[n]; out.push({ id, slot, d: on[slot] ? better(h, id, on[slot]) : 1 }); });
  return out;
}
