// THE GIANT THAT WAKES FOR A FRIEND, as you see it. He watches its entrance (combat/entrance.js); in your land the same giant sleeps, and it rises with his, from the second he is at.
// Only the body and its voice: your camera, your hands and your own fight stay yours. Does no fight follow, then the land lays it down again.
//   risen(F, doing, lair, at, me, audio)     every picture, for every friend     doing: what he says he does ({ what: 'rise.nian', anim: 'wake', since, for })
import { ALL, rising } from '../combat/entrance.js';
import { voiced } from '../combat/entrance_words.js';

export const RISE = 'rise.', SEEN = 45, HEARD = 60; // metres he can be from it, else it is not true; metres you hear it
export function risen(F, doing, lair, at, me, audio) {
  const what = doing?.what || '', id = what.startsWith(RISE) ? what.slice(RISE.length) : '';
  if (!id || !Object.hasOwn(ALL, id)) { F.rises = null; return false; }
  const kind = ['quick', 'honor'].includes(doing.anim) ? doing.anim : 'wake', R = F.rises?.since === doing.since && F.rises.id === id ? F.rises : (F.rises = { id, since: doing.since, up: false, cried: false });
  const B = lair?.body?.(id), p = B?.root?.position; if (!B?.body || !B.root.visible || Math.hypot(p.x - at.x, p.z - at.z) > SEEN) return false;
  const t = Math.max(0, doing.for || 0) / 1000; if (!R.up) { if (B.what !== 'repose') return false; R.up = rising(B, id, kind, t); if (!R.up) return false; }
  if (!R.cried && t >= ALL[id].roar && kind === 'wake') { R.cried = true; const d = Math.hypot(p.x - me.x, p.z - me.z); if (t < ALL[id].roar + 1 && d < HEARD) voiced(audio?.tap, ALL[id].voice, .7 * (1 - d / HEARD)); }
  return true;
}
