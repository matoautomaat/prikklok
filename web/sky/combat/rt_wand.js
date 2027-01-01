// The wand in a fight: a chain of four. Three quick whips of light, each from another side, then the great one: a step forward, five times as hard, and who
// is small enough is thrown up. No picture, no clock: the service plays it again. How it looks: view_wand.js. The blow itself: rt_hero.js, strike().
// a.bolt says which of the four it is; a.combo stays 1, 2, 1, 3, so everything that knows a light cut from a third one knows these too.
import { DT, dist, trace } from './rt_space.js';
import { PERSONS } from '../echo/rules/hero.js';

export const WAND = {
  chain: 4, reach: 8, // metres
  power: [0, 11.1, 11.1, 11.1, 55.5] /* was 11.4 and 57: a little down with every other weapon, rt_chain.js */, fire: .9, // fire burns on by itself, so its blow is that much softer
  // a sword: 14, 16.5, 25 in 1.14 s
  contact: [0, .19, .19, .19, .36], // when it lands: the light needs a tenth of a second to get there
  time: [0, .42, .42, .42, .64], quick: .2, // quick: the great one as the answer to a perfect dodge
  points: [0, 1.3, 1.3, 1.3, 1.9], // what a blow that lands gives your spells: as much in a second as a sword does
  step: .5, room: 1.7, // metres forward with the great one, and never nearer than this
  up: { far: .9, down: .35, high: .5 }, // FLINCH
};
const COMBO = [0, 1, 2, 1, 3];
export const wandOf = F => F.stats.family === 'wand' && !F.hero.rage; // a bear has no wand
export const comboOf = bolt => COMBO[bolt];
// Its light is the element of who holds it. Somebody you made yourself has none: plain starlight. The earth of Bo is his weight.
export const lightOf = stats => { const l = PERSONS[stats?.who]?.of; return !l ? 'light' : l[0] === 'physical' ? 'gravity' : l[0]; };
// While the great one gathers you step into it.
export function lunge(F, a) {
  const p = F.player, e = F.target; if (a.bolt !== 4 || !p.ground || a.t > a.contact) return;
  if (e && dist(p, e) - (e.boss ? .95 : 0) < WAND.room) return;
  Object.assign(p, trace(F, p, a.yaw, WAND.step * DT / a.contact));
}
