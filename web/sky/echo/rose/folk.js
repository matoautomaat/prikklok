// WOLKENTUIN, the Hundred-Year Night, a part: WHO IS THERE IN THE AWAKE DAY: the ghosts dance on the lawn (folk_scene.js), the old lady sits beside them in her own chair, Elowen to talk to
//   create(K) -> { set(k, s), near, update(dt), dispose() }     set(k, s): in every picture while the land is awake, k 0..1; s: your own state (s.until 0: it is a friend's day)
import { STEP } from '../rules/rose.js';
import { PLACES } from './places.js';
import { LAWN } from './house_plan.js';
import { hang } from './house_part.js';
export function create(K) {
  let k = 0, own = false, hello = false; const H = hang(K, 'day', { waltz(on) { const s = K.part('sound'); if (!s || s.stub) return false; s.waltz(on, { at: [LAWN.x, 1, LAWN.z] }); return true; } });
  const films = async () => { if (!hello) { hello = true; await K.say(K.her()?.P, 'hello'); } const n = await K.ask(K.her()?.P, 'ask_films', ['b_film1', 'b_film2', 'b_both']); if (n !== null) await K.show(['film1', 'film2', 'both'][n]); };
  return { get story() { return H.story; }, set(v, s) { k = v; own = !!s.until; H.set(k > .5 && (own || s.s === STEP.sleep || s.s === STEP.carry)); /* in the middle of your own story the house is yours */ }, get near() { return k && own ? K.offer('talk', PLACES.meadow, 2.6, 'person', 'b_talk', 'name', films) : null; }, update() { H.update(); }, dispose() { k = 0; H.dispose(); } };
}
