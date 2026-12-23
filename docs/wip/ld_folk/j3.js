const all = 'princess,knight,armour,lantern,lady,imp,butler,follower,keeper,visitor,dragon';
const row = (k, moves, step, v = 0, yaw = 0.25) => `S.set([${moves.map((m, i) => `['${k}',${Array.isArray(v) ? v[i % v.length] : v},1,${((i - (moves.length - 1) / 2) * step).toFixed(2)},0,${yaw},'${m}']`).join(',')}])`;
const cam = (h, d, look) => `0,${h},${d},0,${look},0`, W = 1300, H = 400;
module.exports = { query: 'ids=' + all + '&fov=20&ground=%23242a3a&hour=0.93', w: W, h: H, shots: [
  { name: 'm_la', js: row('lantern', ['idle', 'boo', 'hide', 'spin', 'laugh', 'wave', 'scared', 'bow'], 0.95, [0, 1, 2]), steps: 14, cam: cam(1.3, 5.6, 1.1), strip: [3, 8] },
  { name: 'm_ld', js: row('lady', ['idle', 'reach', 'turnaway', 'boo', 'weep', 'wave', 'laugh', 'scared'], 1.05, [0, 1]), steps: 14, cam: cam(1.4, 6.8, 1.25), strip: [2, 8] },
  { name: 'm_im', js: row('imp', ['idle', 'peek', 'boo', 'laugh', 'spin', 'hide', 'wave', 'scared'], 0.85, [0, 1, 2]), steps: 14, cam: cam(1.0, 5, 0.8), strip: [3, 8] },
  { name: 'm_bu', js: row('butler', ['idle', 'bow', 'serve', 'point', 'scared', 'talk', 'laugh', 'wave'], 0.95), steps: 16, cam: cam(1.3, 6, 1.1), strip: [2, 12] },
  { name: 'm_fo', js: row('follower', ['idle', 'walk', 'freeze', 'reach', 'sink', 'wave', 'scared'], 1.1), steps: 30, cam: cam(1.4, 7, 1.2), strip: [2, 14] },
  { name: 'm_dr', js: "S.set([['dragon',0,1,0,0,.6,'sleep']])", steps: 40, cam: '5,3.6,12,0,1.2,-1', strip: [1, 1] },
  { name: 'm_dr2', js: "S.A[0].play('wake',{once:true}); S.A[0].play('roar')", steps: 30, cam: '5,3.6,12,0,1.2,-1', strip: [3, 14] },
  { name: 'm_dr3', js: "S.A[0].play('bow')", steps: 45, cam: '5,3.6,12,0,1.2,-1' },
  { name: 'm_dr4', js: "S.set([['dragon',1,1,0,3.4,0]]); S.A[0].wrap({x:0,z:0,r:2.2,y:0,h:2.6})", steps: 45, cam: '7,4.6,14,0,1.8,0' },
  { name: 'm_dr5', js: "S.set([['dragon',0,1,0,0,0,'fly']]); const a=S.A[0]; let q=0; S.each=(dt)=>{ q+=dt*.7; a.set(Math.sin(q)*4,3+Math.sin(q*2),Math.cos(q)*4,q+Math.PI/2); }", steps: 150, cam: '3,5,19,0,3,0' },
] };
