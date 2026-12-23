import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import {cream,navy,gold,teal,wood,red,pink,glow,PI,sin,cos,hypot,sides} from './kit.js';
import {byId,districts,ring,dist,TAU} from '../../places/park.js';
import {seat,rides,track,linear,ease} from '../../places/park_rides.js';
import {rail,place} from '../../places/fair_rides.js';

export function machines(X,K){
  const {box,shape,post,beam,band,model,tree}=K;
  const cars=[],eyes=[],curtain=[],specks=[],flags=[];
  const scratch=place(),v=new T.Vector3(),mat=new T.Matrix4(),up=new T.Vector3(),side=new T.Vector3();
  const water=0x40b8c2;
  for(const g of rides){
    const {id,x,z,kind,d}=g,c=districts[d][4];
    const boat=kind==='boat'||kind==='steer';
    if(linear(g)){
      const path=track(id),n=Math.ceil(path.L/(boat?2.45:2));
      for(let j=0;j<n;j++){
        const a=rail(path,j/n*path.L,place()),b=rail(path,(j+1)/n*path.L,scratch);
        const yaw=Math.atan2(a.f[0],a.f[2]),sx=cos(yaw),sz=-sin(yaw);
        if(boat){
          const width=id==='skiff'?4.7:3.85;
          box(water,a.x,.054,a.z,width*2,.13,path.L/n+1.6,yaw);
          band(82,()=>{
            for(const s of sides){
              const u=a.x+s*width*sx,w=a.z+s*width*sz;
              shape('fruit',s===1?0x4c8970:0x72a959,u,.08,w,1.31,.53,1.6,yaw);
              if(j%3===0)box(0x9fe0d8,a.x+sx*s*2.35,.14,a.z+sz*s*2.35,.12,.028,1.4,yaw);
              if(id==='glow'&&j%2===0&&hypot(u-x,w-z)>14){
                for(let l=-1;l<=1;l++)beam(0x599551,[u+l*.31,0,w],[u+l*.45,1.5+cos(j+l)*.6,w-.2],.067);
                if(j%4===0){
                  for(let k=0;k<3;k++)shape('fruit',k===0?0x4ea575:0x78ae56,u-s*sx*(.58+k*.44),.17,w-s*sz*(.58+k*.44)+.26*k,.48,.05,.41);
                  shape('gem',j%8?pink:glow,u-s*sx*1.12,.34,w-s*sz*1.12,.21,.23,.21);
                }
                if(j%6===0&&!(w< -140&&w> -203&&u> -213))tree(u+s*sx*2,w+s*sz*2,1.2+.49*sin(j),0x357b69);
              }
            }
          });
        }else if(id!=='bell'){
          const h=id==='wing'?3.25:-.3;
          for(const s of sides){
            const r=s*.61;
            beam(id==='cinder'?red:gold,[a.x+r*a.u[1]*a.f[2],a.y+h,a.z-r*a.f[0]],[b.x+r*b.u[1]*b.f[2],b.y+h,b.z-r*b.f[0]],.12);
          }
          if(j%2===0)beam(navy,[a.x-.95*sx,a.y+h-.12,a.z-.95*sz],[a.x+.95*sx,a.y+h-.12,a.z+.95*sz],.12);
          if(j%6===0){
            const top=[a.x,a.y+h-.14,a.z];
            if(id==='wing'){
              beam(wood,[a.x+sx*4,0,a.z+sz*4],[a.x+sx*4,a.y+4,a.z+sz*4],.34);
              beam(gold,[a.x+sx*4,a.y+4,a.z+sz*4],top,.24);
              tree(a.x+sx*6,a.z+sz*6,1.65,pink);
            }else if(a.y>2)for(const s of sides)beam(wood,[a.x+s*sx*2.5,0,a.z+s*sz*2.5],top,.24);
          }
        }
      }
    }
    if(kind==='spin'){
      post(c,x,.16,z-9,6.6,.38);post(cream,x,.37,z-9,6.13,.12);post(gold,x,3.8,z-9,.74,7.6);
      if(id!=='orbit'){
        // Keep the wide camera below the canopy even at the crest of a horse's bounce.
        const h=id==='bloom'?8.1:7.25;
        shape('roof',c,x,h,z-9,7.9,3.1,7.9);
        shape('spike',gold,x,h+2.55,z-9,3.7,2.4,3.7);
      }else{
        shape('ball',teal,x,14,z-9,4);
        shape('hoop',gold,x,14,z-9,7,7,7,.2,1.3);
      }
      for(let i=0;i<16;i++){
        const a=i/16*TAU;
        shape('ball',i%2?glow:gold,x+6*sin(a),5.2,z-9+6*cos(a),.33);
      }
    }
    if(kind==='lift'){
      // Four metres of clearance above the highest passenger and the chase lens.
      const h=id==='lift'?35:46;
      post(navy,x,h/2,z-8,1,h);
      for(let i=0;i<4;i++){const a=i*PI/2;post(gold,x+sin(a),h/2,z-8+cos(a),.15,h);}
      for(let j=0;j<h;j+=3)post(c,x,j,z-8,1.45,.37);
      shape('roof',c,x,h,z-8,3.4,3.2,3.4);shape('gem',glow,x,h+3,z-8,1.5,3,1.5);
    }
    const group=model(()=>{
      const body=boat?teal:c;
      if(boat){
        shape('ball',wood,0,.03,0,1.42,.51,2.12);
        shape('ball',gold,0,.21,0,1.47,.36,2.18);
        for(const s of sides)box(body,1.1*s,.52,0,.22,.59,3.3);
        shape('gem',glow,0,.68,1.78,.22,.48,.22);
        if(id==='finch')for(const s of sides)shape('hoop',red,s*1.52,.47,0,1,1,1,PI/2);
      }else if(id==='cups'){
        // An open bowl with a low rim. The old solid lid swallowed the rider.
        post(pink,0,.16,0,1.15,.31);
        for(let j=0;j<14;j++){
          const a=j*TAU/14;
          box(j%2?pink:0xe76683,sin(a)*1.28,.47,cos(a)*1.28,.62,.66,.15,a);
        }
        shape('hoop',gold,0,.81,0,1.38,1.38,1.38,0,PI/2);shape('hoop',gold,1.51,.59,0,.62,.62,.62);
      }else{
        const train=kind==='train';
        box(body,0,.2,0,2.55,.61,train?5.8:3.2);
        box(gold,0,.51,0,2.66,.14,train?5.95:3.35);
        if(train||id==='bell'){
          for(const s of sides)for(const n of sides){
            post(wood,s*1.18,1.58,n*1.45,.081,2.2);
            shape('post',navy,1.25*s,0,1.23*n,.48,.21,.48,0,0,PI/2);
          }
          box(red,0,2.76,0,2.86,.31,4);box(gold,0,2.6,0,2.98,.11,4.14);
        }
        if(id==='wing'||id==='orbit')for(const s of sides){
          shape('gem',cream,s*1.85,.56,0,2.51,.24,1.13,0,0,s*.34);
          if(id==='wing')post(navy,s*1.16,1.92,0,.062,3.12);
        }
        if(id==='bloom'){
          for(let j=0;j<5;j++){
            const a=j*TAU/5;
            shape('gem',j%2?cream:pink,.88*cos(a),.68+.26*sin(a),1.25,.62,.27,.25,0,0,a);
          }
          post(gold,1,2.6,0,.09,5);shape('ball',gold,0,.72,1.25,.34);
        }
      }
      box(wood,0,.64,-.25,2.09,.24,.93);box(body,0,.81,-.72,2.11,.44,.21);
      box(gold,0,1.04,-.72,2.14,.085,.24);
    });
    cars.push({g,group});
  }
  // Upper passage across the river: the track itself is the Shellring.
  const engine=model(()=>{
    box(red,0,.6,0,2.97,1.4,6);box(teal,0,1.92,-1.34,2.81,2.78,2.53);
    box(gold,0,3.38,-1.34,3.21,.35,3.15);post(navy,0,2,1.65,.53,2.48);post(gold,0,3.16,1.65,.7,.36);
    shape('ball',glow,0,1.27,3,.54);
    for(let i=0;i<4;i++){
      const dz=-6.32*(i+1);
      box(i%2?teal:red,0,.85,dz,2.77,1.71,5.95);
      box(cream,0,2.17,dz,2.66,1.22,5.68);box(navy,0,2.98,dz,3.08,.38,6.08);
      for(const s of sides)for(let j=-1;j<=1;j++)box(glow,s*1.37,2.12,dz+j*1.95,.16,.85,1.31);
    }
  });
  const steam=Array.from({length:5},()=>model(()=>shape('fruit',cream,0,0,0,1)));
  const river=track('glow');
  for(let i=0;i<24;i++){
    const a=rail(river,50+i*3.1,place()),yaw=Math.atan2(a.f[0],a.f[2]);
    for(const s of sides){
      const x=a.x+s*5.6*cos(yaw),z=a.z-s*5.6*sin(yaw);
      shape('fruit',i%3?0x26415c:0x294e54,x,4,z,2.5,7+2*sin(i),3.7,yaw);
      if(i%3===1){
        const u=x-s*2.73*cos(yaw),v=z+s*2.73*sin(yaw);
        eyes.push(model(()=>{
          shape('ball',0x73fff0,0,0,0,.58,.47,.51);
          for(const b of sides){shape('spike',0x73fff0,b*.25,.5,0,.19,.54,.17);shape('ball',navy,b*.21,.03,.43,.09);}
        },u,1.4+sin(i)*.45,v));
      }
    }
    shape('fruit',0x273253,a.x,8,a.z,7.2,2.81,4.1,yaw);
    for(let j=0;j<4;j++)shape('gem',j%3?0x73fff0:glow,a.x+sin(i*4+j)*3.1,4.22+.9*cos(i+j),a.z+cos(i*4+j)*2,.1,.24,.1);
  }
  // A nest outside the centre of the frame. Looking towards it is optional.
  const ledge=seat(byId.glow,19),nest={x:ledge.x+ledge.f[2]*2.72,z:ledge.z-ledge.f[0]*2.72};
  shape('fruit',wood,nest.x,1.31,nest.z,.92,.28,.8);
  for(let i=-1;i<=1;i++)shape('gem',i?glow:0x73fff0,nest.x+i*.37,1.67,nest.z,.22,.38,.26);
  // Two banks feed the opening falls. Leave the boat's sightline unobstructed.
  for(const s of sides){
    const x=-195+s*8.15,z=-183-s*4.4;
    for(let i=0;i<5;i++){
      const u=x+s*(i-2)*1.78,v=z-(i-2)*s*.76,h=8.5+2*cos(i*1.41);
      shape('roof',0x316975,u,h*.5,v,2.54,h,2.6);
      shape('fruit',0x478953,u,h,v,1.84,1.47,2);
    }
  }
  beam(0x316975,[-201,9.3,-180],[-189,9.3,-186],.64);
  for(const s of sides)curtain.push(model(()=>{
    for(let j=0;j<9;j++)box(j%3?water:0x85e3ea,s*(j+.45)*.57,4.5,0,.63,9.1,.35);
  },-195,0,-183));
  for(let j=0;j<12;j++)specks.push(model(()=>shape('gem',0x73fff0,0,0,0,.18,.41,.18)));
  for(const s of sides){post(wood,-156+s*3,2.1,-122,.3,4.2);shape('ball',glow,-156+s*3,4.62,-122,.5);}
  beam(teal,[-159,4,-122],[-153,4,-122],.36);box(wood,-153,.21,-120,12,.44,3);
  for(let i=0;i<3;i++)box(gold,-153,.45,-121+i,12,.075,.09);
  for(const id of ['valley','skiff','finch']){
    const {x,z}=byId[id];
    post(0x78ae56,x,.37,z+19,10,.88);
    if(id==='valley')for(let j=0;j<7;j++)K.tower(x+sin(j)*7,z+19+cos(j)*7,.37,j%2?red:teal);
    if(id==='skiff'){
      for(let j=0;j<6;j++)tree(x+sin(j)*6,z+19+cos(j)*6,1.28);
      for(let j=0;j<28;j++){
        const a=j*TAU/28,u=x+sin(a)*17,v=z+19+cos(a)*10;
        for(let k=-1;k<=1;k++){
          beam(0x578943,[u+k*.32,.2,v],[u+k*.48,1.5+.45*cos(j+k),v-.2],.064);
          shape('fruit',wood,u+k*.48,1.55+.45*cos(j+k),v-.2,.09,.26,.09);
        }
      }
    }
    if(id==='finch')for(let j=0;j<5;j++)shape('roof',0x994832,x+sin(j)*4,4,z+19+cos(j)*4,5,10+sin(j)*4,5);
  }
  for(let i=0;i<13;i++){
    const x=-256+54*cos(i*.49),z=5+51*sin(i*.49),h=10+12*(1+sin(i*17));
    const gap=Math.min(...track('cinder').p.map(([a,,b])=>hypot(a-x,b-z)));
    if(gap<8||hypot(x+199,z-34)<17)continue;
    for(let j=0;j<3;j++)shape('roof',[0xbd5734,0xe6884c,0x964036][j],x,h*(.18+.28*j),z,Math.min(gap-3,10-j*2),h*.38,Math.min(gap-3,10-j*2));
  }
  const stacks=Array.from({length:6},()=>model(()=>shape('fruit',cream,0,0,0,1)));
  // Dark launch hall. Leave the boarding side open to the station.
  box(navy,249,.094,41,87,.12,56);box(navy,249,22,41,87,.9,56);box(navy,249,11,13,87,22,1);
  for(const x of [206,292])box(navy,x,11,41,.9,22,56);
  for(const x of [211,264])box(navy,x,11,69,x===211?10:56,22,.95);
  for(let i=0;i<185;i++)shape('gem',i%3?glow:0x73fff0,249+41*sin(21*i),20+cos(i),41+26*sin(i*7),.26);
  for(let i=0;i<104;i++){
    const u=sin(21*i)*40,v=cos(17*i)*26,y=2+17*(.5+.5*sin(i*7)),c=i%3?glow:0x73fff0;
    shape('gem',c,249+u,y,13.65,.18,.36,.18);
    shape('gem',c,i%2?206.65:291.35,y,41+v,.2,.4,.2);
  }
  for(let i=0;i<8;i++)shape('hoop',i%2?glow:0x73fff0,236+i*4.5,3.25,65,4.5,4.5,4.5,PI/2);
  for(let j=0;j<5;j++)shape('ball',j%2?pink:teal,220+j*15,14,15,2.5+j%3);
  for(let j=0;j<14;j++){
    const z=299-j*13;
    flags.push(model(()=>box(j%2?gold:red,0,0,0,.16,1.6,1.27),j%2?7:-7,4.7,z));
  }
  function align(o,a){
    v.fromArray(a.f).normalize();up.fromArray(a.u).normalize();side.crossVectors(up,v).normalize();
    up.crossVectors(v,side);o.position.set(a.x,a.y,a.z);o.quaternion.setFromRotationMatrix(mat.makeBasis(side,up,v));
  }
  function update(t,active){
    const riverTime=active?.g.id==='glow'?active.elapsed:t%55;
    for(const {g,group} of cars){
      const riding=active?.g.id===g.id;
      // Other guests cannot reserve a shared seat on this build. A local car waits at the gate.
      group.visible=riding||dist(g,X.me)<95||g.kind==='train';
      if(!group.visible)continue;
      const a=riding?active.seat:seat(g,dist(g,X.me)<13?0:t%g.seconds,0,scratch);
      align(group,a);
    }
    const island=byId.finch;
    const steaming=dist(island,X.me)<80;
    stacks.forEach((smoke,i)=>{
      smoke.visible=steaming;
      if(!smoke.visible)return;
      const k=(t*.24+i/stacks.length)%1;
      smoke.position.set(island.x+1.6+3*k,8.5+k*8,island.z+15+.6*sin(5*k));
      smoke.scale.setScalar(.3+1.48*sin(k*PI));
    });
    const crossing=active?.g.id==='glow';
    const u=crossing?.405+(riverTime-27.5)*.006:(t/146+.18)%1;
    const [x,z]=ring(u),[nx,nz]=ring(u+.001);
    engine.position.set(x,10.06,z);engine.rotation.y=Math.atan2(nx-x,nz-z);
    engine.visible=crossing||hypot(X.me.x-x,X.me.z-z)<190;
    for(let i=0;i<steam.length;i++){
      const o=steam[i],k=(t*.73+i/5)%1;o.visible=engine.visible;if(!o.visible)continue;
      o.position.set(x-8*k*sin(engine.rotation.y),13+k*6,z-8*k*cos(engine.rotation.y));o.scale.setScalar(.32+k*.83);
    }
    const open=ease((riverTime-27)/3)*ease((37-riverTime)/3);
    const nearby=crossing||dist(X.me,byId.glow)<136;
    curtain.forEach((g,i)=>{g.visible=nearby;if(!nearby)return;g.position.x=-195+(i?1:-1)*open*4.14;g.position.z=-183-(i?1:-1)*open*2.18;g.rotation.y=.49;g.position.y=.12*sin(t*9);});
    specks.forEach((g,i)=>{g.visible=nearby;if(!nearby)return;g.position.set(-195+(i%2?1:-1)*(open*5+i%6*.72),.4+((i*3.2-t*6)%8+8)%8,-182);});
    eyes.forEach((e,i)=>{e.visible=nearby;if(!nearby)return;e.lookAt(X.me.x,1.4,X.me.z);e.scale.setScalar(.18+ease((riverTime-i*.83-9)/1.6)*.82);e.position.y=1.36+.3*sin(t*2+i);});
    flags.forEach((o,i)=>o.rotation.x=.21*sin(t*3+i));
  }
  return {update,nest};
}
