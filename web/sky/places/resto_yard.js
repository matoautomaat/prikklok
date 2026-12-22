// CHEN'S GARDEN in real size: the measured plan of everything around the house: car park, terrace, pond, outdoor bar, lawn. Same metres as resto_plan.js.
export const GROUND = { // flat pieces: [x0, z0, x1, z1]
  tar: [[-46, -22, 15, -8.7], [0, -8.7, 15, 10]], terrace: [-19, 9.5, 0, 20.5], lawn: [-44, 3, -19, 20.5], beds: [[-30, 1.6, -13, 9.5], [0, 10.5, 15, 20.5]], road: [15, -24, 17, 23],
};
export const HEDGES = [[-46, 21, 15, 22, 2.2, 'green'], [-45.5, 3, -44.4, 21, 3, 'green'], [-6, -23.4, 11, -22.2, 2.6, 'red'], [1.5, 10.2, 14, 11.2, 1.5, 'green']]; // [x0, z0, x1, z1, height, leaf]; red: the beech hedge along the north side
export const PAVILION = { bar: [-6, 10.8, 0, 15.2, 3], lounge: [-6.4, 15.2, 0, 19.6, 2.9], counter: [-6, 11.6, -5.4, 14.6, 1.12] }; // timber bar, open to the west, the light letters under the counter; beside it the covered lounge with the pallet sofas
export const POND = { box: [-12.4, 14.6, -7.6, 18.6], y: 0.18, wall: 0.5, rail: 1.05 };                        // koi; natural stone wall, steel rail with two bars
export const PLAY = { // [x, z, yaw]
  trampoline: { at: [-31, 11.4, 0], r: 1.66, y: 0.62 }, swing: { at: [-23.6, 17.4, 1.571], seats: 2 }, slide: { at: [-37.6, 7.2, 0.6], h: 1.5 }, pingpong: { at: [-38, 15.6, 0.2] }, basket: { at: [-43.2, 11.5, 1.571] },
};
export const OUT_TABLES = [ // id, x, z, turn, kind (as in resto_plan.js), parasol. Grey terrace tables, black parasols without any words
  ['t1', -16.6, 11.4, 0, 'four', 1], ['t2', -13.2, 12, 0, 'four', 1], ['t3', -9.6, 11.6, 0, 'four', 1], ['t4', -16.8, 14.8, 0, 'four', 1], ['t5', -15.4, 18.4, 0, 'four', 1], ['t6', -10, 19.8, 0, 'four', 0], ['t7', -17.6, 19.4, 1.571, 'small', 0],
];
export const SOFAS = [[-3.2, 18.8, 3.1416], [-0.9, 17.2, -1.571]];                                                    // pallet sofas, white cushions; two toy pandas on the first
export const SIGNS = { letters: [0.1, 3.5, 4.4], tower: [8.8, 11.9, -1.571], machines: [5.4, 11.4, 3.1416], old: [11, -19.4, 0], boards: [[10.9, 10.0, 3.1416], [13, -20.6, 0]] }; // letters: [x, y, z of their middle], along z, read from the road
export const ELEPHANTS = [[0.75, 0.0, 1.571], [0.75, 2.5, 1.571]], RAMP = [0, 0.4, 2.4, 2.0];
export const CARS = [[4.2, -5.6, 2.2], [4.4, 5.9, 2.0], [11.6, -3.2, 1.45], [-18, -19.6, 0.5], [-24.6, -19.8, 0.5]]; // [x, z, yaw]; made-up cars, no marks, no plates
