// SMALL GAMES in the park: the living part of the park with a game at some of its gates. The ride of that gate stays, as a second small button.
import { createPark } from '../park.js';
import { byId } from '../../places/park.js';
import { withGames } from './live.js';
import { PARK } from './list.js';
import { ROUND, createRound } from './calm.js';

export function createParkGames(X) {
  const P = createPark(X), { save } = X, stamp = id => { if (!save.told('park.passport') || save.told('park.' + id)) return false; save.tell('park.' + id); return true; };
  const spots = PARK.map(({ gate, game, v }) => { const g = byId[gate]; return { id: gate, gate, game, v, x: g.x, z: g.z, n: ROUND.indexOf(gate) + 1, ride: () => P.enter(g) }; }), round = createRound(X, spots), W = withGames(P, X, spots, { stamp }), end = W.dispose;
  W.dispose = () => { round.dispose(); end(); };
  return W;
}
