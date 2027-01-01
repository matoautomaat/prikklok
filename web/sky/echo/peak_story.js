// WOLKENTUIN, the dark mountain: what you SEE of the story form (rules/story_form.js): the level over the guards and Warlord Ashyoke, on the map and under the name
// of a place, is the one they have for you now. A friend beside you can change it a little: then the bar of the fight says what it became.
//   createShown(store) -> { stands(id, full), shown(wilds), band(area), changes(ids), lets(wild): this guard leaves you alone }     asked by main.js and combat/ through parts.resto
import { areaOf } from './rules/wilds.js';
import { inStory, letsPass, standsAt } from './rules/story_form.js';

const HOMES = ['pk_horncamp', 'pk_horngate', 'pk_hornroad', 'pk_hornstreet', 'pk_hornfields', 'pk_horncourt', 'pk_hornparade', 'pk_hornsmiths', 'pk_hornquarters'], KEYS = new Map(HOMES.map(h => [areaOf(h).key, h]));
export function createShown(store) {
  const at = (who, full) => (store ? standsAt(who, full, store.state, store.now()) : full);
  return {
    stands: at,
    shown: l => (l.some(inStory) ? l.map(w => { if (!inStory(w)) return w; const level = at(w.home, w.level); return level === w.level ? w : { ...w, level }; }) : l),
    band(a) { const h = KEYS.get(a?.key); if (!h) return a?.band; const [lo, hi] = a.band.map(n => at(h, n)); return [lo, hi]; },
    lets: w => !!store && letsPass(w, store.state.tales?.snow, store.now()),
    changes: ids => ids.some(id => inStory(id) || HOMES.some(h => inStory(h) && String(id).startsWith(h))),
  };
}
