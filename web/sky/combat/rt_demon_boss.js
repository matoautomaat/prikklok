// THE HUNDRED WICKS: the bosses. The agreement with the rules stands at the top of rt_horde.js. Played again by the service: see rt_demons.js.
import { think } from './rt_demons.js';

export function bossStep(F, e) { think(F, e); }       // one step of a boss, instead of think and blow
export const worth = e => 1;                            // how many times a blow counts now
export const border = (F, e, amount) => amount;         // how much of a blow may still go off his life
