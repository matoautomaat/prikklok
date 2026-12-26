// What a finger on the glass means in a fight. Only sums, no page. A drag, slow or fast, is only the camera and never a dodge
// (the owner, 25-12): dodging is the round button beside the weapon, and nothing else. A finger that stays where it is points
// at an animal. Times come from the finger itself, so a slow picture changes nothing.
export const TAP = { near: 10, ms: 260 };
export const CLICK = { near: 6, ms: 170 }; // a mouse click in the open: longer or further is no blow
export const AIM = 170; // ms: a thumb that slips over the weapon in less than this has not aimed
export const HALF = .46; // left of this the thumb walks (input.js)

// from down to up: 'tap' or nothing
export const meaning = (dx, dy, ms, left = false) => !left && Math.hypot(dx, dy) <= TAP.near && ms <= TAP.ms ? 'tap' : '';
