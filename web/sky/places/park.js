// Disney Park. Metres, north is -Z. The collision plan is also the scenery plan.
// No persistent server items, battles or homes here. Passport marks belong to the local game profile.
import { plant } from './park_gardens.js';
import { createKit, lay, PARK } from '../kit.js'; // PARK: a game left open from before the parks misses it, so the crossing stops on the jetty (travel.js: fail) and not halfway
import { turtle, lawn } from './turtle.js';
import { shore } from './rim.js';
import { harbour } from './harbour.js'; // ship
import { solid } from './park_solid.js';

// Shorten the spaces between attractions while preserving the scale of
// the guests, doors, walkways and ride hardware.
export const S=2/3, arches=[304*S,246*S,94*S];
export const WORLD = 2, PACK = false, TAU = Math.PI * 2;
export const districts = [
  ['Lantern Quay', '灯笼码头', 0, 204, 0xdc6251],
  ['Ember Mesa', '余烬高地', -189, 86, 0xbb5935],
  ['Mistwater', '雾水湾', -157, -99, 0x188582],
  ['Moon Orchard', '月光果园', 144, -121, 0xc85988],
  ['Starworks', '星辰工坊', 192, 85, 0x425698],
  ['Skybell Plaza', '天铃广场', 0, 26, 0x206584]
].map(([n,h,x,z,c],i)=>[n,h,x*S,i===5?z:z*S,c]);
// Every gate is on a public path. A duration is one complete cycle. The final field
// names a mechanic or the actual notes to find. Optional steering never blocks return.
const programme = [
  ['rail','Shellring Railway','环岛列车',6,239,24,'train'],
  ['bell','Bell Carriages','铃铛马车',-5,264,52,'ride'],
  ['whisper','Whisper Arcade','低语长廊',-19,201,0,'135'],
  ['paper','Paper Orchestra','纸乐团',22,182,22,'show'],
  ['parcel','Parcel Dash','屋顶快递',-24,158,25,'dash'],
  ['parade','Lantern Parade','花灯游行',5,128,30,'show'],
  ['cinder','Cinder Run','炭火飞车',-220,66,34,'ride'],
  ['finch','Coal Finch','煤雀号',-192,111,42,'boat'],
  ['survey','Lost Surveyor','失踪的测绘员',-149,81,0,'243'],
  ['lift','Ropeworks','绳索升降机',-252,95,24,'lift'],
  ['wash','Crystal Wash','水晶淘洗',-152,124,0,'pan'],
  ['wind','Windlass','绞盘绳道',-195,48,0,'walk'],
  ['glow','Glowriver','流萤河',-156,-119,55,'boat'],
  ['root','Root Caves','树根洞穴',-115,-91,0,'312'],
  ['canopy','Canopy Bridges','树冠吊桥',-202,-87,0,'walk'],
  ['skiff','Reed Skiff','芦苇小舟',-201,-49,34,'steer'],
  ['rain','Rain Drum','雨鼓乐园',-118,-54,0,'421'],
  ['cove','Lantern Cove','灯影海湾',-155,-61,24,'show'],
  ['wing','Cloudwing','云翼飞行',142,-146,43,'ride'],
  ['bloom','Blossom Carousel','花瓣木马',108,-118,28,'spin'],
  ['cups','Seedpod Cups','种子茶杯',185,-117,22,'spin'],
  ['maze','Dusk Maze','暮色迷宫',105,-73,0,'walk'],
  ['valley','Valley of Bells','铃铛山谷',161,-76,39,'boat'],
  ['guardian','Sleeping Guardian','沉睡的守护者',181,-152,0,'1532'],
  ['forge','Comet Forge','彗星熔炉',225,70,21,'ride'],
  ['orbit','Orbit Gliders','轨道滑翔',157,81,31,'spin'],
  ['lens','Lens Lab','透镜实验室',152,123,0,'lens'],
  ['astro','Astrolabe','星盘塔',250,114,31,'lift'],
  ['meteor','Meteor Watch','流星防线',191,51,0,'aim'],
  ['sky','Planetarium','天文馆',201,135,22,'show']
];
export const gates = programme.map(([id,nl,zh,x,z,seconds,kind],i)=>({id,nl,zh,x:i<6?x:x*S,z:id==='rail'?246*S-8:z*S,seconds,kind,d:Math.floor(i/6)}));
export const byId = Object.fromEntries(gates.map(g=>[g.id,g]));
export const ring = (u,margin=0) => [-(305*S-margin)*Math.sin(u*TAU),(246*S-margin)*Math.cos(u*TAU)];
// The road along the edge. The hall of the Comet Forge stands on its line: there it runs round the corner of the hall.
export const loop = u => {
  const [x,z]=ring(u,8), out=289*S+3, d=z<0?-z*.6:z>50?(z-50)*.9:0;
  return [x>0&&z>-20&&z<80?Math.max(x,out-d):x,z];
};
export const stations = Array.from({length:8},(_,i)=>{
  const [x,z]=ring(i/8,8);
  return {...byId.rail, x:i?x:6,z,index:i,d:[0,1,1,2,2,3,4,4][i]};
});
export const finale = {id:'chime',nl:'When the Shell Sings',zh:'龟甲之歌',x:0,z:30,seconds:32,kind:'show',d:5};
export const visits = [...gates.slice(1),...stations,finale];
export const dist = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const nearest = (a,list)=>list.reduce((best,g)=>dist(a,g)<dist(a,best)?g:best);
export const street = [];
for (let i=0;i<12;i++) for(const s of [-1,1]){
  const z=194-i*11;
  if (Math.abs(z-164)<16 || Math.abs(z-136)<7 || (s===-1 && Math.abs(z-byId.whisper.z)<11 || s===1 && Math.abs(z-byId.paper.z)<8) || (s===-1 && Math.abs(z-byId.parcel.z)<10)) continue;
  street.push([s*14,z,i,s]);
}
export const walk = {
  wind:[[0,0],[0,-7],[-8,-7],[-8,-16],[0,-16],[0,-23]],
  canopy:[[0,0],[0,-8],[-9,-8],[-9,-16],[-16,-16]],
  maze:[[0,0],[0,-6],[8,-6],[8,-13],[-6,-13],[-6,-19],[4,-19]]
};
export const ramps = {wind:1.6,canopy:1.8};
export const text = Object.fromEntries(districts.map(([n,h],i)=>['area.dp'+i,[n,h]]));
export function makeCourse({level=2}={}) {
  const K=createKit({level,seed:826}), {C}=K;
  Object.assign(C,{seed:WORLD,open:true,live:['./echo/games/park.js','createParkGames'],texts:text,homes:[],finds:[],stones:[],perches:[],spots:[],wonders:[],trails:[],guards:[],cats:[],treasures:[]});
  turtle(C,{size:4,yaw:Math.PI});
  const ground=K.land({x:0,y:0,z:0,blobs:[...lawn(4),...shore('park',12,15)],ragged:0,k:12,h:8,flat:true,look:'none'});
  C.start={x:0,y:0,z:204.5,yaw:Math.PI}; /* well inside the red gate of the ship (z 212.8), or it stands before the name of the park */ C.jetty={x:0,y:0,z:214,yaw:0}; harbour(C,'park');
  C.areas=districts.map(([, ,x,z],i)=>({key:'dp'+i,x,y:0,z,r:98,mood:'meadow'}));
  C.areaAt=(x,z)=>nearest({x,z},C.areas);
  const routes=[], walls=[], pillars=[], decks=[];
  C.park={routes,walls,pillars,decks,ground,maze:byId.maze};
  const route=(w,...pts)=>{
    routes.push({w,pts});
    const area=p=>C.areaAt(...p).key;
    C.trails.push({from:area(pts[0]),to:area(pts.at(-1)),w,pts:pts.map(([x,z])=>[x,0,z])});
  };
  const centres=districts.map(a=>a.slice(2,4)), square=[0,25];
  route(14,[0,214],square);
  K.path(12.5,[0,214],[0,30]);
  for(const s of [-1,1]){
    for(let i=0;i<13;i++){
      const z=195-i*10.6;
      if(arches.some(q=>Math.abs(q-z)<5)||Math.abs(z-136)<5)continue;
      if(s>0&&Math.abs(z-byId.paper.z)<5||s<0&&Math.abs(z-byId.parcel.z)<5)continue;
      K.decor(['tree_gold','tree_round','tree_maple','tree_round'][i%4],s*7.9,0,z,z,1.08+i%3*.08);
      K.lantern(s*6.86,0,z+3.1,{yaw:0,lit:true});
    }
  }
  route(7,...Array.from({length:97},(_,i)=>loop(i/96)));
  const [quay,mesa,mist,moon,star]=centres;
  route(8,square,[-35,30],[-82,34],[-115,35],mesa);
  route(8,square,[-32,15],[-44,-18],mist);
  route(8,square,[33,13],[43,-43],[46,-76],[66,-83],moon);
  route(8,square,[51,36],[94,51],star);
  route(6,quay,[0,byId.parcel.z],[-41,byId.parcel.z],mesa);
  route(6,mesa,[-117,-40],[-117,-60],mist);
  route(6,mist,[-90,-82],[-34,-82],[32,-84],moon);
  route(6,moon,[102,-23],[111,43],star);
  route(6,star,[81,58],[67,98],[36,136],quay);
  const via={
    whisper:[[0,139],[-19,139]],parcel:[[0,byId.parcel.z]],paper:[[0,byId.paper.z]],
    cove:[[-92,-55],[-92,-37],[-103,-37]],survey:[[-99,61]],root:[[-92,-55],[-77,-55]],
    maze:[[89,-39],[70,-41]],lens:[[116,90],[101,90]],
    sky:[[148,74],[149,97],[134,97]]
  };
  for(const {x,z,d,id,index} of visits){
    const stops=index===7?[[151,81]]:index===6?[[182,53],[195.7,49],[195.7,6]]:via[id]||[];
    route(5.5,centres[d],...stops,[x,z]);
  }
  route(7,square,[-29,15],[-32,-22],[0,-46],ring(.5,8));
  route(6,mist,[-118,-57],[-130,0],mesa);
  route(6,moon,[140,0],ring(.75,8)); // round the hall of the Comet Forge, no longer through its back wall
  for(const [x,z] of [[0,209],[0,30],...centres,...stations.map(a=>[a.x,a.z])])K.checkpoint({x,y:0,z,hx:5,hz:5});
  const block=(x,z,w,h,b,style)=>{
    walls.push({x,z,w,h,b,style});K.box(x,h,z,w/2,b/2,{h,look:'none',wall:true});
  };
  for(const [x,z] of street)block(x,z,9,7,10,'shop');
  // Keep each refreshment stand clear of its own district's paths.
  const lots=[[[24,12],[24,12]],[[20,12],[36,14]],[[22,14],[18,33]],[[10,17],[20,12]],[[12,14],[12,26]],[[18,12],[20,14]]];
  C.park.stands=centres.flatMap(([x,z],i)=>lots[i].map(([dx,dz],j)=>{
    const a=x+(j?dx:-dx),b=z+dz;
    block(a,b,5,3.2,4,'stand');
    return {x:a,z:b,c:districts[i][4],food:!!j};
  }));
  for(const s of [-1,1]){
    for(const z of arches){const h=z===arches[1]?8.8:11;K.cyl(s*7.9,h,z,2.2,{h,look:'none',wall:true});}
    for(const [x,z,r] of [[11,7,2.28],[24,-6,1.88]])K.cyl(s*x,12,z,r,{h:12,look:'none',wall:true});
  }
  for(const [x,z,r,h] of [[0,-5,14,26],[-17,-4,4,13],[17,-4,4,13],...['lift','astro','bloom','cups','orbit'].map((k,i)=>[byId[k].x,byId[k].z-(i<2?8:9),1,[35,46,7,6,14][i]])]){
    K.cyl(x,h,z,r,{h,look:'none',wall:true});pillars.push({x,z,r,h});
  }
  for(const id of ['root','survey','lens','sky','meteor','whisper']){
    const {x,z}=byId[id],w=id==='whisper'?8:15;
    for(const s of [-1,1])block(x+s*w/2,z-7,.6,6,14,id);
    block(x,z-14,w,6,.6,id);
    for(const s of [-1,1]) block(x+s*(w/4+1),z,w/2-2,6,.5,id);
  }
  for(const id of ['paper','cove']){
    const g=byId[id];block(g.x,g.z-9.2,11.2,6.4,.45,'stage');
  }
  solid(K,byId.parcel,S);
  // The lens follows the same solid buildings as the runner. Let it see
  // over the hedges instead of zooming in and out at every maze corner.
  C.park.lens=C.solids.filter(s=>s.wall);
  const maze=byId.maze;
  for(const [x,z,w,b] of [[-10,-11,1,23],[12,-11,1,23],[1,-23,23,1],[-6,0,8,1],[7,0,10,1],[-2,-10,17,1],[4,-17,16,1],[-4,-4,1,7],[4,-2,1,4],[0,-16,1,2],[8,-21,1,4]])
    block(maze.x+x,maze.z+z,w,2.25,b,'hedge');
  for(const id of Object.keys(ramps)){
    const g=byId[id],pts=walk[id],h=ramps[id],r=1.7;
    // Each plank ends at the next one's edge. Keep the full width through
    // corners without a raised lip across the approach to the ramp.
    function deck(x0,z0,x1,z1,slope=false){
      const x=g.x+(x0+x1)/2,z=g.z+(z0+z1)/2,hx=Math.abs(x1-x0)/2,hz=Math.abs(z1-z0)/2;
      if(slope)K.ramp(x,z,hx,hz,0,h,{look:'none',h:.24});
      else K.box(x,h,z,hx,hz,{look:'none',h:.24});
      decks.push({x,z,hx,hz,h,slope});
    }
    const turn=pts[1][1];
    deck(-r,0,r,turn+r,true);
    deck(-r,turn+r,r,turn-r);
    for(let i=2;i<pts.length;i++){
      const [a,b]=pts[i-1],[u,v]=pts[i],dx=Math.sign(u-a)*r,dz=Math.sign(v-b)*r;
      deck(a+dx-Math.abs(dz),b+dz-Math.abs(dx),u+dx+Math.abs(dz),v+dz+Math.abs(dx));
    }
  }
  // The park's original stone paving and planting share the same ground
  // cover and seasonal lighting as the other islands.
  plant(K,C.park);
  // Old saves never point into vehicles. The ferry gap is the only opening in the rim.
  for(let i=1;i<180;i++){
    const a=TAU*i/180,x=426*S*Math.sin(a),z=304*S*Math.cos(a);
    K.box(x,1.3,z,7.7*S,.45,{look:'none',turns:true,yaw:Math.atan2(304*Math.sin(a),426*Math.cos(a)),h:1.3});
  }
  lay(K, C, 'park', { id: 'dp_park', x: 30, y: 0, z: 193, yaw: -Math.PI / 2, leaf: [1.12, 1, .9] }); // the stone tables
  K.seal({finish:{x:0,y:1e9,z:-500},sea:()=>-54,wide:520,zones:[{key:'dp0',z1:500,z0:-500}]});
  return C;
}
