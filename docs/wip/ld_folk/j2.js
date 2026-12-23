const all = 'princess,knight,armour,lantern,lady,imp,butler,follower,keeper,visitor,dragon';
const row = (k, moves, step, v = 0, yaw = 0.25) => `S.set([${moves.map((m, i) => `['${k}',${Array.isArray(v) ? v[i % v.length] : v},1,${((i - (moves.length - 1) / 2) * step).toFixed(2)},0,${yaw},'${m}']`).join(',')}])`;
const cam = (h, d, look) => `0,${h},${d},0,${look},0`, W = 1300, H = 380;
module.exports = { query: 'ids=' + all + '&fov=20', w: W, h: H, shots: [
  { name: 'm_pr1', js: row('princess', ['idle', 'walk', 'bored', 'call', 'wave', 'laugh', 'touched', 'lean'], 0.95), steps: 26, cam: cam(1.2, 5.6, 0.9), strip: [3, 14] },
  { name: 'm_pr2', js: row('princess', ['bow', 'sit', 'talk', 'throw', 'scared', 'cheer', 'point', 'clap'], 0.95), steps: 14, cam: cam(1.2, 5.6, 0.9), strip: [3, 14] },
  { name: 'm_kn1', js: row('knight', ['idle', 'walk', 'salute', 'guard', 'stumble', 'wave', 'bow', 'talk'], 1.0, [0, 1, 2, 3]), steps: 10, cam: cam(1.3, 5.9, 1.0), strip: [3, 12] },
  { name: 'm_ar1', js: row('armour', ['dead', 'wake', 'idle', 'walk', 'guard', 'strike', 'fall', 'scared'], 1.1, [0, 1]), steps: 12, cam: cam(1.3, 6.4, 1.1), strip: [3, 14] },
  { name: 'm_vi1', js: row('visitor', ['idle', 'walk', 'point', 'cheer', 'eat', 'sit', 'ride', 'bow'], 0.9, [0, 1, 2, 3, 4, 5, 6, 7]), steps: 20, cam: cam(1.1, 5.2, 0.85), strip: [3, 9] },
  { name: 'm_ke1', js: row('keeper', ['idle', 'walk', 'serve', 'call', 'point', 'clap', 'cheer', 'scared'], 0.9, [0, 1, 2, 3]), steps: 20, cam: cam(1.1, 5.2, 0.85), strip: [2, 9] },
] };
