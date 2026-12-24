// What a finger on the glass means in a fight. Only sums, no page: a quick swipe is a dodge, anything slower turns the
// camera, and a finger that stays where it is points at an animal. Times come from the finger itself, so a slow picture
// changes nothing.
export const SWIPE = { far: 28, ms: 170 }; // px and time of a dodge on the right half, also when it begins on the weapon
export const FLICK = { far: 24, ms: 150 }; // the same for the thumb that walks
export const TAP = { near: 10, ms: 260 };
export const CLICK = { near: 6, ms: 170 }; // right mouse button: shorter is a dodge, longer or further turns the camera
export const HALF = .46; // left of this the thumb walks (input.js)

// from down to up: 'dodge', 'tap' or nothing
export function meaning(dx, dy, ms, left = false) {
  const far = Math.hypot(dx, dy), rule = left ? FLICK : SWIPE;
  if (far >= rule.far && ms <= rule.ms) return 'dodge';
  return !left && far <= TAP.near && ms <= TAP.ms ? 'tap' : '';
}
// Up and down matter only right after a dodge and in the air: clearly more up than sideways.
export const upward = (dx, dy) => -dy > Math.abs(dx) * 1.2;
export const downward = (dx, dy) => dy > Math.abs(dx) * 1.2;
