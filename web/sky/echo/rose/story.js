// WOLKENTUIN, The Hundred-Year Night in the haunted house: steps 3 and 6 (house.js) and the people of the awake day (day.js). One call: parts.resto.story({ step, ... }), and story(null) ends it.
import { createRoseHouse } from './house.js';
import { createRoseDay } from './day.js';
export function createRoseStory(X, o) {
  const H = createRoseHouse(X, o), D = createRoseDay(X, o), now = () => (D.on ? D : H);
  return { house: H, day: D, get on() { return H.on || D.on; }, get state() { return now().state; }, get holds() { return H.holds; }, update(dt) { if (!D.on) H.update(dt); if (!H.on) D.update(dt); }, dispose() { H.dispose(); D.dispose(); } };
}
