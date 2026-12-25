// The second six: 8 Meteorenregen · 16 Dubbelgangers · 40 Tijgermoed · 41 Bladendans · 25 Heilbron · 42 Zwaluwpijlen.
import { blades } from './view_spell_2_blades.js';
import { body } from './view_spell_2_body.js';
import { meteor } from './view_spell_meteor.js';
const OF = [[8], [40, 25], [16, 41, 42]];
export default { ids: OF.flat(), make(kit) {
  const all = [meteor(kit), body(kit), blades(kit)];
  return { event(ev, F) { all[OF.findIndex(l => l.includes(ev.skill))].event(ev, F); }, step(F, dt) { for (const s of all) s.step(F, dt); }, clear() { for (const s of all) s.clear(); }, dispose() { for (const s of all) s.dispose?.(); } };
} };
