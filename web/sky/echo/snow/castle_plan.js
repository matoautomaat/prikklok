// WOLKENTUIN, the palace of ice: what you stand on and what stops you. Local metres (x - H.x, z - H.z), y absolute; y = the top, h = how thick.
// Walked with the real sim.js: ground, hall, gallery, terrace, sky terrace, back down, and the slide. The shapes in castle.js follow these numbers, not the other way round.
const {sin,cos,abs,PI}=Math, D=PI/180;
export function solids(){const L=[],box=(n,x,y,z,hx,hz,h,o={})=>L.push({kind:'box',name:n,x,y,z,hx,hz,h,...o}),cyl=(n,x,y,z,r,h,o={})=>L.push({kind:'cyl',name:n,x,y,z,r,h,...o});
 const ramp=(n,x,z,hx,hz,y0,y1,ux,uz,o={})=>L.push({kind:'ramp',name:n,x,z,y:Math.max(y0,y1),y0,y1,hx,hz,ux,uz,lhx:ux?hz:hx,lhz:ux?hx:hz,h:1,...o});
 cyl('shelf',0,0,-2,17.6,4); // its foot in the sea, and the bridge of feathers to the shore (castle_sea.js)
 box('feathers',0,.2,17.9,2.8,2.6,.7);
 ramp('stair',0,11.5,5,3.5,0,4.2,0,-1); for(const s of[-1,1])ramp('stairrail',s*5.3,11.5,.3,3.5,.9,5.1,0,-1,{h:1.9});
 box('plinth',0,4.2,-2.5,13,10.5,4.2);
 cyl('plinthback',0,4.2,-12.5,4.4,4.2);
 for(const s of[-1,1]){box('front',s*5.95,13.5,6,3.85,.4,9.3);
  box('side',s*10,13.5,-1.5,.4,7.9,9.3);
  box('back',s*6.6,13.5,-9.6,3.0,.3,9.3);
  for(const z of[3.9,.3,-3.3,-6.9])cyl('col',s*5.6,13.5,z,.45,9.3);
  box('gallery',s*8.4,9.4,-1.6,1.2,7.7,.4);
  box('galrail',s*7.3,10.4,-.4,.1,6.5,1);
  cyl('que',s*13.5,22,6,1.8,22);
  cyl('rear',s*12,30,-10,1.8,30);
  (s<0?box('terpar',-6.9,18.4,-1.6,.12,6.7,.9):box('terpar',6.9,18.4,.2,.12,4.9,.9));
  cyl('crownfoot',s*2.6,30.6,-5,.45,4.4);
  box('bridgerail',s*.95,26.9,-7.4,.08,1.4,.7)}
 box('lintel',0,13.5,6,2.1,.4,4.3);
 box('galback',0,9.4,-8.2,7.2,1.1,.4);
 box('galbackrail',0,10.4,-7.2,7.2,.1,1);
 box('roof',0,15.5,-1.75,9.6,7.55,2);
 box('terrace',0,17.5,-2.15,7,7.15,4);
 box('terparf',0,18.4,4.9,7,.12,.9);for(const s of[-1,1])box('terparb',s*4.5,18.4,-9.2,2.5,.12,.9);
 for(let i=0;i<6;i++){const a=(30+60*i)*D;
  cyl('pav',4.0*sin(a),25.6,-1.5+4.0*cos(a),.18,8.1)}
 cyl('sky',0,26.2,-1.5,4.6,.6);
 box('bridge',0,26.2,-7.6,.85,1.7,.5);
 for(let i=0;i<16;i++){const a=(22.5*i)*D;if(i===8)continue;
  cyl('skypost',4.45*sin(a),26.9,-1.5+4.45*cos(a),.3,.7)}
 ramp('chute',11.5,-6,4.5,1.2,17.5,13.2,1,0,{surf:'slide'}); // out over the right wing
 box('chuteturn',17.1,13.1,-6,1.2,1.3,.6,{surf:'slide'});
 ramp('chute',17.1,-.9,1.2,3.8,8.7,13.1,0,-1,{surf:'slide'}); // down behind the gate tower
 box('chuteturn',17.1,8.6,4.1,1.2,1.2,.6,{surf:'slide'});
 ramp('chute',23,4.1,4.7,1.2,8.6,.1,1,0,{surf:'slide'}); // and out to the side, away from the face
 ramp('chuterail',11.5,-7.3,4.5,.12,18.3,14.0,1,0,{h:1.4});
 ramp('chuterail',11.5,-4.7,4.4,.12,18.3,14.0,1,0,{h:1.4});
  box('chuterail',17.1,14.3,-7.4,1.3,.12,1.6);
  box('chuterail',18.4,14.3,-6,.12,1.4,1.6);
 ramp('chuterail',18.4,-.95,.12,3.75,9.6,14,0,-1,{h:1.4});
 ramp('chuterail',15.8,-.9,.12,3.7,9.6,13.9,0,-1,{h:1.4});
  box('chuterail',15.8,9.8,4.1,.12,1.3,1.6);
  box('chuterail',17.1,9.8,5.4,1.3,.12,1.6);
 ramp('chuterail',23,2.8,4.6,.12,9.5,1,1,0,{h:1.4});
 ramp('chuterail',23,5.4,4.6,.12,9.5,1,1,0,{h:1.4});
 for(const s of[-1,1])for(const x of[4.1,9.2])cyl('porch',s*x,9.2,7.35,.26,5); // columns before the face
 cyl('pillar',0,27.4,-12.5,.9,23.2);
 for(let i=1;i<=61;i++){const a=(-45+30*i)*D;
  cyl('step',2.3*sin(a),4.2+.36*i,-12.5+2.3*cos(a),1.05,.3)}
 for(let j=0;j<24;j++){const g=(j*15+540)%360-180,a=j*15*D,x=3.6*sin(a),z=-12.5+3.6*cos(a);
  if(abs(g)<=30)for(const[lo,hi]of[[7,9.1],[12,17.2],[20.1,25.9]])cyl('skin',x,hi,z,.14,hi-lo);else cyl('skin',x,27.2,z,.14,23)}
 return L}

// the same in the world. Walls and columns also stop the lens (wall, lens), as in the sky castle
const WALL = new Set(['front', 'side', 'back', 'col', 'lintel', 'que', 'rear', 'skin', 'pillar', 'crownfoot', 'pav']);
export const place = (H, list = solids()) => list.map(s => ({ ...s, x: s.x + H.x, z: s.z + H.z, look: 'none', ...(WALL.has(s.name) ? { wall: true, lens: true } : {}) }));
// where things are, local: for the film, the figures and the lamps
export const AXIS = { x: 0, z: -1.5 }, WELL = { x: 0, z: -12.5, r: 3.6 }, LEVEL = { hall: 4.2, gallery: 9.4, ceiling: 13.5, terrace: 17.5, sky: 26.2, top: 61 };
export const GATE = { y: 5.73, r: 2.6, z: 6 }, SLIDE = [[6.6, 17.6, -6], [9, 16.7, -6], [13, 14.5, -6], [15.7, 13.35, -6], [16.8, 13.15, -5.6], [17.1, 12.9, -4.6], [17.1, 10.9, -.9], [17.1, 8.95, 2.4], [17.4, 8.65, 3.7], [18.4, 8.4, 4.1], [20.6, 6.5, 4.1], [24, 3.3, 4.1], [26.9, .6, 4.1], [28.2, .05, 4.1]];
export const POINTS = { door: [0, 4.2, 8, 0], hall: [0, 4.2, 1, 0], lamp: [0, 10.8, -1.5, 0], sky: [0, 26.2, 0, 0], eira: [2.2, 4.2, 6.8, 0], pal: [-2.2, 4.2, 6.8, 0], slide: [29, 0, 4.1, Math.PI / 2] }; // slide: where you come out on the snow
