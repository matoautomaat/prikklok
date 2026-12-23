export default { w: 1300, h: 340, fov: 20, kinds: ['princess', 'knight', 'armour', 'keeper', 'visitor'], shots: [
  { name: 't_pr', set: S => S.row('princess', ['sit', 'sit', 'idle', 'sit'], 0.95, [0], 0.7), steps: 26, cam: [0, 1.2, 5.6, 0, 0.9, 0] },
  { name: 't_kn1', set: S => S.row('knight', ['idle', 'walk', 'salute', 'guard', 'stumble', 'wave', 'bow', 'talk'], 0.95, [0, 1, 2, 3]), steps: 10, cam: [0, 1.3, 6.2, 0, 1.0, 0], strip: [2, 12] },
  { name: 't_ar1', set: S => S.row('armour', ['dead', 'wake', 'idle', 'walk', 'guard', 'strike', 'fall', 'scared'], 1.05, [0, 1]), steps: 18, cam: [0, 1.3, 6.9, 0, 1.05, 0], strip: [2, 22] },
  { name: 't_vi1', set: S => S.row('visitor', ['idle', 'walk', 'point', 'cheer', 'eat', 'sit', 'ride', 'bow'], 0.9, [0, 1, 2, 3, 4, 5, 6, 7]), steps: 24, cam: [0, 1.1, 5.7, 0, 0.8, 0] },
  { name: 't_vi2', set: S => S.row('visitor', ['sit', 'laugh', 'call', 'scared', 'talk', 'clap', 'wave', 'sit'], 0.9, [8, 9, 10, 11, 12, 13, 14, 15]), steps: 24, cam: [0, 1.1, 5.7, 0, 0.8, 0] },
  { name: 't_ke1', set: S => S.row('keeper', ['idle', 'walk', 'serve', 'call', 'point', 'clap', 'cheer', 'scared'], 0.9, [0, 1, 2, 3]), steps: 28, cam: [0, 1.1, 5.7, 0, 0.8, 0] },
] };
