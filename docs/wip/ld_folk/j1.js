const all = 'princess,knight,armour,lantern,lady,imp,butler,follower,keeper,visitor,dragon';
module.exports = { query: 'ids=' + all + '&heroes=1&step=.9', w: 900, h: 560, shots: [
  { name: 'b1', js: "S.set([['princess',0,1,0,0],['knight',0,1,1.1,0],['armour',0,1,2.3,0]],[[-1.9,0,0],[-1,0,0]])", steps: 50, cam: '0.2,1.25,5.6,0.2,.95,0' },
  { name: 'b2', js: "S.set([['lantern',0,1,-1.9,0],['lady',0,1,-.6,0],['imp',0,1,.45,0],['butler',0,1,1.4,0],['follower',0,1,2.5,0]])", steps: 50, cam: '0.3,1.3,6.2,0.3,1.1,0' },
  { name: 'b3', js: "S.set([['keeper',0,1,-2.2,0],['keeper',1,1,-1.4,0],['visitor',0,1,-.6,0],['visitor',1,1,.2,0],['visitor',2,1,.9,0],['visitor',3,1,1.6,0],['visitor',4,1,2.3,0]])", steps: 50, cam: '0,1.2,5.4,0,.9,0' },
  { name: 'b4', js: "S.set([['dragon',0,1,0,0,0.5]])", steps: 60, cam: '4,3.2,9,0,1.3,-1' },
  { name: 'b5', js: "S.set([['princess',0,1,0,0,.35]])", steps: 40, cam: '0,1.42,1.9,0,1.3,0' },
  { name: 'b6', js: "S.set([['knight',0,1,-.45,0,.3],['armour',0,1,.6,0,-.3]])", steps: 40, cam: '0,1.45,2.9,0,1.15,0' },
] };
