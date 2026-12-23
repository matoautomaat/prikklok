// WOLKENTUIN, the lands: what lives in the haunted house. Empty for now; its maker takes over this file. In the way of echo/resto.js.
//   const L = createHaunt(X)     X: see need_ in main.js, with X.duel(guard), X.show(async () => ...), X.hop({ x, y, z, yaw }), X.sound
export function createHaunt(X) {
  return { near: null, busy: false, view: null, update(dt, real) {}, stop() {}, hands(input) {}, dispose() {} };
}
