// CHEN'S GARDEN in real size: the measured plan of everything around the house: car park, terrace, pond, outdoor bar, lawn. Same metres as resto_plan.js.
export const GROUND = { // flat pieces: [x0, z0, x1, z1]
  tar: [[-46, -22, 15, -8.7], [0, -8.7, 15, 10]], terrace: [-19, 9.5, 0, 21], lawn: [-44, 3, -19, 20.5], beds: [[-30, 1.6, -13, 9.5], [0, 10.5, 15, 20.5]], road: [15, -24, 17, 23],
};
export const HEDGES = [[-46, 21, 15, 22, 2.2, 'green'], [-45.5, 3, -44.4, 21, 3, 'green'], [-6, -23.4, 11, -22.2, 2.6, 'red'], [1.5, 10.2, 3.8, 11.2, 1.5, 'green'], [7, 10.2, 14, 11.2, 1.5, 'green']]; // [x0, z0, x1, z1, height, leaf]; red: the beech hedge along the north side
// The timber house, open to the west. bar: counter with the light letters, behind = where the barkeeper stands (you walk in at the north end), the wall with the bottles at x = back; lounge: pallet sofas, dark plank walls south and east
export const PAVILION = { bar: [-6, 10.8, 0, 15.2, 3], lounge: [-6.4, 15.2, 0, 19.6, 2.9], counter: [-6, 12, -5.4, 15.2, 1.12], behind: [-5.4, 10.9, -3.4, 15.1], back: -2.9, planter: [-6, 19.02, -2.7, 19.46, 1.12], table: [-4.6, 17.2, 1.2, 0.8, 0.44] }; // planter: bamboo behind the sofa, clad with canes; table: middle x, z, length, depth, height
export const POND = { box: [-12.4, 14.2, -7.6, 18], y: 0.32, wall: 0.5, rail: 1.08, spout: [-11.6, 14.55], bench: [-13.05, 14.6, -12.55, 17.4, 0.44] }; // koi; natural stone wall with a wide edge, steel rail; y: the water
export const PLAY = { // [x, z, yaw]
  trampoline: { at: [-30.4, 13.4, 0], r: 1.66, y: 0.62 }, swing: { at: [-23.6, 17.2, 1.571], seats: 2, top: 2.25, half: 0.62 }, slide: { at: [-37.6, 7.2, 0.6], h: 1.5, run: 2.7, back: 0.95 }, pingpong: { at: [-38, 15.6, 0.2] }, basket: { at: [-43.4, 11.5, 1.571], ring: 2.6, out: 0.6 },
}; // trampoline: r and y of the mat. swing: height of the bar, half: the seats hang so far left and right of the middle; it swings along its yaw. slide: at = the edge where you sit down, its yaw looks to where you come down, run = how far. basket: at = the foot of the pole
export const OUT_TABLES = [ // id, x, z, turn, kind (as in resto_plan.js), parasol. Grey terrace tables, black parasols without any words
  ['t1', -16.6, 11.4, 0, 'four', 1], ['t2', -13.2, 12, 0, 'four', 1], ['t3', -9.6, 11.6, 0, 'four', 1], ['t4', -16.8, 14.9, 0, 'four', 1], ['t5', -15.4, 18.4, 0, 'four', 1], ['t6', -10, 20.2, 1.571, 'four', 0], ['t7', -18.1, 17.6, 1.571, 'small', 0],
];
export const SOFAS = [[-4.6, 18.55, 3.1416], [-0.72, 17.3, -1.571]];                                                  // pallet sofas 2.4 m wide, white cushions; two toy pandas at the west end of the first
export const LAMPS = [[-13.3, 14, 0], [-7.2, 18.4, 1], [-18.6, 10, 2], [-18.6, 20.4, 3], [-28.2, 9.8, 0], [-34.5, 19.8, 1], [-42.6, 5.2, 2]];                       // garden lamps: black posts with two spots. [x, z, turn in quarters]
export const TREES = [['conifer', 3.4, 14.6, 8.2], ['column', 7.7, 13.6, 5], ['round', -27.6, 19.2, 4.2], ['round', -40.8, 18.8, 4.8], ['round', -33.4, 4.6, 3.8], ['palm', -20.4, 10.6, 3], ['palm', -23.4, 7.6, 3.6], ['palm', -16.2, 7, 2.6], ['palm', 1.6, 18.2, 2.8], ['palm', -20.2, 19.6, 2.4]]; // kind, x, z, height
export const STEPS = [[-19.7, 14.3], [-20.7, 14.1], [-21.7, 13.8], [-22.7, 13.7], [-23.7, 13.5], [-24.7, 13.4], [-25.7, 13.5], [-26.7, 13.4]];                      // stepping stones from the terrace to the trampoline
export const SIGNS = { letters: [-0.3, 3.62, 1.3], tower: [8.8, 11.9, 3.1416], machines: [5.4, 11.4, 3.1416], old: [11, -19.4, 0], boards: [[10.9, 10.0, 3.1416], [13, -20.6, 0]] }; // letters: [x, y, z of their middle], along z, read from the road
export const ELEPHANTS = [[0.75, 0.0, 1.571], [0.75, 2.5, 1.571]], RAMP = [0, 0.4, 2.4, 2.0];
export const CARS = [[4.2, -5.6, 2.2], [4.4, 5.9, 2.0], [11.6, -3.2, 1.45], [-18, -19.6, 0.5], [-24.6, -19.8, 0.5]]; // [x, z, yaw]; made-up cars, no marks, no plates
