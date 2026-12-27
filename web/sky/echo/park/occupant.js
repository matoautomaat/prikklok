// The sit clip rests on an edge .42 m above its origin, with its pelvis
// .06 m behind the origin. Keep that contact point on the moving cushion.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import {rows,riderPoint,seatFrame} from './seats.js';
import {ease} from '../../places/park_rides.js';

const {sin,cos,atan2,PI}=Math;
const target={},frame=new T.Quaternion(),mix=(a,b,k)=>a+(b-a)*k;
export function sitPlayer(r,at,x){
  const {seat:o,from:f,g}=r,train=g.kind==='train',dash=g.kind==='dash';
  // Rise beside the train platform before crossing the edge of its floor.
  const k=train?ease((r.elapsed-.58)/.92):ease(r.elapsed/.92),lift=train?ease(r.elapsed/.98):k;
  const row=rows(g)[0],p=dash?o:riderPoint(o,-row.x,row.y-.42,row.z+.06,target);
  const a=atan2(o.f[0],o.f[2])-f.yaw;
  at.x=mix(f.x,p.x,k);at.z=mix(f.z,p.z,k);
  at.y=mix(f.y,p.y,lift)+.35*sin(PI*lift);
  at.yaw=f.yaw+atan2(sin(a),cos(a))*k;
  at.vx=at.vy=at.vz=0;at.moving=dash;
  r.boarded=k;
  Object.assign(x,{x:at.x,y:at.y,z:at.z,yaw:at.yaw,anim:dash?(at.y>7.55?'jump':'run'):k<.42?'rise':'sit'});
}

// The ordinary sit clip braces both hands on a ledge. Rest them on the
// thighs instead, inside the lap bar. Arm keys baked with art/sky/moves.py
// solve(sit(0)) using i=(.137,.553,.119,1), e=(.56,-.39,-.55), s=(1,3)
// and p=(0,-1,-.15,-.34,-.16,1,1). Keep the clip's breathing and leg swing.
const lap=Object.entries({
  shoulder_l:[0,.00486,.00873,.99995],shoulder_r:[0,-.00576,-.00873,.99995],
  upperarm_l:[.06915,-.27433,-.15212,.94701],upperarm_r:[.08039,.27443,.12422,.95016],
  forearm_l:[-.2419,-.54506,.1794,.78244],forearm_r:[-.26125,.55791,-.18961,.76455],
  hand_l:[.12015,-.12479,.05912,.98311],hand_r:[.14059,.11047,-.03869,.98312]
}).map(([name,q])=>[name,new T.Quaternion(...q).normalize()]);

// The shared character animator starts every frame upright. Apply the bank
// and pitch afterwards, to the displayed model only, as on the island fair.
export function lapHands(bones,k){
  if(bones)for(const [name,q] of lap)bones[name]?.quaternion.slerp(q,k);
}
export function bankPlayer(r,root,bones){
  if(!root.quaternion||!root.visible||!r.boarded||r.g.kind==='dash')return;
  root.quaternion.slerp(seatFrame(r.seat,frame),r.boarded);
  if(r.boarded>.45)lapHands(bones,ease((r.boarded-.45)/.55));
  root.updateMatrixWorld(true);
}

// A camera on the nose looks back past the passengers. Keep the camera
// between the canopy posts and below the overhead suspension. The rider can
// still pan and tip the view, and tall phones have room for both seats.
export function portrait(r,eye,target,up,aspect,yaw,pitch){
  const {g,seat:o}=r,covered=g.id==='bell'||g.id==='rail',wing=g.id==='wing';
  const narrow=Math.max(0,Math.min(1,(.82-aspect)*2.5));
  const a=(covered?.29:g.kind==='lift'?.52:1.04)*Math.tanh(yaw);
  const reach=2.41+narrow*.74+(covered?.26:0);
  const height=(covered?2.16:wing?2.22:2.55)+(covered||wing?.27:1.06)*Math.tanh(pitch);
  riderPoint(o,reach*sin(a),height,reach*cos(a),eye);
  riderPoint(o,0,1.22,-.28,target);
  up.fromArray(o.u).normalize();
}

// A direct camera move would pass through the other passengers. Rise over
// open seats, slip out of a covered cab's side, and round the vehicle on
// the way to the photo view. Keep the tower mast behind the camera.
export function swing(r,eye,view,k){
  if(!view)return;
  const {id}=r.g,arc=sin(PI*k);
  let side;
  if(view===2){
    side=id==='bell'||id==='lift'?-2.85:2.85;
  }else if(id==='rail'||id==='bell'){
    side=id==='rail'?1.72:-.65;
    eye.y-=.53*arc;
  }else{
    eye.y+=(id==='wing'?.31:.64)*arc;
    return;
  }
  eye.x+=cos(r.heading)*arc*side;eye.z-=sin(r.heading)*arc*side;
}
