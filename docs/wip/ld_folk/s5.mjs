const D = { w: 1000, h: 420, fov: 24, kinds: ['dragon', 'princess'], shots: [
  { name: 'd_sl', set: S => S.set([['dragon', 0, 1, 0, 0, .6, 'sleep'], ['princess', 0, 1, 2.4, 1.6]]), steps: 60, cam: [5, 3.6, 12, 0, 1.2, -1] },
  { name: 'd_id', set: S => S.A[0].play('idle'), steps: 70, cam: [5, 3.6, 12, 0, 1.2, -1] },
  { name: 'd_ro', set: S => S.A[0].play('roar'), steps: 20, strip: [2, 18], cam: [5, 3.6, 12, 0, 1.2, -1] },
  { name: 'd_bo', set: S => S.A[0].play('bow'), steps: 55, cam: [5, 3.6, 12, 0, 1.2, -1] },
  { name: 'd_wr', set: S => { S.set([['dragon', 1, 1, 0, 3.4, 0], ['princess', 0, 1, 2.4, 3.6]]); S.A[0].wrap({ x: 0, z: 0, r: 2.2, y: 0, h: 2.6 }); }, steps: 60, cam: [7, 4.6, 14, 0, 1.6, 0] },
  { name: 'd_fl', set: S => { S.set([['dragon', 0, 1, 0, 0, 0, 'fly']]); const a = S.A[0]; let q = 0; S.each = dt => { q += dt * .8; a.set(Math.sin(q) * 5, 3 + Math.sin(q * 2), Math.cos(q) * 5, q + Math.PI / 2); }; }, steps: 200, cam: [3, 6, 20, 0, 3, 0], strip: [2, 40] },
  { name: 'd_he', set: S => { S.set([['dragon', 0, 1, 0, 0, .5]]); }, steps: 60, cam: [2.2, 2.6, 5, 0, 2.2, 0] },
] }; export default D;
