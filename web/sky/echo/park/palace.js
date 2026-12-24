import {cream,navy,gold,wood,glow,PI,sin,cos,sides} from './kit.js';
import {arches,byId,TAU} from '../../places/park.js';
import {slate,jade,brass,cinnabar,roof} from './facades.js';

function gateways(K,zh){
  const {shape,post,box,beam,sign,tower}=K;
  for(const z of arches){
    const train=z===arches[1],garden=z===arches[2];
    for(const s of sides){
      const x=s*7.9;
      if(train){
        shape('turret',cream,x,0,z,2.2,8.85,2.2);
        for(const y of [.5,6.1,8.52])post(wood,x,y,z,2.29,.43);
        for(const b of sides)shape('window',0xffffff,x,3.54,z+b*2.08,2.22,4.24,1,b>0?0:PI);
      }else tower(x,z,1.09,garden?slate:jade);
      for(const b of sides){
        const u=x-s*1.52;
        post(cinnabar,u,3.79,z+1.15*b,.32,7.58);
        for(const y of [.84,5.83,6.52])post(brass,u,y,z+1.15*b,.4,.21);
        if(!garden){
          box(wood,u,6.63,z+1.16*b,2.53,.39,.61);
          beam(wood,[u,4.14,z+1.16*b],[u-2.94*s,7.43,z+1.16*b],.23);
          box(brass,u,6.99,z+1.14*b,3.26,.19,.59);
        }
        shape('pennon',cinnabar,x+s*.84,4.26,z+b*2.27,1.27,3.99,1,b===1?0:PI);
        box(brass,x+s*.84,6.29,z+b*2.27,1.73,.11,.14);
        const t=x-s*2.12;
        post(wood,t,6.18,z+b*1.34,.052,1.27);
        shape('ball',0xff7937,t,5.26,z+b*1.34,.426,.598,.426);
        for(const y of [4.74,5.79])post(gold,t,y,z+b*1.34,.28,.118);
        post(cinnabar,t,4.49,z+b*1.34,.065,.51);
      }
    }
    if(garden)continue; // let the full skyline come into view here
    box(wood,0,7.67,z,14,1.16,2.45);
    for(const y of [7.09,8.27])box(brass,0,y,z,14,.18,2.62);
    for(let i=-6;i<=6;i++)box(cinnabar,i,8.46,z,.44,.27,2.89);
    if(!train){
      roof(K,0,8.55,z,8.74,2.81,2.88,jade);
      shape('hoop',gold,0,10.38,z+1.68,.98,.98,.98);
      shape('gem',glow,0,10.38,z+1.71,.41,.83,.36);
    }
    sign(train?(zh?byId.rail.zh:byId.rail.nl):(zh?'迪士尼乐园':'Disney Park'),0,7.55,z+1.67,7.44,0,'',navy);
  }
}

// Skybell was built in rings. A low stone court, an open gallery and a
// smaller lantern chamber each step back from the cornice below.
export function palace(K,zh){
  const {shape,post,box,beam,tower,band}=K;
  gateways(K,zh);
  const drum=(r,y,h,c)=>post(c,0,y,-5,r,h);
  shape('shade',0xffffff,0,.065,-5,51,1,39);
  for(const s of sides){
    tower(17*s,-4,1.96,slate);tower(11*s,7,1.14,jade);tower(24*s,-6,.94,jade);
    shape('plaster',cream,17*s,6.7,-4,6.85,13.4,6.8);
    roof(K,16.3*s,12.41,-4,7.24,3.18,5.26,jade);
    for(const n of [1,2,3])tower(7.7*s, -5+n*3.2,1.51-.12*n,slate);
  }
  shape('turret',0xffd9b8,0,0,-5,14,13.3,14);
  drum(14,.62,1.22,0xbb825f);drum(14.1,1.31,.24,cream);
  drum(13.45,10.85,.64,cinnabar);drum(13.84,11.38,.36,gold);
  shape('bell',jade,0,12.77,-5,15.92,12,15.92);
  drum(15.96,13.11,.22,brass);
  shape('turret',0xffe6c6,0,15.22,-5,9.12,10.9,9.12);
  for(const y of [16.2,17.42,24.76,25.39])drum(9.26,y,.26,gold);
  drum(9.63,16.41,.63,wood);drum(9.03,25.67,.43,cinnabar);
  roof(K,0,26,-5,11.8,5.72,10.67,slate);
  for(let i=0;i<20;i++){
    const a=TAU*i/20,p=(r,y,da=0)=>[sin(a+da)*r,y,-5+cos(a+da)*r];
    if(i)shape('window',0xffffff,...p(12.99,6.26),3.12,7.7,1,a);
    post(cream,...p(13.06,6.13,.157),.45,9.58);
    post(gold,...p(13.06,10.36,.157),.64,.52);
    shape('window',0xffffff,...p(8.42,21.42),2.18,5.37,1,a);
    post(cinnabar,...p(8.85,21.45,.157),.246,7.28);
    band(78,()=>{
      if(i>1&&i<19)box(wood,...p(13.06,2.37),3.33,.32,1.16,a);
      box(cream,...p(13.49,10.24),3.85,.39,1.03,a);
      if(i%2)shape('pennon',cinnabar,...p(13.91,8.79,.157),1.27,4.84,1,a+.157);
      for(const y of [16.99,17.84])beam(gold,p(9.55,y),p(9.55,y,PI/10),.078);
      post(wood,...p(9.55,17.38),.107,1.47);
      shape('ball',glow,...p(9.55,18.19),.19);
    });
  }
  // The doorway is set into its own deep jamb against the curved wall.
  box(wood,0,5.21,8.48,6.55,10.36,.95);
  box(cream,0,.19,9.28,7.73,.38,.77);
  box(brass,0,.45,9.03,6.81,.16,.3);
  // Faceted glass rose above a pair of tall filigree doors.
  for(const s of sides){
    shape('window',0xffcb94,s*1.49,4.82,8.98,3.05,9.45,1);
    post(cinnabar,s*3.57,5.33,9.24,.38,10.66);
    for(const y of [.62,9.72])post(brass,s*3.57,y,9.24,.57,.53);
  }
  roof(K,0,10.76,8.52,5.7,3.54,3.17,slate);
  shape('hoop',gold,0,11.52,11.52,1.29,1.29,1.29);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    shape('gem',glow,sin(a)*.69,11.52+cos(a)*.69,11.54,.25,.58,.21,0,0,-a);
  }
  shape('turret',cream,0,29,-5,4.51,6.35,4.51);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    shape('window',0xffffff,4.31*sin(a),33.08,-5+4.31*cos(a),1.68,3.62,1,a);
  }
  shape('bell',slate,0,35,-5,6.41,10.08,6.41);
  drum(6.39,35.28,.25,brass);drum(.89,44.22,.55,gold);drum(.126,46.27,3.87,gold);
  shape('gem',glow,0,46,-5,.78,1.19,.78);
  return K.model(()=>{
    for(const s of sides){
      shape('hoop',gold,0,0,0,8.6,8.6,8.6,.38,s*1.23,s*.46);
      shape('ball',glow,s*8.6,0,0,.57);
    }
  },0,34,-5);
}
