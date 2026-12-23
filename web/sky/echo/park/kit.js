// Fixed scenery shares an instance buffer per shape, material and distance band.
// Phones also skip cells outside the camera view, including on seated rides.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
export const cream=0xffe6b8, navy=0x20345a, teal=0x087b84, red=0xdc4940, gold=0xf5b443, wood=0x703e37, glow=0xffeb93, pink=0xf38591;
export const {PI,sin,cos,hypot}=Math;
export const sides=[-1,1];
export function kit(X){
  const mobile=X.w.tier==='low';
  const root=new T.Group(), {w}=X, geo={
    box:new T.BoxGeometry(), post:new T.CylinderGeometry(1,1,1,9), pole:new T.CylinderGeometry(1,1,1,6),
    roof:new T.CylinderGeometry(.42,1,1,12), spike:new T.CylinderGeometry(.04,1,1,12),
    fruit:new T.IcosahedronGeometry(1,0), ball:new T.SphereGeometry(1,mobile?8:10,mobile?5:6),
    hoop:new T.TorusGeometry(1,.044,mobile?4:5,mobile?26:36), gem:new T.OctahedronGeometry(1)
  };
  root.name='Disney Park';w.scene.add(root);
  const marker=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3(), buckets=new Map(), labels=[], materials=new Set(), textures=new Set();
  const base=w.look.toon({kind:'stone',gloss:.18}), lit=w.look.toon({kind:'plain',glow:.63}), leaf=w.look.toon({kind:'cloth',sway:.046});
  let range=w.tier==='low'?124:196,local=null;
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
    const m=c===glow||c===0x73fff0?lit:type==='fruit'?leaf:base;
    if(local){
      const o=new T.Mesh(geo[type],w.look.toon({kind:'stone',color:c,glow:m===lit?.7:0}));
      o.applyMatrix4(marker.matrix);local.add(o);return o;
    }
    const reach=(y>12||b>9||Math.max(a,d)>22||hypot(x,z)<29||y>8.9&&hypot(x,z)>211)?0:range;
    const key=type+'/'+reach+'/'+m.id;
    if(!buckets.has(key))buckets.set(key,{type,range:reach,m,cells:new Map(),size:0});
    const bucket=buckets.get(key),cellId=Math.floor(x/32)*1024+Math.floor(z/32);
    let cell=bucket.cells.get(cellId);
    if(!cell){
      cell={box:new T.Box3(),items:[],shown:false};
      bucket.cells.set(cellId,cell);
    }
    // Transform the actual bounds, including long diagonals and rotated roofs.
    const geometry=geo[type];
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    cell.box.union(bounds.copy(geometry.boundingBox).applyMatrix4(marker.matrix));
    cell.items.push({mat:marker.matrix.clone(),color:new T.Color(c)});bucket.size++;
  }
  const box=(...a)=>shape('box',...a),post=(c,x,y,z,r,h)=>shape('post',c,x,y,z,r,h,r);
  function beam(c,a,b,r=.1,width=0){
    dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=dir.length();
    const q=marker.quaternion.setFromUnitVectors(up,dir.normalize());
    shape(width?'box':'pole',c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,width||r,q);
  }
  function model(f,x=0,y=0,z=0){
    const was=local,g=local=new T.Group();f(g);combine(g);(was||root).add(g);g.position.set(x,y,z);local=was;return g;
  }
  function band(r,f){const was=range;range=r;f();range=was;}
  function sign(title,x,y,z,width,angle=0,sub='',color=navy){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
    const c=canvas.getContext('2d');c.fillStyle='#'+color.toString(16).padStart(6,'0');c.fillRect(0,0,512,128);
    c.strokeStyle='#ffcb74';c.lineWidth=5;c.strokeRect(5,5,502,118);c.lineWidth=1.5;c.strokeRect(12,12,488,104);
    c.fillStyle='#fff0c5';c.textAlign='center';c.textBaseline='middle';
    c.font='bold 54px Georgia, serif';c.fillText(title,256,sub?46:65,446);
    if(sub){c.font='bold 28px sans-serif';c.fillStyle='#ffcb74';c.fillText(sub,256,91,460);}
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;textures.add(map);
    const mat=new T.MeshBasicMaterial({map});materials.add(mat);
    const o=new T.Mesh(geo.box,mat);o.position.set(x,y,z);o.scale.set(width,width/4,.14);o.rotation.y=angle;root.add(o);labels.push(o);
  }
  function lamp(x,z,h=3.2){
    post(navy,x,h/2,z,.085,h);post(wood,x,.24,z,.19,.48);
    post(gold,x,h-.47,z,.26,.12);shape('ball',glow,x,h,z,.34,.47,.34);shape('spike',teal,x,h+.53,z,.48,.46,.48);
    shape('gem',gold,x,h+.83,z,.13,.24,.13);
  }
  function tree(x,z,s=1,col=0x469769){
    shape('roof',wood,x,1.8*s,z,.34*s,3.6*s,.34*s);
    for(let i=0;i<4;i++)shape('fruit',i===3?col+0x101000:col,x+sin(2.1*i)*s,(3.4+i*.44)*s,z+cos(2.1*i)*s,1.9*s,1.85*s,1.7*s,i);
    band(68,()=>{for(let i=0;i<8;i++)shape('fruit',i%2?0x609334:0x8dbb41,x+sin(i*2)*s,.42*s,z+cos(i*2)*s,.74*s,.62*s,.81*s);});
  }
  function tower(x,z,s,c){
    post(cream,x,4*s,z,2*s,8*s);
    for(const y of [.4,5.7,8])post(gold,x,y*s,z,2.24*s,.3*s);
    for(let i=0;i<8;i++){const a=i*PI/4;box(i%2?teal:navy,x+sin(a)*1.97*s,6.98*s,z+cos(a)*1.97*s,.85*s,1.58*s,.14*s,a);}
    shape('roof',c,x,9.3*s,z,2.8*s,2.4*s,2.8*s);
    shape('spike',c,x,12*s,z,1.28*s,3.5*s,1.28*s);
    post(gold,x,10.48*s,z,1.3*s,.18*s);shape('gem',glow,x,13.85*s,z,.32*s,.64*s,.32*s);
  }
  // Classify small groups of nearby scenery against the final camera. Keep
  // one draw per material/shape and upload only batches whose members changed.
  const bounds=new T.Box3(),view=new T.Frustum(),projection=new T.Matrix4(),point=new T.Vector3();
  const lastEye=new T.Vector3(),lastAngle=new T.Quaternion();
  let cx=Infinity,cz=Infinity,prevFov=0,prevAspect=0;
  function refresh(x,z,camera){
    const c=w.tier==='low'?camera:null;
    if((cx-x)**2+(cz-z)**2<4 && (!c?!prevFov:
      prevFov===c.fov&&prevAspect===c.aspect&&lastEye.distanceToSquared(c.position)<1&&
      Math.abs(c.quaternion.dot(lastAngle))>.99996))return;
    cx=x;cz=z;point.set(x,0,z);
    if(c){
      c.updateMatrixWorld();view.setFromProjectionMatrix(projection.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
      lastEye.copy(c.position);lastAngle.copy(c.quaternion);prevFov=c.fov;prevAspect=c.aspect;
      // Guard band for sway and slight movement between classifications.
      for(const plane of view.planes)plane.constant+=5;
    }else prevFov=0;
    for(const b of buckets.values()){
      let dirty=!b.mesh;
      if(!b.mesh){
        b.mesh=new T.InstancedMesh(geo[b.type],b.m,b.size);
        b.mesh.receiveShadow=true;b.mesh.castShadow=b.range>0&&b.range<130&&w.tier!=='low';
        root.add(b.mesh);b.mesh.frustumCulled=false;
      }
      for(const cell of b.cells.values()){
        const on=(!b.range||cell.box.distanceToPoint(point)<b.range)&&(!c||view.intersectsBox(cell.box));
        if(on!==cell.shown){cell.shown=on;dirty=true;}
      }
      if(!dirty)continue;
      const m=b.mesh;let n=0;
      for(const cell of b.cells.values())if(cell.shown)for(const q of cell.items){
        m.setMatrixAt(n,q.mat);m.setColorAt(n++,q.color);
      }
      m.count=n;m.visible=!!n;
      if(n)for(const attr of [m.instanceMatrix,m.instanceColor]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;
      }
    }
    // A sign immediately in front of the lens can cover the entire path.
    for(const o of labels)o.visible=(o.position.x-x)**2+(o.position.z-z)**2<95*95&&
      (!camera||o.position.distanceToSquared(camera.position)>12);
  }
  function dispose(){
    root.removeFromParent();for(const b of buckets.values())b.mesh?.dispose();
    for(const o of [...Object.values(geo),...textures,...materials,...mobileGeometry])o.dispose();
    buckets.clear();labels.length=0;
  }
  return {root,box,post,shape,model,band,beam,sign,lamp,tree,tower,refresh,dispose};
}
