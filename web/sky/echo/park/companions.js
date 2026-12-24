// The pack lends us the actual walking creatures while a vehicle is active.
// A companion faces +Z in the car, even when the ride banks or climbs.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import {riderPoint,seatFrame,rows} from './seats.js';
import {ease} from '../../places/park_rides.js';

// Measure the held sit pose once, after the animal has bent its knees or
// folded its wings. The creature skeleton writes matrices directly and
// has no separate THREE.Bone objects. Sample its actual skin in local space.
const m=new T.Matrix4(),v=new T.Vector3(),q=new T.Vector3(),p=new T.Vector3();
function skinPoint({mesh,frame},i){
  const {position,skinWeight,skinIndex}=mesh.geometry.attributes;
  v.fromBufferAttribute(position,i);p.set(0,0,0);
  for(let j=0;j<4;j++){
    const weight=skinWeight.getComponent(i,j);
    if(weight)p.addScaledVector(q.copy(v).applyMatrix4(m.fromArray(frame.boneMatrices,skinIndex.getComponent(i,j)*16)),weight);
  }
  return p.applyMatrix4(mesh.matrix);
}

function settle(o){
  const {b,s}=o,body=b.body,geo=body.mesh.geometry,box=new T.Box3();
  const wing=body.move.kind==='flyer';
  const hover=wing||body.move.kind==='float'||body.move.kind==='serpent';
  const low=Array(8).fill(Infinity);
  if(hover)o.feet=[];
  for(let i=0;i<geo.attributes.position.count;i+=3){
    const a=skinPoint(body,i);
    box.expandByPoint(a);
    if(hover){
      // The wings keep moving. Follow just a few support points, one per
      // sector of the silhouette, rather than skinning the whole model again.
      const sector=Math.floor((Math.atan2(a.z,a.x)+Math.PI)*4/Math.PI)%8;
      if(a.y<low[sector]){low[sector]=a.y;o.feet[sector]=i;}
    }
  }
  return fit(b,box,s.width,s.depth,wing?o.base.scale*.9:1);
}

function fit(b,box,width,depth,limit=1){
  const {min,max}=box;
  const scale=Math.min(limit,width/((max.x-min.x)*b.tall),depth/((max.z-min.z)*b.tall),1.01/((max.y-min.y)*b.tall));
  return {scale,foot:-min.y*b.tall*scale,centre:Math.min(.17,Math.max(-.12,-(max.z+min.z)*.5*b.tall*scale))};
}

// A piped, padded booster keeps a small group of pets above the lap bar.
// The kit bakes it into one draw and releases it with the other ride props.
const rise=.235;
function booster(K){
  return K.model(()=>{
    const trim=0xffd675,hide=0x852d32,cloth=0xc34841;
    K.box(hide,0,.085,0,.682,.17,.562);
    K.box(cloth,0,.196,0,.668,.078,.547);
    for(const s of [-1,1]){
      K.beam(trim,[-.339,.146,s*.279],[.339,.146,s*.279],.017);
      K.beam(trim,[s*.34,.146,-.28],[s*.34,.146,.28],.017);
      K.beam(cloth,[-.331,.192,s*.266],[.331,.192,s*.266],.042);
      K.beam(cloth,[s*.326,.192,-.266],[s*.326,.192,.266],.042);
      K.shape('gem',trim,s*.268,.084,.282,.028,.043,.012);
    }
    K.shape('ball',trim,0,.059,.282,.046,.026,.008);
    for(const s of [-1,0,1])K.shape('ball',trim,s*.037,.106-.01*Math.abs(s),.282,.013,.017,.007);
  });
}

// A large buddy can use the whole cushion. A pair sit abreast and a trio
// nestles in a triangle, leaving the player's and the back row's seats free.
function slot(g,i,n){
  const {x,y,z}=rows(g)[0],width=g.id==='cups'||g.id==='bloom'?.68:.76;
  if(n===1)return {x,y,z:z+.044,width,depth:.78};
  const side=.17;
  if(n===2)return {x:x+(i?side:-side),y:y+rise,z:z+(i?.076:.008),width:.34,depth:.61};
  return i===0?{x,y:y+rise,z:z-.082,width:.5,depth:.37}:
    {x:x+(i===1?-side:side),y:y+rise,z:z+.218,width:.34,depth:.34};
}
const resting={scale:1,foot:0,centre:0};
const mix=(start,end,t)=>start+(end-start)*t;

export function companions(X,K){
  const party=[],frame=new T.Quaternion(),point=new T.Vector3();
  let pending=false,pad;
  function board(r){
    const pack=X.pack();
    if(!pack){pending=true;return;}
    const ids=X.store.state.team.walk;
    // The pack can only spawn a just-loaded companion while it is walking.
    // Give it a moment at the gate and fade late arrivals into the vehicle.
    if(ids.length&&(!ids.some(id=>pack.at(id))||r.elapsed<.27&&!ids.every(id=>pack.at(id)))){
      if(!pending)pack.calm(false);
      pending=true;return;
    }
    if(pending)pack.calm(true);
    pending=false;
    const members=ids.map(id=>({id,b:pack.at(id)})).filter(o=>o.b);
    if(K?.model&&members.length>1&&r.g.kind!=='dash'){
      pad??=booster(K);
      pad.visible=true;
    }
    for(const {id,b} of members){
      const i=party.length,dash=r.g.kind==='dash',s=slot(r.g,i,members.length);
      const origin=b.root?.position.clone()||new T.Vector3().copy(r.from);
      if(origin.distanceToSquared(r.from)>36)origin.set(r.from.x+1,r.from.y,r.from.z+1);
      const size=b.size/b.tall||1;
      const o={id,b,s,i,dash,origin,size,rotation:b.root?.quaternion.clone(),start:r.elapsed,base:resting};
      party.push(o);
      b.walk?.(0);b.lookAt?.(null);b.mood?.('happy');b.do?.(dash?'idle':'sit');
      if(!b.root)continue;
      o.first=b.root.userData.first;b.root.userData.first=true;
      const mesh=b.body?.mesh;
      if(mesh&&!dash){
        const geo=mesh.geometry;
        if(!geo.boundingBox)geo.computeBoundingBox();
        o.base=fit(b,geo.boundingBox,s.width,s.depth);
      }
    }
  }
  function pose(r){
    const pack=X.pack();
    if(!pack)return;
    if(pending)board(r);
    if(!party.length)return;
    const {seat,g,elapsed}=r;
    seatFrame(seat,frame);
    if(pad?.visible){
      const {x,y,z}=rows(g)[0];
      riderPoint(seat,x,y,z+.03,pad.position);pad.quaternion.copy(frame);
    }
    for(const o of party){
      const {b,s,i,dash}=o;
      if(b.root&&pack.at(o.id)!==b)continue;
      const t=elapsed-o.start,train=g.kind==='train',late=o.start>.45;
      const k=late?1:ease((t-(train?.42:0))/(train?1.06:.86));
      let scale=1;
      if(dash){
        // Parcel Dash has a rooftop lane instead of a vehicle.
        riderPoint(seat,i===0?.97:i===1?-.97:0,0,i===2?-1.38:-.68,point);
        scale=Math.min(1,.42/(b.r||.42));
      }else{
        if(!o.held&&b.hold&&b.body){
          o.held=settle(o);
          o.since=elapsed;
        }
        if(o.feet){
          let y=Infinity;
          for(const j of o.feet)if(j!=null)y=Math.min(y,skinPoint(b.body,j).y);
          o.held.foot=-y*b.tall*o.held.scale;
        }
        const u=o.held?ease((elapsed-o.since)/.27):0;
        const a=o.base,h=o.held||a;
        scale=mix(a.scale,h.scale,u);
        riderPoint(seat,s.x,s.y+mix(a.foot,h.foot,u),s.z+mix(a.centre,h.centre,u),point);
      }
      const lift=train&&!late?ease(t/.97):k;
      point.x=mix(o.origin.x,point.x,k);
      point.z=mix(o.origin.z,point.z,k);
      point.y=mix(o.origin.y,point.y,lift)+.42*Math.sin(Math.PI*lift);
      b.place(point.x,point.y,point.z,Math.atan2(seat.f[0],seat.f[2]));
      if(!b.root)continue;
      b.root.visible=true;
      b.root.quaternion.copy(o.rotation).slerp(frame,k);
      b.scale(mix(o.size,scale,k));
      b.fade(late?ease(t/.45):1);
      if(!dash){
        // Distance travelled by the car is not a step taken by the pet.
        // Leave the creature's own breathing, ears and tail animation alive.
        if(b.what!=='sit')b.do('sit');
        b.walk(0);b.px=point.x;b.py=point.y;b.pz=point.z;b.yaw=b.root.rotation.y;
      }
    }
  }
  function release(to){
    const pack=X.pack();
    if(pad)pad.visible=false;
    pending=false;
    for(const {id,b,i,size,first} of party){
      if(b.root)b.root.userData.first=first;
      if(b.root&&pack?.at(id)!==b)continue;
      b.stop?.();b.walk?.(0);b.scale?.(size);b.fade?.(1);
      b.place(to.x+(i===0?1.08:i===1?-1.08:0),to.y,to.z+(i===2?2.16:1.04),Math.PI);
      b.fresh=true;
    }
    party.length=0;
  }
  return {board,pose,release};
}
