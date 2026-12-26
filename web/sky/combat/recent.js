// The last finds, for the short list in your bag. Only a memory of what the service has said, on this phone alone; what you own is in the hero's bag.
import { ITEMS } from '../echo/rules/hero.js';
export const KEEP = 6;
const KEY = who => 'sky.finds.' + (who || 'me'), mem = {};
const good = q => q && Object.hasOwn(ITEMS, q.id) ? { id: q.id, dust: Math.max(0, q.dust | 0), hunt: typeof q.hunt === 'string' ? q.hunt.slice(0, 80) : '' } : null;
export function recentFinds(who, store = globalThis.localStorage) {
  let l = mem[who]; try { l = JSON.parse(store.getItem(KEY(who))) ?? l; } catch { /* private window: as long as the page */ }
  return (Array.isArray(l) ? l : []).map(good).filter(Boolean).slice(0, KEEP);
}
// r: reward_words.js readReward(). The same win twice (a retry) is written once.
export function keepFinds(who, r, store = globalThis.localStorage) {
  const was = recentFinds(who, store), hunt = r?.hunt || ''; if (!r?.gained?.length || hunt && was.some(q => q.hunt === hunt)) return was;
  const l = [...r.gained.map(q => good({ ...q, hunt })).filter(Boolean), ...was].slice(0, KEEP);
  mem[who] = l; try { store.setItem(KEY(who), JSON.stringify(l)); } catch { /* full or private */ }
  return l;
}
