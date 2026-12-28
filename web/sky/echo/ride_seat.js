// WOLKENTUIN: riding, one good place on every animal that can be yours. Looked at one by one, and only what the shape itself cannot say; how high, how wide and
// where your legs go is measured (ride_fit.js). Which kinds there are says rules/species.js: a kind without a line here fails tests/sky/ride_seat.test.mjs.
//   z: where you sit, in the animal's own measure, + is its nose (y, x: only where there are several floors, or not in the middle)
//   sit: 'astride' · 'side' both legs down its left side, for a broad back · 'cross' cross-legged, 'kneel' on your heels, both on something flat · 'edge' on the edge of a roof
//   big: so many times larger it is while it carries you (it grows when you get on and shrinks when you are off) · hover: it floats, its lowest point so many metres up
//   pose: how it holds itself for you, in the channels of beasts/_move.js · run: that much more or less of it at a run
//   tip: so many degrees you sit back or forward, where it slopes · hold: how far in front of you your hands are, metres · down: so much deeper, metres · lean: so much of the bending forward in a sprint · steep: so much of its leaning in a bend is left
//   flat: who kneels on a round back holds the legs that much higher · wide: its toes reach that far past the middle of its foot, metres: on a slope it stands on the highest place under them, and it leans less in a bend
//   neck: so much of what its neck does in a jump · bob: so much of its own rocking is left
//   soft: so deep its feathers give way under your legs, metres, so they hang down instead of out
//   aside: bones that are no back (arms, wings, a cape; the first letters of their names): your legs hang past them
//   bent: loose parts that make room while you sit, [bone, degrees forward, round, to its right] · thin: what stands before your way under the umbrella: its middle (on a bone), how wide, how much of it stays
//   fold: what it does with wide wings near a wall (ride_fold.js): how far they reach open, metres, and the pose or the parts that fold
export const SEATS = {
  // four feet and a back
  tingel: { z: -0.24, sit: 'astride', pose: { np: 12, hp: -8 }, thin: { bone: 'head', at: [0, 1.8, 0.22], r: 0.9, left: 0.25 } },
  geodor: { z: -0.22, sit: 'astride', hold: 0.27 },
  snippo: { z: -0.37, sit: 'astride', aside: ['hl'], lean: 0.45, hold: 0.17, big: 1.12, pose: { pitch: 20, np: 20, hp: -46, tail: -40 }, run: { np: -4, hp: -16 }, bent: [['x_ruff', 34, 0, 0]] }, // low in front, the mane laid forward: people see who rides
  vonkel: { z: -0.02, sit: 'astride', big: 1.4, hold: 0.24, pose: { np: 28, hp: -22 }, run: { tail: -22 } },
  mosso: { z: -0.36, x: 0.12, sit: 'side', lean: 0.5, bent: [['x_tree', 30, 0, 34]] },
  dakko: { z: 0, x: 0.1, sit: 'side', down: -0.015, lean: 0.5 },
  kwaki: { z: -0.02, y: 1.17, sit: 'cross', wide: 0.12, steep: 0.25, bob: 0.45, lean: 0.4, tip: -14 }, // on the lily pad on its head
  lotil: { z: 0.2, y: 0.95, down: 0.035, sit: 'cross', neck: 0.3, lean: 0.4, bent: [['x_lotus', -26, 0, 0]] }, // on its pond, the lotus open behind you
  // on two legs: it bends forward, so its back is a back
  trommo: { z: -0.2, sit: 'kneel', down: -0.04, flat: 0.16, tip: -16, bob: 0.5, hold: 0.36, lean: 0.5, pose: { pitch: 48, np: -26, hp: -20, alp: 44, arp: 44 } },
  bambas: { z: -0.2, sit: 'astride', aside: ['pl', 'pr'], down: 0.01, bob: 0.6, big: 1.4, hold: 0.3, pose: { pitch: 46, np: -12, hp: -28, alp: -20, arp: -20, tail: -20, earo: 46 }, run: { pitch: -14, np: 8 } }, // its ears wide, your face between them
  lumi: { z: -0.12, sit: 'astride', aside: ['x_cape', 'ear'], neck: 0.3, big: 1.45, bob: 0.3, pose: { pitch: 46, np: -26, hp: -20, tail: -14 }, run: { pitch: -10 } },
  theepo: { z: -0.05, down: -0.015, lean: 0.28, soft: 0.055, sit: 'astride', steep: 0.05, neck: 0.3, bob: 0.6, big: 1.3, hold: 0.2, pose: { tail: -46, np: 6 }, run: { tail: -26 }, fold: { wide: 1.35, parts: [['x_fan_l', 0, 30, 60], ['x_fan_r', 0, -30, -60]] } },
  // a house on its back: you sit on the edge of the roof
  porsela: { z: 0.07, x: 0.11, y: 1.25, sit: 'edge', bob: 0.5, lean: 0.3 },
  zegella: { z: 0, y: 1.24, sit: 'edge', neck: 0, lean: 0.3, pose: { np: 9 } },
  // what flies or floats: low over the ground, never higher than a walker can go
  oeli: { z: -0.1, sit: 'astride', aside: ['wl', 'wr'], soft: 0.05, hover: 0.4, big: 1.3, pose: { pitch: 62, hp: -48, wf: -1, tail: -14, hlz: -0.3, hrz: -0.3, hly: 0.25, hry: 0.25 }, fold: { wide: 1.7, pose: { wf: 0.75 } } },
  sleet: { z: -0.18, sit: 'astride', aside: ['wl', 'wr'], steep: 0.2, hover: 0.38, pose: { y: -0.22, pitch: 14, wf: -1, hlz: -0.42, hrz: -0.42, hly: 0.17, hry: 0.17 }, fold: { wide: 1.95, pose: { wf: 0.75 } } },
  vliero: { z: 0.12, sit: 'kneel', down: 0.015, hover: 0.5, big: 1.5, lean: 0.5, pose: { pitch: 24, hp: -20 }, run: { pitch: -24, hp: 20 }, fold: { wide: 1.65, parts: [['wl1', 0, 40, 20], ['wr1', 0, -40, -20], ['wl2', 0, 30, 0], ['wr2', 0, -30, 0]] } }, // standing it holds itself up like a kite: with you it lies flat
  zijdra: { z: -0.02, sit: 'kneel', steep: 0.3, hover: 0.34, big: 1.4, lean: 0.5, pose: { pitch: 14 }, fold: { wide: 1.65, pose: { w: 60 } } },
  inkra: { z: -0.18, sit: 'astride', steep: 0.5, neck: 0, down: 0.04, hover: 0.52, pose: { pitch: 30, np: 48, hp: -24 }, run: { pitch: 4 } },
  lampio: { z: 0.36, sit: 'kneel', steep: 0.4, hover: 0.25, lean: 0.5 }, // its fin stands between your heels
};
export const seatOf = id => (Object.prototype.hasOwnProperty.call(SEATS, id) ? SEATS[id] : null);
