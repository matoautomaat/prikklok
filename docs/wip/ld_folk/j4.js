const all = 'princess,knight,armour,lantern,lady,imp,butler,follower,keeper,visitor,dragon', C = (c, s) => `S.cam(${c});${s}`;
const c1 = '0,1.5,11.4,0,1.15,0', c2 = '0,1.5,11.4,0,1.15,0', c3 = '0,1.45,9.4,0,1,0';
module.exports = { query: 'ids=' + all + '&heroes=1&fov=20', w: 1300, h: 560, shots: [
  { name: 'c_a', js: C(c1, "S.set([['princess',0,1,-1.75,0,.2],['knight',0,1,-.6,0,.1],['knight',1,1,.7,0,0,'salute'],['armour',0,1,1.9,0,-.1],['armour',1,1,3.2,0,-.2,'guard']],[[-3.8,0,.2],[-2.9,0,.2]])"), steps: 40, cam: c1 },
  { name: 'c_b', js: C(c2, "S.set([['lantern',0,1,-1.7,0,.2],['lady',0,1,-.6,0,.1],['imp',0,1,.45,0],['imp',1,1,1.1,.3,0,'wave'],['butler',0,1,2,0,-.2],['follower',0,1,3.2,0,-.2]],[[-3.8,0,.2],[-2.9,0,.2]])"), steps: 40, cam: c2 },
  { name: 'c_c', js: C(c3, "S.set([['keeper',0,1,-1.5,0,.2,'serve'],['keeper',2,1,-.75,0,.1,'wave'],['visitor',0,1,0,0,.1],['visitor',1,1,.75,0,0,'point'],['visitor',2,1,1.4,0,0,'cheer'],['visitor',3,1,2,0,-.1],['visitor',4,1,2.7,0,-.1,'eat'],['visitor',9,1,3.4,0,-.2,'talk']],[[-3.3,0,.2],[-2.4,0,.2]])"), steps: 40, cam: c3 },
  { name: 'c_d', js: C('4,3.4,15,0,1.4,-1', "S.set([['dragon',0,1,0,0,.4],['princess',0,1,3,1,-.2,'wave']],[[-3.6,1.5,.3],[-2.7,1.5,.3]])"), steps: 60, cam: '4,3.4,15,0,1.4,-1' },
  { name: 'c_e', js: C('2,4,19,0,4,0', "S.set([['princess',0,1,0,-.2,0,'lean',8]],[[1.8,1,0]]); const b=S.F.braid({x:0,y:8.6,z:.35,length:8}); b.down(1); S.b=b;"), steps: 160, cam: '2,4,19,0,4,0' },
  { name: 'c_f', js: "S.b.remove(); S.cam(2.2,1.6,5.5,0,.5,1.2); S.set([['dragon',0,1,0,0,.1,'sleep']])", steps: 70, cam: '2.2,1.6,5.5,.2,.5,1.2' },
] };
