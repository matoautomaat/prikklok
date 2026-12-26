// WORN: do you see your helmet? The switch in the settings; profile.js keeps it on this device. Friends hear it with what you wear (mates_say.js).
export { helm } from '../profile.js'; // there, because the first picture needs that one and not this one
import { helm } from '../profile.js';
import { ITEMS } from './rules/hero.js';
// which set a piece belongs to: 0 bamboo, 1 coral, 2 jade, 3 crystal, 4 stardust, 5 dawn, 6 moonlight, 'titan' the sovereign's harness; null: nothing to see
export const styleOf = id => (id === 'titan' ? 'titan' : /^(helmet|chest|gloves|boots|cloak)[0-6]$/.test(id || '') ? +id.at(-1) : null);
// what is seen of somebody, in one word: '' or 'helmet,chest,gloves,boots', and ',cloak' behind it for who has one on. own: it is you, so the switch counts; a friend sends his own (bare)
export const PLACES = ['helmet', 'chest', 'gloves', 'boots'];
const CLOAKS = Object.values(ITEMS).filter(i => i.slot === 'cloak'), cloakOf = (stats, g) => (styleOf(g.cloak) !== null && g.cloak.startsWith('cloak') ? g.cloak : !stats.gear && stats.wingTint ? CLOAKS.find(i => i.tint === stats.wingTint)?.id || '' : ''); // of yourself the rules only say its colour
export function wornOf(stats, own = true) {
  if (!stats || stats.form) return ''; const g = stats.worn || stats.gear || {}, cloak = cloakOf(stats, g); const no = own ? !helm.shown : !!g.bare;
  const l = PLACES.map(k => (styleOf(g[k]) !== null && (g[k].startsWith(k) || k === 'chest' && g[k] === 'titan') && !(k === 'helmet' && no) ? g[k] : '')); return cloak ? `${l.join()},${cloak}` : l.some(Boolean) ? l.join() : '';
}
