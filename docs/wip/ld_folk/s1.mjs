export default { w: 1300, h: 360, fov: 20, kinds: ['princess', 'knight'], shots: [
  { name: 's_pr1', set: S => S.row('princess', ['idle', 'walk', 'bored', 'call', 'wave', 'laugh', 'touched', 'lean'], 0.95), steps: 26, cam: [0, 1.2, 5.6, 0, 0.9, 0], strip: [2, 14] },
  { name: 's_pr2', set: S => S.row('princess', ['bow', 'sit', 'talk', 'throw', 'scared', 'cheer', 'point', 'clap'], 0.95), steps: 18, cam: [0, 1.2, 5.6, 0, 0.9, 0], strip: [2, 14] },
] };
