// SMALL GAMES at the fair: two jetties at the little pond beside the stalls, and four mats on the grass by the way in.
import { createFair } from '../fair.js';
import { JETTIES, MATS } from '../../places/fair.js';
import { withGames } from './live.js';
import { FAIR } from './list.js';

export const createFairGames = async X => withGames(await createFair(X), X, FAIR.map(o => { const j = JETTIES[o.id] || MATS[o.id]; return { ...o, x: j[0], z: j[1], y: JETTIES[o.id] ? 0.12 : 0, r: 2.6 }; }));
