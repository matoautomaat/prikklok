// THE HERD: the heavy blows of the other ranks of the Horned Kingdom 牛角王国, and how strong each rank is. The Mooguard itself: rt_threats.js. Pure data, the service plays it too.
// A row as in rt_threats.js: move, element, wind-up, strength, length/radius, width/angle, recovery, more.
//   pike      Hornlance: one long thin line. Step aside, and the spear hangs in the air before you
//   maul      Ironyoke: the great hammer straight down, a round wave about it. Walk out of the circle; then it sticks in the ground for very long
//   moonfall  Horncaptain: nearly all round in front of it, far out; right under the pole there is nothing (inner), nor behind it
export const RANKS = {
  pike: ['beam', 'physical', 1.08, 19, 7.4, 1.25, 1.4, { open: .95, lock: .62 }],
  maul: ['slam', 'physical', 1.4, 25, 4, 0, 1.8, { open: 1.45 }],
  moonfall: ['tail', 'physical', 1.25, 20, 5.3, 3.9, 1.6, { open: 1.05, lock: .5, inner: 1.7 }],
};
// for one, two and three together, as with the Mooguard (rt_threats.js OWN): life and power
export const RANK_OWN = { hornlance: { life: [1, 1.5, 1.2], power: [1, 1.2, 1.2] /* quick and sharp: three beat a careless player about four times in ten */ }, ironyoke: { life: [1, 1.8, 1.45], power: [1, 1.25, .8] }, horncaptain: { life: [1, 1.85, 1.5], power: [1, 1.25, .8] } };
