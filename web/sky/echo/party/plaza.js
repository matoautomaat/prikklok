// PARTY PLAZA in the park: the square with its gates, the stage and the wheel (models: art/sky/party.py, which holds the same places). It comes when you are near.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { ORDER, PARTY } from './list.js';
export const AT = [0, 26], STAGE = [6.5, 19], HUB = [6.5, 4.1, 13];
// inside a party the stage is the middle of the picture: where the square and the wheel stand, seen from there (never write these numbers a second time)
export const HALL = { square: [AT[0] - STAGE[0], 0, AT[1] - STAGE[1]], hub: [HUB[0] - STAGE[0], HUB[1], HUB[2] - STAGE[1]] };
const GATE = [[-13.4, 49.5, 0.73], [-13.2, 40.4, 0.721], [-15.2, 33.4, 0.894], [-27.2, 22.2, 1.292], [-21.2, 11.6, 0.577], [-12.8, 12.2, 0.496], [15.8, 12.0, -0.592], [23.6, 9.8, -0.607], [25.0, 22.8, -1.29], [15.2, 34.3, -0.937], [13.2, 40.4, -0.721], [13.4, 49.5, -0.73], [-13.6, 55.2, 1.936], [29.6, 37, -1.927], [13.6, 55.2, -1.936]]; // the same as in docs/party/places.json
export const gates = ORDER.map((id, i) => ({ id, x: GATE[i][0], z: GATE[i][1], yaw: GATE[i][2] }));
export const spots = [{ id: 'party', game: 'party', x: STAGE[0], z: STAGE[1], y: 0, r: 6.6, high: 3.4 }, ...gates.filter(g => PARTY[g.id].on).map(g => ({ id: 'pt_' + g.id, game: g.id, x: g.x, z: g.z, r: 3.4, high: 4.6 }))];
export function createPlaza(X) {
  const { w, me, C } = X, G = new THREE.Group(), solid = []; let state = 0, turn = null, gone = false, tick = 0, t = 0; G.position.set(AT[0], 0, AT[1]); G.visible = false; w.scene.add(G);
  for (const g of gates) for (const s of [-1, 1]) { const x = g.x + Math.cos(g.yaw) * 1.38 * s, z = g.z - Math.sin(g.yaw) * 1.38 * s; solid.push(C.more?.({ kind: 'box', name: 'gate', x, z, hx: 0.34, hz: 0.34, yaw: g.yaw, turns: true, y: 2.6, h: 2.6, look: 'none' })); }
  for (const [r, y] of [[6.4, 0.18], [5.95, 0.36]]) solid.push(C.more?.({ kind: 'cyl', name: 'stage', look: 'none', x: STAGE[0], z: STAGE[1], r, y, h: y })); // two low steps up
  const low = () => w.look.tier === 'low' || w.look.tier?.name === 'low';
  async function load() { state = 1; try { await w.pieces.add('party_plaza', {}, false); if (gone) return; const still = w.pieces.make(low() ? 'pt_plaza_lo' : 'pt_plaza'); turn = w.pieces.make('pt_wheel'); turn.position.set(HUB[0] - AT[0], HUB[1], HUB[2] - AT[1]); G.add(still, turn); state = 2; } catch (e) { console.warn('sky: no plaza', e); state = 0; tick = 9; } }
  return { group: G, update(dt) { t += dt; if (turn && G.visible) turn.rotation.z = -t * 0.12; if ((tick -= dt) > 0) return; tick = 0.4; const d = Math.hypot(me.x - AT[0], me.z - AT[1]); if (!state && d < 110) load(); G.visible = state === 2 && d < 120; }, dispose() { gone = true; G.removeFromParent(); for (const s of solid) s?.away?.(); } };
}
