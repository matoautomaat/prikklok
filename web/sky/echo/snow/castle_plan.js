// WOLKENTUIN, the palace of ice: what you stand on and what stops you. Local metres (x - H.x, z - H.z), y absolute; y = the top, h = how thick.
// Walked with the real sim.js: ground, hall, gallery, terrace, sky terrace, back down, and the slide. The shapes in castle.js follow these numbers, not the other way round.
import { iceBody } from './castle_ice.js';
const {sin,cos,abs,min,max,hypot,atan2,sign,PI}=Math, D=PI/180, TAU=PI*2;
// ROOFS: what looks like a roof carries you like one. A body of kind 'land' has a height for every (x, z), after the same lines as the picture (eave() and round() in shapes.js)
export const ROOFS={great:{z:-2.1,ix:7.05,iz:7.2,ox:12.2,oz:11.2,y0:13.35,y1:17.35,lift:1.9}, // the great roof
 long:{z:-1.75,ix:10.4,iz:7.9,ox:12.2,oz:7.9,y0:9.05,y1:9.95,lift:0,sides:'rl'}, // along the walls
 wing:{z:5.9,ix:3,iz:.5,ox:3.5,oz:3,y0:9.35,y1:10.75,lift:.7,sides:'frl'}, // two wings before the face
 gate:{z:5.9,ix:3.4,iz:.5,ox:5.2,oz:3.7,y0:10.2,y1:12.5,lift:1.3,sides:'frl'},
 pavilion:{z:-1.5,ri:4.5,ro:7.4,y0:24.3,y1:26,lift:1.3,c:6,turn:30*D}};
export function eaveAt(r,x,z){ // how high that roof is there; null: not over it
 const a=abs(x-(r.x||0)),d=z-r.z,b=abs(d),S=r.sides||'fkrl',u=r.ox>r.ix?(a-r.ix)/(r.ox-r.ix):-1,v=r.oz>r.iz?(b-r.iz)/(r.oz-r.iz):-1;
 if(!S.includes(d>0?'f':'k')&&!(u>=v&&b<=r.iz))return null; const w=max(u,v); if(w<0||w>1.12||S==='rl'&&b>r.iz)return null;
 const t=min(1,w),q=min(1,u>=v?b/max(.1,r.iz+(r.oz-r.iz)*t):a/max(.1,r.ix+(r.ox-r.ix)*t)); return r.y0+(r.y1-r.y0)*(1-t)**1.8+r.lift*q**4*t*t}
export function starAt(r,x,z){ const d=hypot(x-(r.x||0),z-r.z),q=(((atan2(x-(r.x||0),z-r.z)-r.turn)/TAU*r.c)%1+1)%1,n=abs(q-.5)*2,k=1+(cos(PI/r.c)/cos(n*PI/r.c)-1)*.8,w=(d/k-r.ri)/(r.ro-r.ri); return w<0||w>1.12?null:r.y0+(r.y1-r.y0)*(1-min(1,w))**1.8+r.lift*n**5*min(1,w)**2}
const PETALS=[[eaveAt,ROOFS.long],[eaveAt,{...ROOFS.wing,x:7.1}],[eaveAt,{...ROOFS.wing,x:-7.1}],[eaveAt,ROOFS.gate],[starAt,ROOFS.pavilion]],petal=(x,z)=>{let y=null;for(const[f,r]of PETALS){const h=f(r,x,z);if(h!==null&&(y===null||h>y))y=h}return y};
// round things of one kind in one body: [x, z, r, top, slope]; slope: so much lower for every metre from its middle, a pointed block
const rounds=(n,l,h,o={})=>{let d=0,b=l[0];const near=(x,z)=>{d=1e9;for(const q of l){const e=hypot(x-q[0],z-q[1])-q[2];if(e<d){d=e;b=q}}return d},hx=max(...l.map(q=>abs(q[0])+q[2])),z0=min(...l.map(q=>q[1]-q[2])),z1=max(...l.map(q=>q[1]+q[2]));return{kind:'land',name:n,x:0,z:(z0+z1)/2,y:max(...l.map(q=>q[3])),hx,hz:(z1-z0)/2,h,sd:near,top:(x,z)=>{near(x,z);return b[3]-(b[4]||0)*(b[2]+min(0,d))},...o}};
const both=l=>l.flatMap(([x,z,r,y])=>[[x,z,r,y],[-x,z,r,y]]);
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
  (s<0?box('terpar',-6.9,18.4,-1.6,.12,6.7,.9):box('terpar',6.9,18.4,.2,.12,4.9,.9));
  cyl('crownfoot',s*2.6,30.6,-5,.45,4.4);
  box('bridgerail',s*.95,26.9,-7.4,.08,1.4,.7)}
 box('lintel',0,13.5,6,2.1,.4,4.3);
 box('galback',0,9.4,-8.2,7.2,1.1,.4);
 box('galbackrail',0,10.4,-7.2,7.2,.1,1);
 L.push(rounds('que',both([[13.5,6,1.8,30.6],[12,-10,1.8,30]]),30.6)); // the gate towers up to their very tips, and the raw towers behind: nobody stands inside one
 L.push(rounds('slim',both([[9.3,-9.1,1.3,33]]),19)); // the slim ones on the shoulders of the roof
 L.push(rounds('raw',[[-11.2,5.4,1.2,20.1,1.7],[-7.7,-10.1,1,19.6,1.7],[-11.6,-5.5,1,19.2,1.7],[-11.3,-1.9,1,18.7,1.7],[-9.4,6.5,.9,17.5,1.7],[-11.5,1,.9,17.3,1.7],
  [12.3,5.1,1.2,20.2,1.7],[7.8,-10.8,1.1,20,1.7],[11.3,-1.7,1,18.7,1.7],[10.3,5.4,1.2,17.9,1.7],[11.7,1.1,.9,17.4,1.7],[7.1,-9.4,.7,17.8,1.7]],6)); // the raw blocks that stick out of the roof
 L.push({kind:'land',name:'roof',x:0,y:17.35,z:-2.1,hx:12.2,hz:11.2,h:2,sd:(x,z)=>max(abs(x)-12.2,abs(z+2.1)-11.2,WELL.r+.1-hypot(x-WELL.x,z-WELL.z),z<WELL.z&&abs(x)<WELL.r+.1?.1:-9),top:(x,z)=>eaveAt(ROOFS.great,max(-12.2,min(12.2,x)),max(-13.3,min(9.1,z)))??17.35}); // open where the round stair goes up through it
 L.push({kind:'land',name:'petals',x:0,y:26,z:.6,hx:12.4,hz:9.2,h:.5,sd:(x,z)=>{if(petal(x,z)!==null)return -.4;let d=9;for(let i=0;i<8;i++)for(const r of[.15,.3])if(petal(x+r*sin(i*PI/4),z+r*cos(i*PI/4))!==null)d=min(d,r);return d},top:(x,z)=>petal(x,z)??-99}); // the smaller roofs
 box('terrace',0,17.5,-2.15,7,7.15,4);
 box('terparf',0,18.4,4.9,7,.12,.9);L.push({kind:'land',name:'terparb',x:0,y:18.4,z:-9.2,hx:7,hz:.12,h:.9,sd:(x,z)=>max(abs(abs(x)-4.5)-2.5,abs(z+9.2)-.12),top:()=>18.4}); // left and right of the way to the stair
 for(let i=0;i<6;i++){const a=(30+60*i)*D;
  cyl('pav',4.0*sin(a),25.6,-1.5+4.0*cos(a),.18,8.1)}
 cyl('sky',0,26.2,-1.5,4.6,.6);
 box('bridge',0,26.2,-7.6,.85,1.7,.5);
 for(let i=0;i<16;i++){const a=(22.5*i)*D;if(i===8)continue;if(!i){box('throne',0,29,2.98,1.8,.22,2.8);continue} // the back of the ice throne: the lens stays on your side of it
  cyl('skypost',4.45*sin(a),26.9,-1.5+4.45*cos(a),.3,.7)}
 ramp('chute',11.5,-6,4.5,1.2,17.5,13.2,1,0,{surf:'slide',view:.45}); // out over the right wing (view: the lens a little to the right behind you, clear of the corner of the big roof)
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
 // the snow lies over a pool of the coast there, right where the slide lets you out: a crust that carries you, or you glide on to your waist in it. It goes with the snow, not with the palace
 L.push({kind:'land',name:'crust',x:42,y:-.2,z:0,hx:12,hz:14,h:.3,sd:(x,z)=>max(30.5-x,hypot(x,z)-50.5,-z-x*.24,z-13),top:(x,z)=>-.2-1.05*max(0,min(1,(hypot(x,z)-44)/6))});
 for(const s of[-1,1])for(const x of[4.1,9.2])cyl('porch',s*x,9.2,7.35,.26,5); // columns before the face
 cyl('pillar',0,27.4,-12.5,.9,23.2);
 for(let i=1;i<=61;i++){const a=(-45+30*i)*D;
  cyl('step',2.3*sin(a),4.2+.36*i,-12.5+2.3*cos(a),1.05,.3)}
 for(let j=0;j<24;j++){const g=(j*15+540)%360-180,a=j*15*D,x=3.6*sin(a),z=-12.5+3.6*cos(a);
  if(abs(g)<=30)for(const[lo,hi]of[[7,9.1],[12,17.2],[20.1,25.9]])cyl(lo>20?'topbar':'skin',x,hi,z,.14,hi-lo);else cyl('skin',x,27.2,z,.14,23)}
 L.push(iceBody()); // the raw blocks and the frozen wave at the foot: nobody stands inside them
 return L}

// the same in the world. Walls and columns also stop the lens (wall, lens), as in the sky castle
// topbar: the thin bars over the way out of the stair; as a wall they hung like a ceiling and pressed the lens down two metres
const WALL = new Set(['front', 'side', 'back', 'col', 'lintel', 'que', 'slim', 'skin', 'pillar', 'crownfoot', 'pav', 'throne']);
export const moved = (s, H) => (s.kind === 'land' ? { sd: (x, z, y) => s.sd(x - H.x, z - H.z, y), top: (x, z) => s.top(x - H.x, z - H.z), x0: s.x + H.x - s.hx, x1: s.x + H.x + s.hx, z0: s.z + H.z - s.hz, z1: s.z + H.z + s.hz } : {});
export const place = (H, list = solids()) => list.map(s => ({ ...s, x: s.x + H.x, z: s.z + H.z, ...moved(s, H), look: 'none', spray: 'snow', ...(WALL.has(s.name) ? { wall: true, lens: true } : {}) }));
// where things are, local: for the film, the figures and the lamps
export const AXIS = { x: 0, z: -1.5 }, WELL = { x: 0, z: -12.5, r: 3.6 }, LEVEL = { hall: 4.2, gallery: 9.4, ceiling: 13.5, terrace: 17.5, sky: 26.2, top: 61 };
export const GATE = { y: 5.73, r: 2.6, z: 6 }, SLIDE = [[6.6, 17.6, -6], [9, 16.7, -6], [13, 14.5, -6], [15.7, 13.35, -6], [16.8, 13.15, -5.6], [17.1, 12.9, -4.6], [17.1, 10.9, -.9], [17.1, 8.95, 2.4], [17.4, 8.65, 3.7], [18.4, 8.4, 4.1], [20.6, 6.5, 4.1], [24, 3.3, 4.1], [26.9, .6, 4.1], [28.2, .05, 4.1]];
export const POINTS = { door: [0, 4.2, 8, 0], hall: [0, 4.2, 1, 0], lamp: [0, 10.8, -1.5, 0], sky: [0, 26.2, 0, 0], eira: [2.2, 4.2, 6.8, 0], pal: [-2.2, 4.2, 6.8, 0], slide: [29, 0, 4.1, Math.PI / 2] }; // slide: where you come out on the snow
