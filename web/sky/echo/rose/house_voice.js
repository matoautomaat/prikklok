// WOLKENTUIN, The Hundred-Year Night: the talk balloons, but nobody's words get lost: is the speaker outside your picture, then the words stand below in it.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createTalk } from '../tales/talk.js';
const V = new THREE.Vector3();
export const outside = (x, y, z) => !(z < 1 && Math.abs(x) < 1.02 && y > -1.05);
export function createVoice({ ui, t, w, me }) {
  let who = null; const talk = createTalk({ ui, t, w, me, low: () => { const h = who && (who.at?.('head') ?? who); if (!h) return false; V.set(h.x, h.y, h.z).project(w.camera); return outside(V.x, V.y, V.z); } }), say = talk.say, ask = talk.ask;
  talk.say = (a, ...r) => { who = a; return say(a, ...r); }; talk.ask = (a, ...r) => { who = null; return ask(a, ...r); }; return talk;
}
