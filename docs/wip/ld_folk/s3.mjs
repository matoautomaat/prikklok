const go = (list, v) => S => { S.set(list.map(([k, w = 0, sp], i) => [k, w, 1, -3.2, -i * 0.0, Math.PI / 2, 'walk'])); };
const line = (k, v, sp) => S => { const a = S.set([[k, v, 1, -3.4, 0, Math.PI / 2, 'walk']])[0]; let x = -3.4; S.each = dt => { x += sp * dt; a.set(x, 0, 0, Math.PI / 2); }; };
// everybody walks to the right, six moments beside each other
const many = (list, sp) => S => { const A = S.set(list.map(([k, v], i) => [k, v, 1, i * 1.1 - 3.6, 0, 0.9, 'walk'])); let q = 0; S.each = dt => { q += dt; A.forEach((a, i) => { const u = i * 1.1 - 4.6 + (q % 100) * sp * Math.sin(0.9); a.set(u, 0, -1 + q * sp * Math.cos(0.9), 0.9); }); }; };
export default { w: 1300, h: 330, fov: 20, kinds: ['princess', 'knight', 'armour', 'visitor', 'lantern', 'lady', 'imp', 'butler', 'follower', 'keeper'], shots: [
  { name: 'u_sit', set: S => S.row('visitor', ['sit', 'sit', 'sit', 'sit', 'sit', 'ride'], 1, [0, 4, 8, 1, 2, 0], 0.5), steps: 26, cam: [0, 1.1, 5.7, 0, 0.8, 0] },
  { name: 'u_w1', set: many([['princess', 0], ['knight', 0], ['armour', 0], ['visitor', 0], ['visitor', 1], ['visitor', 2], ['visitor', 3], ['keeper', 0]], 1.2), steps: 30, cam: [0, 1.2, 7, 0, 0.8, 0], strip: [4, 5] },
  { name: 'u_run', set: many([['visitor', 2], ['visitor', 6], ['visitor', 10], ['visitor', 1], ['visitor', 0], ['knight', 1]], 2.8), steps: 24, cam: [0.4, 1.2, 7, 0.4, 0.8, 0], strip: [3, 4] },
  { name: 'u_la', set: S => S.row('lantern', ['idle', 'boo', 'hide', 'spin', 'laugh', 'wave', 'scared', 'bow'], 0.95, [0, 1, 2]), steps: 14, cam: [0, 1.3, 6.2, 0, 1.0, 0], strip: [2, 8] },
  { name: 'u_ld', set: S => S.row('lady', ['idle', 'reach', 'turnaway', 'boo', 'weep', 'wave', 'laugh', 'scared'], 1.05, [0, 1]), steps: 18, cam: [0, 1.4, 7.4, 0, 1.2, 0], strip: [1, 8] },
  { name: 'u_im', set: S => S.row('imp', ['idle', 'peek', 'boo', 'laugh', 'spin', 'hide', 'wave', 'scared'], 0.85, [0, 1, 2]), steps: 14, cam: [0, 1.0, 5.4, 0, 0.7, 0], strip: [2, 6] },
  { name: 'u_bu', set: S => S.row('butler', ['idle', 'bow', 'serve', 'point', 'scared', 'talk', 'laugh', 'wave'], 0.95), steps: 26, cam: [0, 1.3, 6.4, 0, 1.0, 0] },
  { name: 'u_fo', set: S => S.row('follower', ['idle', 'freeze', 'reach', 'sink', 'wave', 'scared'], 1.1), steps: 40, cam: [0, 1.4, 7.4, 0, 1.15, 0] },
] };
