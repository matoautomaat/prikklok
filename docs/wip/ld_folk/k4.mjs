export default { w: 800, h: 500, fov: 20, kinds: ['dragon'], shots: [
 { name: 'e_sl', set: S => S.set([['dragon', 0, 1, 0, 0, 0, 'sleep']]), steps: 80, cam: [1.4, 1.5, 6.5, 0.2, .4, 1.6], after: S => { const a = S.A[0].at('head'); console.log(JSON.stringify(a)); } } ] };
