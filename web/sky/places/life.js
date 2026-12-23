// ECHO ISLES: where the small life is, and the small secrets (echo/alive.js brings them to life). Plain data, so the rules can read it too.
// YARD: metres of the restaurant's site (resto_plan.js), WORLD: metres of the world. [x, z, ...]; the height is that of the ground there, unless said.
// The heron's fourth number is how high it stands above the ground of the site (in the pond, up to its knees).
export const YARD = {
  birds: [[-14.6, 19.2, 7, 2.2], [9, 4.6, 5, 2], [-38.6, 14.3, 5, 2.4]],                        // how many sparrows, how wide they walk
  bloom: [[-20.5, 8.6, 0.5], [-24, 8.8, 0.5], [-28, 8.7, 0.5], [-21, 13.6, 0.12], [-35, 12.4, 0.12], [-27, 18.3, 0.12], [3, 15.1, 0.7], [9, 15.5, 0.7]], // where butterflies sit, and how high above the ground
  water: [[-10, 19.1, 0.75], [-8.2, 17.9, 0.95], [-11.8, 20.5, 0.95]],                       // where dragonflies hang
  hares: [[-34, 12.6, 8]], heron: [[-11.5, 20.2, 1.2, 0.02]], tortoise: [[-25.4, 13.6, 1.9]],
  boats: { box: [-11.9, 17.2, -8.1, 20.0], y: 0.18, n: 3 },
  drums: [-34.4, -33.2, -32, -30.8, -29.6].map(x => [x, 21.4]), scope: [-41.4, -4.4, 0.35], kite: [-33.4, 14.1],
  cat: [0.98, 0.51, 7.4, 2.07],                                                             // [x, y, z, yaw]: on its stump in the sun, before the glass front
  spoons: [[1.7, 0.55, -8.6], [-3.4, 1.35, 13.7], [-13.1, 0.75, 16.4], [-39.4, 0.5, 5.3], [-12.2, 1.2, 11.55]], // [x, y, z]
  lamps: [[-26.9, 16.7], [-24.6, 15], [-21.3, 15], [-21.3, 17.2], [-13.4, 15.8], [-7.3, 15.9], [-7.3, 22.3]],
  gates: [[-20.4, 16.3, 1.571]], heaps: [[-3.4, -21.3], [5.6, -21.4]],
};
export const WORLD = {
  birds: [[4.4, 8.4, 6, 2.2], [-5.6, -25, 5, 2.4], [13.4, 29.6, 6, 2.4], [32.6, 3.4, 5, 2], [-27, 5, 5, 2], [4.2, -57.4, 5, 2], [58.6, -17.6, 5, 2], [55.6, 30.6, 5, 2.2], [-64, 15.6, 5, 2], [38, -48, 4, 1.8]],
  hares: [[9, 35, 9], [-29, 21, 8], [35, 12, 6], [57, 25, 7], [-65, 32, 8], [-10, -27.4, 7]],
  heron: [[-73.4, 23.4, 4.2], [-25.2, -3.4, 0.6], [-6.4, 4.4, 3.4], [93.6, -97.4, 2], [61.4, 13, 0.9]],
  tortoise: [[-5.4, -1.4, 2.4]],
  gates: [[0.6, -20.6, 0], [-45.6, 13.2, 1.571]],                                          // the way north, the way into the wood
  heaps: [[54.4, 19.8], [81, 30], [58.2, 41.8], [13, 39.4], [89.4, 50]], den: 2,           // den: somebody sleeps in this heap
};
export const SECRETS = ['spoons', 'cat', 'drums', 'scope', 'kite', 'lamps', 'tortoise', 'heron', 'boat', 'chimes', 'leaves'];
// what you can bump into or stand on, metres of the site; y = the top
export const SOLIDS = [...YARD.drums.map(([x, z]) => ({ kind: 'cyl', x, y: 0.24, z, r: 0.43, h: 0.3, hx: 0.43, hz: 0.43, yaw: 0 })), { kind: 'cyl', x: YARD.cat[0], y: 0.45, z: YARD.cat[2], r: 0.36, h: 0.5, hx: 0.36, hz: 0.36, yaw: 0 }, { kind: 'cyl', x: YARD.scope[0], y: 1.15, z: YARD.scope[1], r: 0.24, h: 1.2, hx: 0.24, hz: 0.24, yaw: 0 }];
