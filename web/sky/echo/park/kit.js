// Fixed scenery shares an instance buffer per shape, material and distance band.
// Phones also skip cells outside the camera view, including on seated rides.
import {craft} from './craft.js';
import {halves,sliding} from './halves.js';
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
export const cream=0xffe6b8, navy=0x20345a, teal=0x087b84, red=0xdc4940, gold=0xf5b443, wood=0x703e37, glow=0xffeb93, pink=0xf38591;
export const {PI,sin,cos,hypot}=Math;
export const sides=[-1,1];
const faces=g=>(g.index||g.attributes.position).count/3;
export function kit(X){
  const mobile=X.w.tier==='low';
  const root=new T.Group(), {w}=X, geo={
    box:new T.BoxGeometry(), post:new T.CylinderGeometry(1,1,1,9), pole:new T.CylinderGeometry(1,1,1,mobile?5:6,1,true),
    roof:new T.CylinderGeometry(.42,1,1,12), spike:new T.CylinderGeometry(.04,1,1,12),
    fruit:new T.IcosahedronGeometry(1,0), ball:new T.SphereGeometry(1,mobile?8:10,mobile?5:6),
    hoop:new T.TorusGeometry(1,.044,mobile?4:5,mobile?26:36), gem:new T.OctahedronGeometry(1)
  };
  root.name='Disney Park';w.scene.add(root);
  const marker=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3(), buckets=new Map(), materials=new Set(), textures=new Set();
  const base=w.look.toon({kind:'stone',gloss:.18}), lit=w.look.toon({kind:'plain',glow:.63}), leaf=w.look.toon({kind:'cloth',sway:.046});
  // Simpler forms for copies that are small on the screen. `limit`: how wide per metre away (.01 is about 7 points on a phone) before the full form comes.
  const far={
    ball:new T.SphereGeometry(1,6,3),post:new T.CylinderGeometry(1,1,1,5),pole:new T.CylinderGeometry(1.04,1.04,1,4,1,true),
    hoop:new T.TorusGeometry(1,.05,3,16)
  }, limit=mobile?{ball:.018,post:.013,pole:.005,hoop:.024,tiles:.08,bell:.06,turret:.06,cliff:.065}: // a simple phone: the outline differs by about one point
    {ball:.011,post:.0085,pole:.0035,hoop:.016,tiles:.055,bell:.04,turret:.04,cliff:.04};
  const paint=craft(geo,w,textures,far);
  // On a simple phone: of a block and a pole only the half that looks at you (halves.js). How many sides each of them has round, near and far.
  // Not on the others: there the brush strokes in the paint go by the block itself, so a turned one would look a little different.
  const round={box:[0],post:[9,5],pole:[5,4]},lathe={bell:[16,10],turret:[16,10]},half=new Map();
  const halfOf=(g,n)=>{if(!half.has(g))half.set(g,halves(g,n[0],n[1]));return half.get(g);};
  if(mobile&&paint.bell)for(const m of new Set([paint.bell,paint.turret]))sliding(m);
  let range=mobile?104:148,local=null;
  const mobileGeometry=[];
  // Fold each moving prop into one vertex-coloured draw. Static kit pieces
  // continue sharing their small base geometries through instancing.
  function combine(group){
    if(group.children.length<2)return;
    const pos=[],nor=[],colors=[],indices=[],v=new T.Vector3(),n=new T.Matrix3();
    for(const o of group.children){
      const {geometry:g,material:m}=o,offset=pos.length/3;
      o.updateMatrix();n.getNormalMatrix(o.matrix);
      for(let j=0;j<g.attributes.position.count;j++){
        v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(o.matrix).toArray(pos,pos.length);
        v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(n).toArray(nor,nor.length);
        m.color.toArray(colors,colors.length);
      }
      if(g.index)for(const i of g.index.array)indices.push(i+offset);
      else for(let j=0;j<g.attributes.position.count;j++)indices.push(j+offset);
    }
    const g=new T.BufferGeometry();g.setIndex(indices);
    for(const [k,a] of [['position',pos],['normal',nor],['color',colors]])g.setAttribute(k,new T.BufferAttribute(new Float32Array(a),3));
    mobileGeometry.push(g);group.clear();group.add(new T.Mesh(g,w.look.toon({kind:'stone',vertexColors:true,gloss:.18})));
  }
  function shape(type,c,x,y,z,a,b=a,d=a,yaw=0,rx=0,rz=0){
    marker.position.set(x,y,z);marker.scale.set(a,b,d);
    if(yaw?.isQuaternion)marker.quaternion.copy(yaw);else marker.rotation.set(rx,yaw,rz,'YXZ');
    marker.updateMatrix();
    const m=paint[type]||(c===glow||c===0x73fff0||c===0xff7937?lit:type==='fruit'?leaf:base);
    if(local){
      const o=new T.Mesh(geo[type],w.look.toon({kind:'stone',color:c,glow:m===lit?.7:0}));
      o.applyMatrix4(marker.matrix);local.add(o);return o;
    }
    const reach=range>80&&(y>12||b>9||Math.max(a,d)>22||hypot(x,z)<29&&Math.max(a,b,d)>4)?0:range;
    const key=type+'/'+m.id;
    if(!buckets.has(key))buckets.set(key,{type,m,cells:new Map(),size:0,round:mobile&&(paint[type]?lathe[type]:round[type])});
    const bucket=buckets.get(key),cellId=reach+'/'+Math.floor(x/32)+'/'+Math.floor(z/32);
    let cell=bucket.cells.get(cellId);
    if(!cell){
      cell={box:new T.Box3(),items:[],shown:0,lit:false,range:reach,casts:type!=='shade'&&reach>0&&reach<160&&w.tier!=='low'};
      bucket.cells.set(cellId,cell);
    }
    if(type!=='box'&&Math.abs(a-d)>1e-6)bucket.round=null; // not round
    // Transform the actual bounds, including long diagonals and rotated roofs.
    const geometry=geo[type];
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    cell.box.union(bounds.copy(geometry.boundingBox).applyMatrix4(marker.matrix));
    if(!geometry.boundingSphere)geometry.computeBoundingSphere();
    const ball=geometry.boundingSphere.clone().applyMatrix4(marker.matrix);
    cell.items.push({mat:marker.matrix.clone(),color:new T.Color(c),r:ball.radius,wide:type==='post'||type==='pole'||type==='turret'?Math.max(a,d):ball.radius,ball,lit:true,small:false,out:false,turn:-1,asked:0,form:null});bucket.size++;
  }
  const box=(...a)=>shape('box',...a),post=(c,x,y,z,r,h)=>shape(r<.13?'pole':'post',c,x,y,z,r,h,r);
  function beam(c,a,b,r=.1,width=0){
    dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=dir.length();
    const q=marker.quaternion.setFromUnitVectors(up,dir.normalize());
    shape(width?'box':'pole',c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,width||r,q);
  }
  function model(f,x=0,y=0,z=0){
    const was=local,g=local=new T.Group();f(g);combine(g);(was||root).add(g);g.position.set(x,y,z);local=was;return g;
  }
  function band(r,f){const was=range;range=r;f();range=was;}
  // All signs are painted on one sheet, two beside each other and sixteen below: a street with six of them is one drawing.
  const sheets=[],ROWS=16;
  function sheet(){
    const last=sheets.at(-1);if(last&&last.n<ROWS*2)return last;
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128*ROWS;
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;textures.add(map);
    const mat=new T.MeshBasicMaterial({map,alphaTest:.47}),g=new T.BufferGeometry(),most=ROWS*4;materials.add(mat);mobileGeometry.push(g);
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(most*12),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(most*8),2));
    g.setIndex(new T.BufferAttribute(new Uint16Array(most*6),1));g.setDrawRange(0,0);
    const mesh=new T.Mesh(g,mat);mesh.name='signs';mesh.frustumCulled=false;mesh.visible=false;root.add(mesh);
    const s={c:canvas.getContext('2d'),map,mesh,n:0,faces:[]};sheets.push(s);return s;
  }
  function sign(title,x,y,z,width,angle=0,sub='',color=navy){
    const s=sheet(),at=s.n++,col=at%2,row=at>>1,c=s.c;c.save();c.translate(col*512,row*128);c.fillStyle='#'+color.toString(16).padStart(6,'0');
    c.beginPath();c.roundRect(4,4,504,120,[54,20]);c.fill();
    c.strokeStyle='#ffcb74';c.lineWidth=6;c.stroke();
    c.beginPath();c.roundRect(12,12,488,104,[47,14]);c.lineWidth=1.5;c.stroke();
    c.fillStyle='#ffdb81';
    for(const x of [32,480]){c.beginPath();c.moveTo(x,43);c.lineTo(x+9,64);c.lineTo(x,85);c.lineTo(x-9,64);c.fill();}
    c.fillStyle='#fff0c5';c.textAlign='center';c.textBaseline='middle';
    c.font='bold 54px Georgia, serif';c.fillText(title,256,sub?46:65,412);
    if(sub){c.font='bold 28px sans-serif';c.fillStyle='#ffcb74';c.fillText(sub,256,91,406);}
    c.restore();s.map.needsUpdate=true;
    const {position:p,uv}=s.mesh.geometry.attributes;
    for(const a of [angle,angle+PI]){
      const o={x:x+.04*sin(a),y,z:z+.04*cos(a),a,on:false},v=s.faces.length*4;s.faces.push(o);
      o.ball=new T.Sphere(new T.Vector3(o.x,y,o.z),width*.52);
      for(let i=0;i<4;i++){const u=i%2,w=i>>1;p.setXYZ(v+i,o.x+cos(a)*(u-.5)*width,y+(.5-w)*width/4,o.z-sin(a)*(u-.5)*width);uv.setXY(v+i,(col+u)/2,1-(row+w)/ROWS);}
    }
    p.needsUpdate=uv.needsUpdate=true;
  }
  function lamp(x,z,h=3.2){
    shape('shade',0xffffff,x,.078,z,1.8,1,1.8);
    post(navy,x,h/2,z,.085,h);post(wood,x,.24,z,.19,.48);
    for(const y of [h-.42,h+.42])post(gold,x,y,z,.29,.12);
    shape('ball',glow,x,h,z,.33,.46,.33);shape('bell',0x2d6369,x,h+.4,z,.47,.54,.47);
    shape('gem',gold,x,h+1,z,.1,.22,.1);
  }
  function tree(x,z,s=1,col=0x469769){
    shape('shade',0xffffff,x,.063,z,6*s,1,5*s);
    shape('roof',wood,x,1.62*s,z,.32*s,3.24*s,.32*s);
    for(let i=0;i<6;i++){
      const u=x+sin(2.4*i)*s*(1.9-i*.28),v=z+cos(2.4*i)*s*(1.9-i*.28),y=(3.1+i*.51)*s;
      if(i<3)beam(wood,[x,1.7*s,z],[u,y,v],s*.135);
      const high=new T.Color(col).lerp(new T.Color(0xffdf82),.22);
      shape('ball',i%3?col:high,u,y,v,1.49*s,.88*s,1.14*s,i);
      band(56,()=>{for(const t of sides){
        shape('canopy',t>0?col:high,u,y+.21*s,v,4.41*s,3.55*s,s,2.4*i+t*.85,t*.31);
      }});

    }
  }
  function tower(x,z,s,c){
    const drum=(r,y,h,t)=>post(t,x,y*s,z,r*s,h*s);
    shape('turret',0xffe6c6,x,0,z,2*s,8*s,2*s);
    drum(2.16,.46,.92,0xb68768);drum(2.21,.96,.15,cream);
    drum(2.06,5.51,.52,0xa64333);drum(2.16,7.99,.43,wood);
    for(const y of [5.26,5.84,8.2])drum(2.08,y,.14,gold);
    band(78,()=>{for(let i=0;i<8;i++){
      const a=i*PI/4, p=(r,y)=>[x+sin(a)*r*s,y*s,z+cos(a)*r*s];
      shape('window',0xffffff,...p(1.95,6.83),1.14*s,1.82*s,s,a);
      if(!(i%2)){
        shape('window',0xffffff,...p(1.88,3.24),1.41*s,2.77*s,s,a);
        box(cream,...p(1.89,1.86),1.61*s,.21*s,.44*s,a);
      }
    }});
    shape('bell',c,x,8.2*s,z,2.97*s,5.5*s,2.97*s);
    drum(2.96,8.36,.15,gold);drum(1.21,10.65,.18,0xe89c4c);
    drum(.31,13.43,.5,gold);drum(.095,14.04,1.34,gold);
    shape('ball',glow,x,13.94*s,z,.34*s);shape('gem',gold,x,14.77*s,z,.13*s,.52*s,.13*s);
    shape('shade',0xffffff,x,.065,z,7*s,1,7*s);
  }
  // Classify small groups of nearby scenery against the final camera. Keep
  // one draw per material/shape and upload only batches whose members changed.
  const bounds=new T.Box3(),view=new T.Frustum(),projection=new T.Matrix4(),point=new T.Vector3();
  // Less than a point or so of the screen: only a flicker, so it is not drawn. Per metre it is away: how large a thing must be.
  const least=mobile?.0018:.0014;
  // The shadow map reaches no further than some metres round you, so only what lies in it is drawn there: all copies of one shape together,
  // whatever their cloth, in the simpler form. These drawings are for the light alone, in the picture they count nothing.
  const darks=new Map();
  function dark(b){
    const id=b.type+b.m.side;let d=darks.get(id);
    if(!d){
      let size=0;for(const o of buckets.values())if(o.type+o.m.side===id&&[...o.cells.values()].some(q=>q.casts))size+=o.size;
      const m=new T.InstancedMesh(far[b.type]||geo[b.type],b.m,size);m.name='shadow of '+b.type;m.castShadow=true;m.frustumCulled=false;m.count=0;root.add(m);
      darks.set(id,d={m,n:0,dirty:true,from:[]});m.onBeforeShadow=()=>{m.count=d.n;};m.onAfterShadow=()=>{m.count=0;};
    }
    if(!d.from.includes(b))d.from.push(b);return d;
  }
  const sun=w.look.sun,sunView=new T.Frustum(),sunAt=new T.Vector3(),sunWas=new T.Vector3();
  const lights=()=>!!sun?.castShadow&&w.tier!=='low'&&!!sun.shadow?.camera;
  function sent(m,n){
    m.count=n;m.visible=!!n;
    if(n)for(const attr of [m.instanceMatrix,m.instanceColor,m.slide]){
      if(!attr)continue;
      attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;
    }
  }
  const lastEye=new T.Vector3(),lastAngle=new T.Quaternion();
  let cx=Infinity,cz=Infinity,prevFov=0,prevAspect=0;
  const askEye=new T.Vector3();let ask=0; // where the eye stood when the copies were turned to it, and the how manieth time that was
  const turned=(q,H,eye)=>{if(q.asked!==ask||q.form!==H){q.asked=ask;q.form=H;q.turn=H.turn(q.mat,eye);}return q.turn;};
  function refresh(x,z,camera){
    const c=camera;
    const cast=lights();if(cast)sunAt.setFromMatrixPosition(sun.shadow.camera.matrixWorld); // where the light stood for the last picture: it walks with you, a picture behind
    if((cx-x)**2+(cz-z)**2<4 && (!cast||sunAt.distanceToSquared(sunWas)<4) && (!c?!prevFov:
      prevFov===c.fov&&prevAspect===c.aspect&&lastEye.distanceToSquared(c.position)<1&&
      Math.abs(c.quaternion.dot(lastAngle))>.99996))return;
    cx=x;cz=z;point.set(x,0,z);
    if(c){
      c.updateMatrixWorld();view.setFromProjectionMatrix(projection.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
      if(!ask||askEye.distanceToSquared(c.position)>.36){askEye.copy(c.position);ask++;}
      lastEye.copy(c.position);lastAngle.copy(c.quaternion);prevFov=c.fov;prevAspect=c.aspect;
      // Guard band for sway and slight movement between classifications.
      for(const plane of view.planes)plane.constant+=5;
    }else prevFov=0;
    let known=false,moved=false;
    if(cast){
      const q=sun.shadow.camera;known=sunAt.lengthSq()>0;moved=known&&sunAt.distanceToSquared(sunWas)>=4;if(known&&!moved)sunAt.copy(sunWas);sunWas.copy(sunAt);
      if(moved){sunView.setFromProjectionMatrix(projection.multiplyMatrices(q.projectionMatrix,q.matrixWorldInverse));for(const plane of sunView.planes)plane.constant+=3;}
    }
    for(const b of buckets.values()){
      let dirty=!b.mesh;
      if(!b.mesh){
        for(const cell of b.cells.values())cell.items.sort((p,q)=>q.r-p.r);
        const [near,away]=b.round||[];
        const slides=m=>{ // its own number for every copy: the shape is shared, these are not
          if(!lathe[b.type])return m;
          const g=new T.BufferGeometry();for(const k in m.geometry.attributes)g.setAttribute(k,m.geometry.attributes[k]);g.setIndex(m.geometry.index);
          g.setAttribute('slide',m.slide=new T.InstancedBufferAttribute(new Float32Array(b.size*2),1).setUsage(T.DynamicDrawUsage));mobileGeometry.push(m.geometry=g);return m;
        };
        if(b.round)b.half=halfOf(geo[b.type],[near,!!lathe[b.type]]);
        b.mesh=new T.InstancedMesh(b.half?b.half.g:geo[b.type],b.m,b.half?b.size*2:b.size);
        b.mesh.receiveShadow=true;if([...b.cells.values()].some(q=>q.casts))b.dark=dark(b);
        if(b.half)slides(b.mesh);root.add(b.mesh);b.mesh.frustumCulled=false;
        if(far[b.type]&&b.size>3){if(b.half)b.halfAway=halfOf(far[b.type],[away,!!lathe[b.type]]);b.away=new T.InstancedMesh(b.half?b.halfAway.g:far[b.type],b.m,b.half?b.size*2:b.size);if(b.half)slides(b.away);b.away.receiveShadow=true;b.away.frustumCulled=false;root.add(b.away);}
      }
      for(const cell of b.cells.values()){
        const on=(!cell.range||cell.box.distanceToPoint(point)<cell.range)&&(!c||view.intersectsBox(cell.box));
        let k=0;
        if(on){k=cell.items.length;if(c){const small=Math.floor(cell.box.distanceToPoint(c.position)/6)*6*least;while(k&&cell.items[k-1].r<small)k--;}}
        const lit=k>0&&cell.casts&&(!known||sunView.intersectsBox(cell.box));
        if(lit&&known&&(moved||!cell.lit)){
          for(const q of cell.items){const now=sunView.intersectsSphere(q.ball);if(now!==q.lit){q.lit=now;b.dark.dirty=true;}}
        }
        if(k!==cell.shown||lit!==cell.lit){if(b.dark&&(lit||cell.lit))b.dark.dirty=true;dirty||=k!==cell.shown;cell.shown=k;cell.lit=lit;}
        if(c)for(let i=0;i<k;i++){ // a square is wide: what of it lies beside the picture is left out as well
          const q=cell.items[i],out=!view.intersectsSphere(q.ball);
          if(out!==q.out){q.out=out;dirty=true;}
          if(out)continue;
          if(b.away){
            const now=q.wide<limit[b.type]*(q.small?1.12:1)*q.ball.center.distanceTo(c.position);
            if(now!==q.small){q.small=now;dirty=true;}
          }
          if(b.half&&!dirty&&q.asked!==ask){const was=q.turn;if(turned(q,b.apart&&q.small?b.halfAway:b.half,askEye)!==was)dirty=true;}
        }
      }
      if(!dirty)continue;
      const m=b.mesh,a=b.away;let n=0,few=0,tiny=0;
      if(a)for(const cell of b.cells.values())for(let k=0;k<cell.shown;k++){const q=cell.items[k];if(q.small&&!(c&&q.out))tiny++;}
      const apart=b.apart=a&&tiny*(faces(geo[b.type])-faces(far[b.type]))>400; // two far lamps are not worth a drawing of their own: they go along with the near ones
      for(const cell of b.cells.values())for(let k=0;k<cell.shown;k++){
        const q=cell.items[k];
        if(c&&q.out)continue;
        if(b.half){ // one copy, or both halves of it
          const aside=apart&&q.small,H=aside?b.halfAway:b.half,o=aside?a:m,was=aside?few:n,to=H.write(q.mat,c?turned(q,H,askEye):64,o.instanceMatrix.array,was*16)/16;
          for(let i=was;i<to;i++)o.setColorAt(i,q.color);
          if(o.slide)for(let i=was,k=c?q.turn:64;i<to;i++,k=H.other(k&63))o.slide.array[i]=H.slide(k);
          if(aside)few=to;else n=to;
        }
        else if(apart&&q.small){a.setMatrixAt(few,q.mat);a.setColorAt(few++,q.color);}
        else{m.setMatrixAt(n,q.mat);m.setColorAt(n++,q.color);}
      }
      sent(m,n);if(a)sent(a,few);
    }
    for(const d of darks.values())if(d.dirty){
      d.dirty=false;let n=0;
      for(const b of d.from)for(const cell of b.cells.values())if(cell.lit)for(let k=0;k<cell.shown;k++)if(cell.items[k].lit)d.m.setMatrixAt(n++,cell.items[k].mat);
      d.n=n;d.m.visible=n>0;if(n){const attr=d.m.instanceMatrix;attr.clearUpdateRanges();attr.addUpdateRange(0,n*16);attr.needsUpdate=true;}
    }
    // Every sign has two faces: the one that looks away from you is no drawing.
    // A sign immediately in front of the lens can cover the entire path.
    for(const s of sheets){
      let other=false;for(const o of s.faces){
        const on=(o.x-x)**2+(o.z-z)**2<95*95&&(!camera||view.intersectsSphere(o.ball)&&o.ball.center.distanceToSquared(camera.position)>12&&
          (camera.position.x-o.x)*sin(o.a)+(camera.position.z-o.z)*cos(o.a)>-1.5);
        if(on!==o.on){o.on=on;other=true;}
      }
      if(!other)continue;
      const g=s.mesh.geometry;let n=0;s.faces.forEach((o,i)=>{if(o.on)for(const k of [0,2,1,2,3,1])g.index.array[n++]=i*4+k;});
      g.index.needsUpdate=true;g.setDrawRange(0,n);s.mesh.visible=n>0;
    }
  }
  // One reusable draw for all the guests' soft shadows, including phones
  // where the live shadow map is disabled.
  let shadows;
  function feet(limit){
    if(!paint.shade)return;
    shadows=new T.InstancedMesh(geo.shade,paint.shade,limit);
    shadows.frustumCulled=false;shadows.count=0;root.add(shadows);
    return {
      begin(){shadows.count=0;},
      add(x,z,size){
        marker.rotation.set(0,0,0);marker.scale.set(1.37*size,1,.97*size);
        marker.position.set(x,.127,z);marker.updateMatrix();
        shadows.setMatrixAt(shadows.count++,marker.matrix);
      },
      end(){shadows.visible=shadows.count>0;shadows.instanceMatrix.needsUpdate=true;}
    };
  }
  function dispose(){
    shadows?.dispose();
    root.removeFromParent();for(const b of buckets.values()){b.mesh?.dispose();b.away?.dispose();}for(const d of darks.values())d.m.dispose();darks.clear();
    for(const o of [...[...half.values()].map(H=>H.g),...Object.values(geo),...Object.values(far),...textures,...materials,...mobileGeometry])o.dispose();
    buckets.clear();sheets.length=0;
  }
  return {root,box,post,shape,model,band,beam,sign,lamp,tree,tower,refresh,feet,dispose};
}
