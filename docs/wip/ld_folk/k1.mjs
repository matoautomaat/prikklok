export default { w: 900, h: 560, fov: 20, kinds: ['princess', 'knight', 'armour', 'visitor'], shots: [
 { name: 'k_dr', set: S => { S.F.make && S.set([['dragon', 0, 1, 0, 0, .3, 'idle']]); }, steps: 40, cam: [1.6, 2.4, 8, 0, 2, 0] },
 { name: 'k_pr', set: S => S.set([['princess', 0, 1, -.35, 0, .3], ['princess', 0, 1, .45, 0, 2.2]]), steps: 40, cam: [0, 1.45, 3.2, 0, 1.3, 0] },
 { name: 'k_kn', set: S => S.set([['knight', 0, 1, -.5, 0, .3], ['armour', 0, 1, .55, 0, -.3]]), steps: 40, cam: [0, 1.5, 4.6, 0, 1.2, 0] },
 { name: 'k_vi', set: S => S.set([['visitor', 0, 1, -.95, 0, .3], ['visitor', 1, 1, -.3, 0, .1], ['visitor', 2, 1, .35, 0, 0], ['visitor', 3, 1, 1, 0, -.3]]), steps: 40, cam: [0, 1.25, 5, 0, 1, 0] },
] };
