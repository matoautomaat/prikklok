// Cars, guests, the player and companions share these axes. In car space
// +Z points towards the front bumper, +Y towards the roof.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';

const side=new T.Vector3(),top=new T.Vector3(),front=new T.Vector3();
const basis=new T.Matrix4();
function axes(seat){
  front.fromArray(seat.f).normalize();
  top.fromArray(seat.u);
  side.crossVectors(top,front).normalize();
  top.crossVectors(front,side);
}
export function seatFrame(seat,quaternion){
  axes(seat);
  return quaternion.setFromRotationMatrix(basis.makeBasis(side,top,front));
}
export function riderPoint(seat,x,y,z,out={}){
  axes(seat);
  out.x=seat.x+x*side.x+y*top.x+z*front.x;
  out.y=seat.y+x*side.y+y*top.y+z*front.y;
  out.z=seat.z+x*side.z+y*top.z+z*front.z;
  return out;
}

// Surface of the cushions. Mirror X for the left-hand position.
const frontRow={x:.48,y:.705,z:-.18},rearRow={x:.435,y:.76,z:-1.24};
const paired=[frontRow,rearRow],single=[frontRow];
const saddle=[{x:.48,y:.69,z:-.09}],cup=[{x:.435,y:.705,z:-.18}];
export function rows(g){
  if(g.id==='bloom')return saddle;
  if(g.id==='cups')return cup;
  return g.kind==='lift'||g.kind==='spin'?single:paired;
}
