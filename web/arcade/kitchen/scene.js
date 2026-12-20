// The static backdrop is rendered by UE5. Dynamic meshes share its camera and rig pivots.
import * as T from '../../vendor/three-0.169.0/three.module.min.js';
import {layouts,cooks} from './shift.js';
const {sin,cos,PI}=Math;
export async function makeScene(canvas,signal,level=0){
  const stations=layouts[level].sites;
  const reply=await fetch(new URL('./actors.bin',import.meta.url),{signal});
  if(!reply.ok)throw Error('Missing kitchen meshes');
  const bytes=await reply.arrayBuffer();
  if(signal.aborted)return;
  const data=new DataView(bytes),geo={},color=new T.Color();
  // Each record contains a 24-byte name, two counts, packed xyz/normals/rgb and 16-bit indices.
  for(let at=0;at<bytes.byteLength;){
    const id=new TextDecoder().decode(new Uint8Array(bytes,at,24)).replace(/\0/g,'');
    const count=data.getUint32(at+24,true),faces=data.getUint32(at+28,true);
    at+=32;
    const pos=new Float32Array(count*3),normal=new Float32Array(count*3),rgb=new Float32Array(count*3);
    for(let i=0;i<count;i++,at+=12){
      for(let d=0;d<3;d++){
        pos[3*i+d]=data.getInt16(at+2*d,true)/100;
        normal[3*i+d]=data.getInt8(at+6+d)/127;
      }
      color.setRGB(data.getUint8(at+9)/255,data.getUint8(at+10)/255,data.getUint8(at+11)/255,T.SRGBColorSpace).toArray(rgb,3*i);
    }
    const model=new T.BufferGeometry();
    for(const [k,v] of [['position',pos],['normal',normal],['color',rgb]])model.setAttribute(k,new T.BufferAttribute(v,3));
    model.setIndex(new T.BufferAttribute(new Uint16Array(bytes,at,faces),1));at+=2*faces;
    geo[id]=model;
  }
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(2*Math.atan(Math.tan(18.9*PI/180)*9/16)*180/PI,16/9,500,7000);
  camera.position.set(-220,2995,2720);camera.lookAt(0,46,0);camera.updateMatrixWorld();
  const project=([x,z,y])=>{
    const v=new T.Vector3(x,y,-z).project(camera);
    return [(v.x+1)*50,(1-v.y)*50];
  };
  const points=Object.fromEntries(Object.entries(stations).map(([k,p])=>[k,project(p)]));
  const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:12,specular:0x242126});
  const sun=new T.DirectionalLight(0xffebcc,2.4);sun.position.set(-4,7,5);
  const sky=new T.HemisphereLight(0xfff8ef,0xd398b1,1.66);
  const rim=new T.DirectionalLight(0xc9dcff,1.1);rim.position.set(1,2,-3);
  scene.add(sun,sky,rim);
  function mesh(id,parent=scene,x=0,y=0,z=0){
    const m=new T.Mesh(geo[id],mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  // Depth-only copies of counter footprints hide boots when walking behind a counter.
  const box=new T.BoxGeometry(),mask=new T.MeshBasicMaterial({colorWrite:false});
  for(const [x,z,w,d,h] of [[-485,stations.board[1],281,123,88],[538,stations.plate[1],378,123,88],[0,540,380,116,89],[-685,-544,410,111,85],[538,-541,405,112,83]]){
    const blocker=new T.Mesh(box,mask);blocker.scale.set(w,h,d);blocker.position.set(x,h/2,-z);blocker.renderOrder=-2;scene.add(blocker);
  }
  const shadeGeo=new T.CircleGeometry(1,24),shade=new T.MeshBasicMaterial({transparent:true,opacity:.25,color:0x48212a,depthWrite:false});
  function shadow(r){
    const a=new T.Mesh(shadeGeo,shade);a.scale.set(r,r*.8,1);a.rotation.x=-PI/2;scene.add(a);return a;
  }
  const blue=new T.MeshBasicMaterial({color:0x49b8ff});
  const dustMat=new T.MeshBasicMaterial({color:0xfff0d7,transparent:true,opacity:.46,depthWrite:false});
  const chefs=[0,1].map(i=>{
    const root=new T.Group(),body=new T.Group();scene.add(root);root.add(body);
    const ring=mesh('player_ring_0',root);
    let head,tail;
    if(i){
      ring.material=blue;
      head=mesh('sous_chef_0',body,0,5,0);
      head.scale.setScalar(1.63);
    }else{
      mesh('jacket_0',body);
      head=mesh('Mei_0',body,0,108,0);head.scale.setScalar(1.06);
      tail=mesh('striped_tail_0',body,0,34,0);
    }
    const sleeves=[-1,1].map(j=>mesh('sleeve_0',body,j*44,55,-13));
    const feet=[-1,1].map(j=>mesh('boot_0',body,j*24,18));
    const grip=mesh('food_0',body,0,100,-101);
    const dust=Array.from({length:5},()=>{
      const m=mesh('steam_0');m.visible=false;m.material=dustMat;
      return {m,life:0};
    });
    return {root,body,shadow:shadow(72),ring,head,tail,sleeves,feet,grip,dust,angle:PI,last:0,index:0};
  });
  const duck=mesh('sous_chef_0'),duckShadow=shadow(42);
  // Source cleaver lies diagonally on the board. Align its handle with local X
  // so its entire cutting edge can strike the board together.
  geo.Cleaver.rotateY(-.43);
  const knife=mesh('Cleaver');
  knife.rotation.order='YXZ';
  const [bx,bz,by]=stations.board,[px,pz]=stations.plate,[sx,sz]=stations.shelf;
  const [wx,wz,wy]=stations.wok,[tx,tz,ty]=stations.steam;
  const greens=mesh('minced_greens_0',scene,bx,by,-bz);
  const folds=mesh('food_8',scene,bx,by+7,-bz);
  const guests=[0,1,2].map(i=>({body:mesh('guest_'+i),id:0,depth:0}));
  const dirty=guests.map((_,i)=>mesh('dirty_0',scene,-686,105+10*i,535));
  const plates=guests.map((_,i)=>mesh('porcelain_0',scene,px,101+i*11,-pz));
  const fish=Array.from({length:8},()=>mesh('RiverKoi'));
  const spare=mesh('food_0',scene,sx,108,-sz);
  const wok=mesh('food_0',scene,wx,wy+5,-wz),buns=mesh('food_10',scene,tx,ty+6,-tz);
  const steam=cooks.map(()=>Array.from({length:4},()=>mesh('steam_0')));
  const fire=Array.from({length:7},()=>mesh('flame_0'));
  function meal(m,h){
    m.visible=!!h;
    if(h)m.geometry=geo['food_'+(h.d*4+h.stage)];
  }
  function resize(){
    // Both orientations have the same camera. Keep one drawing buffer while
    // WebKit re-lays out the canvas on rotation and when the URL bar moves.
    const long=Math.max(screen.width,screen.height,innerWidth,innerHeight);
    const w=Math.min(1600,Math.ceil(long*Math.min(devicePixelRatio,2)));
    if(w>0&&canvas.width===300)renderer.setSize(w,Math.round(w*9/16),false);
  }
  let t=0;
  function trail(c,p,dt){
    if(p?.walking&&t-c.last>.074){
      const f=c.dust[c.index++%c.dust.length],side=c.index%2?18:-18;
      f.life=.31;c.last=t;
      f.m.position.set(p.x-49*sin(p.yaw)+side*cos(p.yaw),10,-p.z+49*cos(p.yaw)+side*sin(p.yaw));
    }
    for(const f of c.dust){
      f.life=Math.max(0,f.life-dt);
      f.m.visible=!!p&&f.life>0;
      if(f.m.visible){
        f.m.position.y+=dt*65;
        const s=Math.sqrt(f.life/.31);
        f.m.scale.set(s*1.52,s*1.07,s*1.52);
      }
    }
  }
  // The downstroke lands at .20 of each cycle, matching the sound cue in shift.js.
  function lift(p){
    const u=((1-p.chop/p.duration)*4+.8)%1;
    return u<.73?sin(u/.73*PI*.5):cos((u-.73)/.27*PI*.5);
  }
  function animateChef(g,c,i,dt){
    const p=g.players[i];
    trail(c,p,dt);
    c.root.visible=c.shadow.visible=!!p;
    if(!p)return;
    const turn=p.yaw-c.angle;
    c.angle+=Math.atan2(sin(turn),cos(turn))*Math.min(1,dt*20);
    const other=g.players[1-i];
    let x=p.x,z=p.z;
    // At a shared counter keep both hats readable without blocking the partner's route.
    if(other){
      const dx=x-other.x,dz=z-other.z,d=Math.hypot(dx,dz);
      if(d<120){
        const away=(120-d)*.5;
        x+=away*(d>1?dx/d:i?1:-1);z+=away*(d>1?dz/d:0);
      }
    }
    c.root.position.set(x,0,-z);c.root.rotation.y=-c.angle;
    c.shadow.position.set(x+6,3,-z+5);
    c.ring.scale.setScalar(i===g.local?1.13:1);
    const hop=p.walking?sin(t*19):0,joy=sin(p.celebrate*PI/.85);
    const cutting=p.task==='greens',chop=cutting?lift(p):0;
    c.body.position.y=10*Math.abs(hop)+joy*38+sin(t*4)*1.6;
    if(i===0){
      c.head.rotation.set(.53-(cutting ? .21-.09*chop:p.chop ? .21:0),0,.07*sin(3*t));
      c.tail.rotation.y=-.55-.31*sin(6*t);
    }else c.head.rotation.z=.09*sin(t*(p.chop?16:6));
    for(let j=0;j<2;j++){
      const sign=j?1:-1;c.feet[j].position.z=-20*hop*sign;
      const arm=c.sleeves[j];
      if(cutting&&j===1){
        arm.position.set(25,92+chop*28,-58);
        arm.rotation.x=.35+.44*chop;
      }else{
        arm.position.set(sign*44,p.hand?78:55,p.hand?-56:-13);
        arm.rotation.x=joy*1.6+((p.chop||p.work)&&!cutting ? .52+.73*sin(t*25+sign):p.hand ? .6:hop*.8*sign);
      }
    }
    meal(c.grip,p.hand);
    c.grip.position.y=103+4*sin(5*t);
  }
  function animateBoard(g){
    const worker=g.players.find(p=>p.task==='greens'||p.task==='fold');
    const folding=worker?.task==='fold',helping=!worker&&g.helper==='board'&&g.helpTime>0&&!g.board;
    const cutting=worker?.task==='greens'||helping;
    knife.visible=!folding&&g.board?.d!==2;
    greens.visible=cutting||g.prepared;
    folds.visible=folding||g.board?.d===2;
    if(folds.visible){
      folds.geometry=geo[folding&&worker.chop>.45?'food_8':'food_9'];
      folds.scale.y=folding ? .82+.14*cos(t*18):1;
    }
    if(cutting){
      const up=helping?Math.abs(sin(t*8)):lift(worker);
      const yaw=helping?0:worker.yaw;
      knife.rotation.set(PI/2,-PI/2-yaw,0);
      knife.position.set(bx-52*sin(yaw),by+32+up*37,-bz+52*cos(yaw));
      greens.scale.y=.68+.32*up;
    }else{
      knife.rotation.set(0,.8,0);
      knife.position.set(bx+54,by+6,-bz+22);
      greens.scale.y=1;
    }
  }
  function diners(g,dt){
    const waiting=g.orders.filter(o=>!o.takeaway);
    for(const order of waiting){
      if(guests.some(v=>v.id===order.id))continue;
      const slot=guests.find(v=>!v.id);
      if(!slot)break;
      slot.id=order.id;slot.body.geometry=geo['guest_'+(order.id%3)];
    }
    guests.forEach((v,i)=>{
      const present=waiting.some(o=>o.id===v.id);
      v.depth=Math.max(0,Math.min(1,v.depth+(present?1:-1)*dt*1.35));
      if(!v.depth)v.id=0;
      v.body.visible=v.depth>0;
      const moving=v.depth<1,phase=i+t*(moving?13:3),s=.87*v.depth;
      v.body.position.set((i-1)*104*v.depth,83+sin(phase)*(moving?8:3),-688+52*v.depth);
      v.body.rotation.y=moving?(present ? .6:-2.5)*(i===2?1:-1):.16*sin(phase);
      v.body.scale.setScalar(s);
      dirty[i].visible=i<g.dirty;plates[i].visible=i<g.clean;
    });
  }
  function draw(g,dt){
    t+=dt;
    for(let i=0;i<chefs.length;i++)animateChef(g,chefs[i],i,dt);
    meal(spare,g.shelf);
    duck.visible=duckShadow.visible=!g.coop;
    if(duck.visible){
      duck.position.set(g.hx,3+Math.abs(sin(t*7))*5,-g.hz);
      duck.rotation.set(0,-g.hyaw,.13*sin(t*(g.helpTime?9:5)));
      duckShadow.position.set(g.hx,3,-g.hz);
    }
    animateBoard(g);
    diners(g,dt);
    fish.forEach((v,i)=>{
      const a=t*.57+i*PI*.5,x=i<4?91:56,z=i<4?104:71;
      v.position.set(x*cos(a)+(i<4?0:348+165*(i-4)),i<4?-13:-48,-z*sin(a)+(i<4?0:705));
      v.rotation.y=Math.atan2(x*sin(a),z*cos(a))+.12*sin(t*5+i);
    });
    const pan=g.pots.wok;
    meal(wok,pan?{d:pan.d,stage:2}:g.veg?{d:3,stage:1}:g.base===null?null:{d:g.base,stage:g.base?0:1});
    wok.position.y=wy+5+(pan?.left>0?24*Math.abs(sin(7*t)):0);
    buns.visible=!!g.pots.steam;
    cooks.forEach((k,i)=>steam[i].forEach((m,j)=>{
      m.visible=!!g.pots[k];
      if(!m.visible)return;
      const [x,z,y]=stations[k],u=(t*1.14+j/4)%1;
      m.position.set(x+32*cos(j*8+u),y+22+u*80,-z+29*sin(j*3+u));m.scale.setScalar(.68*sin(u*PI));
    }));
    fire.forEach((m,i)=>{
      m.visible=pan?.left>0;
      const a=i*2*PI/fire.length;m.position.set(wx+63*sin(a),wy-18+10*sin(t*23+i),-wz+63*cos(a));
    });
    renderer.render(scene,camera);
  }
  resize();
  return {draw,points,resize,dispose(){
    for(const o of [...Object.values(geo),mat,box,mask,shadeGeo,shade,blue,dustMat,renderer])o.dispose();
  }};
}
