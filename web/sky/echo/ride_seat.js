// WOLKENTUIN: riding, one good place on every animal that can be yours. Looked at one by one, and only what the shape itself cannot say; how high, how wide and
// where your legs go is measured (ride_fit.js). Which kinds there are says rules/species.js: a kind without a line here fails tests/sky/ride_seat.test.mjs.
//   z: where you sit, in the animal's own measure, + is its nose (y, x: only where there are several floors, or not in the middle)
//   sit: 'astride' · 'side' both legs down its left side, for a broad back · 'cross' cross-legged, 'kneel' on your heels, both on something flat · 'edge' on the edge of a roof
//   big: so many times larger it is while it carries you (it grows when you get on and shrinks when you are off) · hover: it floats, its lowest point so many metres up
//   pose: how it holds itself for you, in the channels of beasts/_move.js · hold: how far in front of you your hands are, metres · lean: so much of the bending forward in a sprint
export const SEATS = {
  tingel: { z: -0.24, sit: 'astride', pose: { np: 12, hp: -8 } },
  geodor: { z: -0.22, sit: 'astride', hold: 0.27 },
  snippo: { z: -0.37, sit: 'astride', lean: 0.45, hold: 0.2, big: 1.12, pose: { np: 9, hp: -6, tail: -24 } },
  mosso: { z: -0.36, x: 0.1, sit: 'side', lean: 0.5 },
  dakko: { z: 0, x: 0.1, sit: 'side', lean: 0.5 },
};
export const seatOf = id => (Object.prototype.hasOwnProperty.call(SEATS, id) ? SEATS[id] : null);
