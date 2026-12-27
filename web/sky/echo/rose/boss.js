// WOLKENTUIN, the Hundred-Year Night, a part: THE UNINVITED. Owner: the battle session. This is a plain stand-in.
//   create(K) -> { start(won, lost), kneel(), body, stop(), update(dt), late(dt)?, near?, view?, dispose(), ready? }
//   start(won, lost): you stand on PLACES.arena and stepped closer: her entrance and the fight. won() once when she is beaten; lost() when you lost or ran away: the button comes back
//   The page decides nothing: the service plays the fight again and `threadFell` in rules/rose.js turns the step, when a win over the giant `uninvited` (rules/rose.js: BOSS) comes in. won() only says that the page may look
//   kneel(): called in every picture while you may bring her the chair: she kneels on PLACES.arena, also when the game was opened again just now. body: her figure (./figure.js) while she is there, for the scene with the chair
//   Her figure: ./figure.js, through K.part('figure')
import { wait } from './stub.js';
export function create(K) { const W = wait(K, 'boss', 2); return { stub: true, start(won, lost) { W.go(r => (r === 'end' ? won : lost)?.()); }, kneel() {}, body: null, stop() { W.stop(); }, update() {}, dispose() { W.stop(); } }; }
