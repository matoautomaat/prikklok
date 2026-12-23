export default { w: 1200, h: 520, fov: 20, kinds: ['princess', 'visitor'], shots: [
  { name: 'v_sit', set: S => S.set([['visitor', 0, 1, -1.2, 0, 0.5, 'sit'], ['visitor', 4, 1, -.3, 0, 1.3, 'sit'], ['visitor', 8, 1, .6, 0, 0.5, 'ride'], ['princess', 0, 1, 1.6, 0, 0.6, 'sit']]), steps: 60, cam: [0, 1.1, 4.6, 0, 0.7, 0], after: S => { for (const a of S.A) console.log(a.kindKey, a.move, a.c[0].toFixed(2), [...a.hang.p.slice(0, 8)].map(v => v.toFixed(2)).join(' ')); } },
] };
