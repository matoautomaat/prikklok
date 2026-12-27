// WOLKENTUIN, the Hundred-Year Night, a part: WHO IS THERE IN THE AWAKE DAY: ghosts who walk about and dance, Elowen to talk to. Owner: the hero session. This is a plain stand-in.
//   create(K) -> { set(k, s), near, update(dt), late(dt)?, dispose(), ready? }
//   set(k, s): in every picture while the land is awake, k 0..1 (it goes down softly in the last ten minutes, or a friend's day begins), s: your own state (s.until 0: it is a friend's day). Elowen stands on PLACES.meadow (K.her()); a film again: K.show('film1' | 'film2' | 'both')
import { PLACES } from './places.js';
export function create(K) {
  let k = 0, own = false; const films = async () => { const n = await K.ask(K.her()?.P, 'ask_films', ['b_film1', 'b_film2', 'b_both']); if (n !== null) await K.show(['film1', 'film2', 'both'][n]); };
  return { stub: true, set(v, s) { k = v; own = !!s.until; }, get near() { return k && own ? K.offer('talk', PLACES.meadow, 2.6, 'person', 'b_talk', 'name', films) : null; }, update() {}, dispose() { k = 0; } };
}
