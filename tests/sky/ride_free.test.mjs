// The button "Ride" is there only where you may ride: not in a park game, at a table or inside the restaurant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL('../../web/sky/echo/' + f, import.meta.url), 'utf8');
globalThis.document = { createElement: () => ({ style: {}, classList: { toggle() {}, add() {}, remove() {} }, append() {}, remove() {} }), head: { append() {} } };
const { createRide } = await import('../../web/sky/echo/ride.js');

test('ride.free follows what the game allows, every moment anew', () => {
  let may = true; const cr = { id: 'c1', species: 'geodor', stage: 9 };
  const ride = createRide({ store: { state: { creatures: [cr], team: { walk: ['c1'] } } }, p: { x: 0, y: 0, z: 0, yaw: 0, climb: 0 }, X: {}, C: null, free: () => may });
  assert.equal(ride.free, true); assert.ok(ride.can); may = false; assert.equal(ride.free, false); assert.ok(ride.can, 'your animal still could');
});
test('the button is drawn with it and drawn again when it changes', () => {
  const s = read('pals.js'); assert.match(s, /may = !!ride\(\)\?\.free/); assert.match(s, /JSON\.stringify\(\[now\?\.id, up, may,/); assert.match(s, /rideOf\(now\) && may \?/); assert.match(s, /setInterval\(draw, 400\)/);
});
