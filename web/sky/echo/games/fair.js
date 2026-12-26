// SMALL GAMES at the fair: two jetties at the little pond beside the stalls.
import { createFair } from '../fair.js';
import { JETTIES } from '../../places/fair.js';
import { withGames } from './live.js';
import { FAIR } from './list.js';

export const createFairGames = async X => withGames(await createFair(X), X, FAIR.map(o => { const j = JETTIES[o.id]; return { ...o, x: j[0], z: j[1], y: 0.12, r: 2.6 }; }));
