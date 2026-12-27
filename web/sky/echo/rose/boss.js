// WOLKENTUIN, the Hundred-Year Night, a part: THE UNINVITED. Owner: the battle session. This is a plain stand-in.
//   create(K) -> { start(won), stop(), update(dt), late(dt)?, near?, view?, dispose(), ready? }
//   start(won): you stand on PLACES.arena and stepped closer: her entrance and the fight. won() once when she is beaten; lost or ran away: call nothing, the button comes back
//   The page decides nothing: the service plays the fight again and `threadFell` in rules/rose.js turns the step, when a win over the giant `uninvited` (rules/rose.js: BOSS) comes in. won() only says that the page may look
//   Her figure: ./figure.js, through K.part('figure')
import { wait } from './stub.js';
export function create(K) { const W = wait(K, 'boss', 2); return { stub: true, start(won) { W.go(r => { if (r === 'end') won(); }); }, stop() { W.stop(); }, update() {}, dispose() { W.stop(); } }; }
