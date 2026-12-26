// WORN: do you see your helmet? The switch in the settings; profile.js keeps it on this device. Friends hear it with what you wear (mates_say.js).
export { helm } from '../profile.js'; // there, because the first picture needs that one and not this one
import { helm } from '../profile.js';
// which set a piece belongs to: 0 bamboo, 1 coral, 2 jade, 3 crystal, 4 stardust, 5 dawn, 6 moonlight, 'titan' the sovereign's harness; null: nothing to see
export const styleOf = id => (id === 'titan' ? 'titan' : /^(helmet|chest|gloves|boots)[0-6]$/.test(id || '') ? +id.at(-1) : null);
// what is seen of somebody, in one word: '' or 'helmet,chest,gloves,boots'. own: it is you, so the switch counts; a friend sends his own (bare)
export const PLACES = ['helmet', 'chest', 'gloves', 'boots'];
export function wornOf(stats, own = true) {
  const g = stats?.worn || stats?.gear; if (!g || stats.form) return ''; const no = own ? !helm.shown : !!g.bare;
  const l = PLACES.map(k => (styleOf(g[k]) !== null && (g[k].startsWith(k) || k === 'chest' && g[k] === 'titan') && !(k === 'helmet' && no) ? g[k] : '')); return l.some(Boolean) ? l.join() : '';
}
