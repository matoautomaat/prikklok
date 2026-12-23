// CHEN'S GARDEN in real size: the measured plan of everything around the house: car park, terrace, pond, outdoor bar, lawn. Same metres as resto_plan.js.
// The front of the house stays at x 0; what lies south of the house begins at z 12, the signs at the car park stand as far off as on the real one.
export const GROUND = { // flat pieces: [x0, z0, x1, z1]
  tar: [[-46, -22, 15, -10.875], [0, -10.875, 15, 14.4]], terrace: [-19, 11.875, 0, 23.5], lawn: [-44, 2, -16.25, 23], beds: [[-36, 7.6, -19.9, 11.6], [0, 15.9, 15, 23.4]], road: [15, -24, 17, 25.5],
};
export const HEDGES = [[-46, 23.5, 15, 24.5, 2.2, 'green'], [-45.5, 3, -44.4, 23.5, 3, 'green'], [-34, -23.4, 11, -22.2, 2.6, 'red'], [0.3, 14.9, 4.9, 15.9, 1.5, 'green'], [8.3, 14.9, 11.2, 15.9, 1.5, 'green']]; // [x0, z0, x1, z1, height, leaf]; red: the beech hedge along the north side
// The timber house, open to the west. bar: counter with the light letters, behind = where the barkeeper stands (you walk in at the north end), the wall with the bottles at x = back; lounge: pallet sofas, dark plank walls south and east
export const PAVILION = { bar: [-6, 13.3, 0, 17.7, 3], lounge: [-6.4, 17.7, 0, 22.1, 2.9], counter: [-6, 14.5, -5.4, 17.7, 1.12], behind: [-5.4, 13.4, -3.4, 17.6], back: -2.9, planter: [-6, 21.52, -2.7, 21.96, 1.12], table: [-4.6, 19.7, 1.2, 0.8, 0.44] }; // planter: bamboo behind the sofa, clad with canes; table: middle x, z, length, depth, height
export const POND = { box: [-12.4, 16.7, -7.6, 20.5], y: 0.32, wall: 0.5, rail: 1.08, spout: [-11.6, 17.05], bench: [-13.05, 17.1, -12.55, 19.9, 0.44] }; // koi; natural stone wall with a wide edge, steel rail; y: the water
export const PLAY = { // [x, z, yaw]
  trampoline: { at: [-30.4, 15.9, 0], r: 1.66, y: 0.62 }, swing: { at: [-23.6, 19.7, 1.571], seats: 2, top: 2.25, half: 0.62 }, slide: { at: [-37.6, 9.7, 0.6], h: 1.5, run: 2.7, back: 0.95 }, pingpong: { at: [-38, 18.1, 0.2] }, basket: { at: [-43.4, 14, 1.571], ring: 2.6, out: 0.6 },
}; // trampoline: r and y of the mat. swing: height of the bar, half: the seats hang so far left and right of the middle; it swings along its yaw. slide: at = the edge where you sit down, its yaw looks to where you come down, run = how far. basket: at = the foot of the pole
export const OUT_TABLES = [ // id, x, z, turn, kind (as in resto_plan.js), parasol. Grey terrace tables, black parasols without any words
  ['t1', -16.9, 13.9, 0, 'four', 1], ['t2', -12.4, 14.5, 0, 'four', 1], ['t3', -8.9, 14.1, 0, 'four', 1], ['t4', -16.8, 17.4, 0, 'four', 1], ['t5', -15.4, 20.9, 0, 'four', 1], ['t6', -10, 22.7, 1.571, 'four', 0], ['t7', -18.1, 20.1, 1.571, 'small', 0],
];
export const SOFAS = [[-4.6, 21.05, 3.1416], [-0.72, 19.8, -1.571]];                                                  // pallet sofas 2.4 m wide, white cushions; two toy pandas at the west end of the first
export const LAMPS = [[-13.3, 16.5, 0], [-7.2, 20.9, 1], [-18.6, 12.3, 2], [-18.6, 22.9, 3], [-28.2, 12.3, 0], [-34.5, 22.3, 1], [-42.6, 7.7, 2], [-19.7, 9.1, 3]];                       // garden lamps: black posts with two spots. [x, z, turn in quarters]
export const TREES = [['conifer', 4.3, 19.4, 7.4], ['column', 7.6, 20.9, 4.6], ['round', -27.6, 21.7, 4.2], ['round', -40.8, 21.3, 4.8], ['round', -33.6, 6.4, 3.8], ['palm', -21.6, 9.9, 3], ['palm', -25.4, 9.3, 3.6], ['palm', -29.6, 9, 2.8], ['palm', 1.5, 21.6, 2.8], ['palm', -20.2, 22.1, 2.4], ['big', -11, -25.1, 7.6], ['big', -20.5, -25.2, 8.6], ['poplar', -28.6, -25, 9.6]]; // kind, x, z, height
export const STEPS = [[-19.7, 16.8], [-20.7, 16.6], [-21.7, 16.3], [-22.7, 16.2], [-23.7, 16], [-24.7, 15.9], [-25.7, 16], [-26.7, 15.9]];                      // stepping stones from the terrace to the trampoline
export const SIGNS = { letters: [-0.3, 4.42, 1.6], tower: [9.3, 16.35, 3.1416], machines: [6.6, 15.45, 3.1416], old: [9.8, -22.8, 0], boards: [[9.6, 14.6, 3.1416], [12.3, -21.9, 0]] }; // letters: [x, y, z of their middle], along z, read from the road
export const ELEPHANTS = [[0.75, 0.05, 1.571], [0.75, 2.95, 1.571]], RAMP = [0, 0.5, 2.4, 2.5];
export const CARS = [[4.3, -4.6, -0.94], [4.3, 5.1, -0.94], [12.2, -3.7, 1.45], [2.5, 11.75, 0.05], [-5.5, -19.4, -2.63], [-11.6, -19.4, -2.63]]; // [x, z, yaw]; made-up cars, no marks, no plates; their noses to the house and to the hedges
