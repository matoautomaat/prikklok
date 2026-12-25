// WOLKENTUIN, the mountain of the giants: who falls off the path is soon back on it. Falling itself stays free (you land where you land); only then,
// for half a minute, the quiet button offers the last place where you rested. No three here, so a test can walk with it.
//   const back = createBack(rests);  back.at(rest) at every resting place;  back.step(dt, { y, ground, air, room }) -> the place you can return to, or null
export const DROP = 7, STAY = 30; // metres you fell and are below that place; seconds the button stays
export function createBack() {
  let safe = null, top = -Infinity, left = 0;
  return {
    at(q) { if (q?.y > 10) { safe = q; left = 0; } },
    step(dt, { y, ground, room }) {
      if (!ground) { top = Math.max(top, y); left = Math.max(0, left - dt); return null; }
      if (safe && !room && top - y > DROP && safe.y - y > DROP) left = STAY;
      top = -Infinity; left = Math.max(0, left - dt); return left > 0 && !room && safe.y - y > DROP ? safe : null;
    },
    stop() { left = 0; top = -Infinity; }, get safe() { return safe; },
  };
}
